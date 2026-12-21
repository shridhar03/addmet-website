/**
 * ADD MET Surface Technology: enquiry follow-up and review requests.
 *
 * Runs free inside a Google Sheet (Extensions > Apps Script). It:
 *   1. Logs every website enquiry as a row in the "Enquiries" sheet.
 *   2. Emails the customer an instant acknowledgement with their reference.
 *   3. Emails ADD MET about each new enquiry.
 *   4. Emails ADD MET a reminder if an enquiry is still "New" (no quote sent) after 24 hours.
 *   5. Emails the customer a Google review request 2 days after the row is marked "Delivered",
 *      and gives ADD MET a one-tap WhatsApp link to ask on WhatsApp as well.
 *
 * Setup steps are in automation/README.md. Change only the SETTINGS block below.
 */

// ---------------------------------------------------------------- SETTINGS
var SETTINGS = {
  businessName: 'ADD MET Surface Technology',
  /** Where new-enquiry alerts and reminders go. Add more addresses separated by commas. */
  ownerEmail: 'addmetindia@gmail.com',
  phone: '+91 88794 30795',
  website: 'https://www.addmet.in',
  /**
   * Your Google review link. Google Business Profile > "Ask for reviews" > copy the link
   * (looks like https://g.page/r/XXXX/review). Review requests are not sent while this is empty.
   */
  reviewUrl: '',
  /** Hours after an enquiry before the "no quote sent yet" reminder. */
  quoteReminderHours: 24,
  /** Days after delivery before the review request goes out. */
  reviewDelayDays: 2,
  /** Most enquiries accepted from one email or mobile number per hour (spam guard). */
  maxPerHour: 5,
  /** Reminders and review requests go out only between these hours (India time), not at night. */
  sendFromHour: 9,
  sendUntilHour: 19,
};
// ------------------------------------------------------------ END SETTINGS

var SHEET_NAME = 'Enquiries';

/** Column headers, in order. The script finds columns by header, so you may add your own columns at the end. */
var HEADERS = [
  'Reference', 'Received', 'Status', 'Name', 'Company', 'Mobile', 'Email', 'Product / service',
  'Base material', 'Part size', 'Coating thickness', 'Main requirement', 'Quantity', 'Needed by',
  'Message', 'Sent via', 'Source page', 'Consent version', 'Acknowledged', 'Quote sent on',
  'Quote reminder sent', 'Delivered on', 'Review requested', 'WhatsApp review link', 'Notes',
];

var STATUSES = ['New', 'Quote sent', 'Order confirmed', 'Delivered', 'Review requested', 'Lost'];

/** Website form field name -> sheet header. */
var FIELD_MAP = {
  reference: 'Reference', fullName: 'Name', companyName: 'Company', phone: 'Mobile', email: 'Email',
  interest: 'Product / service', material: 'Base material', partSize: 'Part size',
  thickness: 'Coating thickness', purpose: 'Main requirement', quantity: 'Quantity',
  neededBy: 'Needed by', message: 'Message', sentVia: 'Sent via', sourcePage: 'Source page',
  consentVersion: 'Consent version',
};

// ================================================================ PURE HELPERS
// (No Google services here, so they can be unit-tested outside Apps Script.)

/** Keeps text safe for a sheet cell: trims, caps length, and stops "=", "+", "-", "@" being read as a formula. */
function cleanCell(value, max) {
  var s = String(value == null ? '' : value).replace(/\r\n?/g, '\n').trim().slice(0, max || 500);
  return /^[=+\-@\t]/.test(s) ? "'" + s : s;
}

/** Escapes text for HTML emails. */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/** Digits for a wa.me link. 10-digit Indian numbers get 91 in front. Returns '' if it doesn't look like a mobile. */
function waNumber(mobile) {
  var d = String(mobile || '').replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  if (d.length === 10) d = '91' + d;
  return d.length >= 8 && d.length <= 15 ? d : '';
}

function asDate(v) {
  return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()) ? v : null;
}

function isEmail(s) {
  return /^[^\s@]{1,64}@[^\s@]+\.[A-Za-z]{2,24}$/.test(String(s || ''));
}

/** A new reference like AM-261221-4K7Q, for rows typed in by hand. */
function newReference(now) {
  var d = now || new Date();
  var yy = String(d.getFullYear()).slice(2);
  var mm = ('0' + (d.getMonth() + 1)).slice(-2);
  var dd = ('0' + d.getDate()).slice(-2);
  var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var tail = '';
  for (var i = 0; i < 4; i++) tail += chars.charAt(Math.floor(Math.random() * chars.length));
  return 'AM-' + yy + mm + dd + '-' + tail;
}

function isValidReference(s) {
  return /^AM-\d{6}-[A-Z0-9]{4}$/.test(String(s || ''));
}

/** Decides what the hourly check should do for one row. */
function dueActions(row, now, settings) {
  var out = { quoteReminder: false, reviewRequest: false };
  var hour = now.getHours(); // Apps Script dates use the script's time zone (Asia/Kolkata).
  if (hour < settings.sendFromHour || hour >= settings.sendUntilHour) return out;
  var status = String(row['Status'] || '');
  var received = asDate(row['Received']);
  if (status === 'New' && received && !row['Quote reminder sent'] &&
      now.getTime() - received.getTime() >= settings.quoteReminderHours * 3600 * 1000) {
    out.quoteReminder = true;
  }
  var delivered = asDate(row['Delivered on']);
  if (status === 'Delivered' && delivered && !row['Review requested'] && settings.reviewUrl &&
      now.getTime() - delivered.getTime() >= settings.reviewDelayDays * 24 * 3600 * 1000) {
    out.reviewRequest = true;
  }
  return out;
}

function reviewMessage(name, settings) {
  return 'Hello ' + (name || '') + ', thank you for choosing ' + settings.businessName + '. ' +
    'We hope the coating on your parts meets your expectations. If you have a minute, a short Google review ' +
    'helps other engineers find us: ' + settings.reviewUrl;
}

// ================================================================ SHEET ACCESS

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('Run "setup" first: the "' + SHEET_NAME + '" sheet is missing.');
  return sh;
}

/** Header name -> 1-based column number. */
function columns_(sh) {
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var map = {};
  head.forEach(function (h, i) { if (h) map[String(h)] = i + 1; });
  return map;
}

function rowObject_(values, cols) {
  var o = {};
  Object.keys(cols).forEach(function (h) { o[h] = values[cols[h] - 1]; });
  return o;
}

function findRowByReference_(sh, cols, ref) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var refs = sh.getRange(2, cols['Reference'], last - 1, 1).getValues();
  for (var i = 0; i < refs.length; i++) if (String(refs[i][0]) === ref) return i + 2;
  return 0;
}

// ================================================================ ONE-TIME SETUP

/** Run this once from the Apps Script editor. Safe to run again. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME, 0);
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  else {
    // Add any missing headers at the end, keeping the owner's own columns.
    var cols = columns_(sh);
    HEADERS.forEach(function (h) {
      if (!cols[h]) { sh.getRange(1, sh.getLastColumn() + 1).setValue(h); cols = columns_(sh); }
    });
  }
  var c = columns_(sh);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#0b1f3a').setFontColor('#ffffff');
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build();
  sh.getRange(2, c['Status'], sh.getMaxRows() - 1, 1).setDataValidation(rule);
  ['Received', 'Acknowledged', 'Quote sent on', 'Quote reminder sent', 'Review requested'].forEach(function (h) {
    sh.getRange(2, c[h], sh.getMaxRows() - 1, 1).setNumberFormat('dd-mmm-yyyy hh:mm');
  });
  sh.getRange(2, c['Delivered on'], sh.getMaxRows() - 1, 1).setNumberFormat('dd-mmm-yyyy');
  sh.setColumnWidth(c['Message'], 320);

  // Hourly check for reminders and review requests (removes old copies first).
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'hourlyCheck') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('hourlyCheck').timeBased().everyHours(1).create();
  SpreadsheetApp.getActive().toast('Setup done. Now deploy as a web app (see README).', 'ADD MET', 8);
}

// ================================================================ WEBSITE -> SHEET

/** Health check: opening the web app URL in a browser shows this. */
function doGet() {
  return json_({ ok: true, service: 'ADD MET enquiry log' });
}

/** Called by the website's contact form. */
function doPost(e) {
  var p = (e && e.parameter) || {};
  // Bots fill the hidden "website" field, or submit instantly.
  if (p.website) return json_({ ok: true });
  var started = Number(p.startedAt || 0);
  if (started && Date.now() - started < 3000) return json_({ ok: true });

  var ref = String(p.reference || '');
  if (!isValidReference(ref)) return json_({ ok: false, error: 'bad reference' });
  if (String(p.fullName || '').trim().length < 2) return json_({ ok: false, error: 'name' });
  if (!isEmail(p.email) && !waNumber(p.phone)) return json_({ ok: false, error: 'contact' });
  if (p.consent !== 'yes') return json_({ ok: false, error: 'consent' });

  var cache = CacheService.getScriptCache();
  var who = 'rate:' + String(p.email || '').toLowerCase() + '|' + waNumber(p.phone);
  var count = Number(cache.get(who) || 0);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var isNew = false;
  try {
    var sh = sheet_();
    var cols = columns_(sh);
    var row = findRowByReference_(sh, cols, ref);
    if (!row) {
      if (count >= SETTINGS.maxPerHour) return json_({ ok: false, error: 'too many' });
      cache.put(who, String(count + 1), 3600);
      row = sh.getLastRow() + 1;
      isNew = true;
      sh.getRange(row, cols['Received']).setValue(new Date());
      sh.getRange(row, cols['Status']).setValue('New');
    }
    // New row, or the customer edited and resent: write the latest details.
    Object.keys(FIELD_MAP).forEach(function (field) {
      var col = cols[FIELD_MAP[field]];
      if (!col || p[field] == null) return;
      if (field === 'sentVia' && !isNew) {
        // Keep a record of every channel used, e.g. "WhatsApp, Email".
        var prev = String(sh.getRange(row, col).getValue() || '');
        var v = cleanCell(p[field], 20);
        if (prev.split(', ').indexOf(v) === -1) sh.getRange(row, col).setValue(prev ? prev + ', ' + v : v);
        return;
      }
      sh.getRange(row, col).setValue(cleanCell(p[field], field === 'message' ? 3000 : 300));
    });
  } finally {
    lock.releaseLock();
  }

  if (isNew) {
    var rowObj = rowObject_(sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0], cols);
    try {
      if (isEmail(rowObj['Email'])) {
        sendAcknowledgement_(rowObj);
        sh.getRange(row, cols['Acknowledged']).setValue(new Date());
      }
    } catch (err) { console.error('Acknowledgement failed for ' + ref + ': ' + err); }
    try { notifyOwner_(rowObj); } catch (err) { console.error('Owner alert failed for ' + ref + ': ' + err); }
  }
  return json_({ ok: true, reference: ref });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ================================================================ EMAILS

function detailsTable_(r) {
  var rows = ['Product / service', 'Base material', 'Part size', 'Coating thickness', 'Main requirement', 'Quantity', 'Needed by']
    .filter(function (h) { return r[h]; })
    .map(function (h) {
      var v = asDate(r[h]) ? Utilities.formatDate(r[h], Session.getScriptTimeZone(), 'dd MMM yyyy') : r[h];
      return '<tr><td style="padding:4px 12px 4px 0;color:#555">' + esc(h) + '</td><td style="padding:4px 0">' + esc(v) + '</td></tr>';
    });
  return rows.length ? '<table style="border-collapse:collapse;font-size:14px">' + rows.join('') + '</table>' : '';
}

function sendAcknowledgement_(r) {
  var s = SETTINGS;
  var subject = 'We have received your enquiry (ref. ' + r['Reference'] + ') | ' + s.businessName;
  var plain = 'Dear ' + r['Name'] + ',\n\nThank you for contacting ' + s.businessName + '. We have received your enquiry' +
    (r['Product / service'] ? ' about ' + r['Product / service'] : '') + '. Your reference is ' + r['Reference'] + '.\n\n' +
    'Our team will review your requirement and get back to you with a quotation shortly. If you have a drawing or photo ' +
    'of the part, reply to this email or send it on WhatsApp to ' + s.phone + ' with your reference.\n\n' +
    'Regards,\n' + s.businessName + '\n' + s.phone + '\n' + s.website;
  var html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.5;max-width:560px">' +
    '<p>Dear ' + esc(r['Name']) + ',</p>' +
    '<p>Thank you for contacting <strong>' + esc(s.businessName) + '</strong>. We have received your enquiry' +
    (r['Product / service'] ? ' about <strong>' + esc(r['Product / service']) + '</strong>' : '') + '.</p>' +
    '<p>Your reference is <strong style="font-family:monospace">' + esc(r['Reference']) + '</strong>.</p>' +
    detailsTable_(r) +
    '<p>Our team will review your requirement and get back to you with a quotation shortly. If you have a drawing or photo of the part, ' +
    'reply to this email or send it on WhatsApp to <a href="https://wa.me/' + waNumber(s.phone) + '">' + esc(s.phone) + '</a> with your reference.</p>' +
    '<p>Regards,<br>' + esc(s.businessName) + '<br>' + esc(s.phone) + '<br><a href="' + esc(s.website) + '">' + esc(s.website.replace(/^https?:\/\//, '')) + '</a></p></div>';
  MailApp.sendEmail({ to: r['Email'], subject: subject, body: plain, htmlBody: html, name: s.businessName, replyTo: s.ownerEmail.split(',')[0].trim() });
}

function notifyOwner_(r) {
  var s = SETTINGS;
  var wa = waNumber(r['Mobile']);
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">' +
    '<p><strong>' + esc(r['Name']) + '</strong>' + (r['Company'] ? ' (' + esc(r['Company']) + ')' : '') + '<br>' +
    esc(r['Mobile']) + (wa ? ' · <a href="https://wa.me/' + wa + '">WhatsApp</a>' : '') + '<br>' +
    (r['Email'] ? '<a href="mailto:' + esc(r['Email']) + '">' + esc(r['Email']) + '</a>' : '') + '</p>' +
    detailsTable_(r) +
    (r['Message'] ? '<p style="white-space:pre-wrap;border-left:3px solid #ccc;padding-left:10px">' + esc(r['Message']) + '</p>' : '') +
    '<p>Sent via: ' + esc(r['Sent via'] || 'website') + '. ' +
    'When the quotation goes out, set Status to <strong>Quote sent</strong> in the <a href="' + SpreadsheetApp.getActive().getUrl() + '">enquiry sheet</a>, ' +
    'or you will get a reminder in ' + s.quoteReminderHours + ' hours.</p></div>';
  MailApp.sendEmail({
    to: s.ownerEmail,
    subject: 'New enquiry ' + r['Reference'] + ': ' + r['Name'] + (r['Product / service'] ? ' – ' + r['Product / service'] : ''),
    htmlBody: html,
    body: html.replace(/<[^>]+>/g, ' '),
    replyTo: isEmail(r['Email']) ? r['Email'] : undefined,
  });
}

function sendReviewRequest_(r) {
  var s = SETTINGS;
  var html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.5;max-width:560px">' +
    '<p>Dear ' + esc(r['Name']) + ',</p>' +
    '<p>Thank you for choosing <strong>' + esc(s.businessName) + '</strong>. We hope the coating on your parts meets your expectations.</p>' +
    '<p>If you have a minute, a short Google review helps other engineers find us, and tells us what we are doing well.</p>' +
    '<p><a href="' + esc(s.reviewUrl) + '" style="display:inline-block;background:#f2b705;color:#0b1f3a;padding:12px 22px;border-radius:999px;font-weight:bold;text-decoration:none">Leave a Google review</a></p>' +
    '<p>If anything was not right, simply reply to this email and we will make it right.</p>' +
    '<p>Regards,<br>' + esc(s.businessName) + '<br>' + esc(s.phone) + '</p></div>';
  MailApp.sendEmail({
    to: r['Email'],
    subject: 'How did we do? | ' + s.businessName,
    htmlBody: html,
    body: reviewMessage(r['Name'], s) + '\n\nIf anything was not right, simply reply to this email.\n\n' + s.businessName + '\n' + s.phone,
    name: s.businessName,
    replyTo: s.ownerEmail.split(',')[0].trim(),
  });
}

// ================================================================ HOURLY CHECK

/** Runs every hour (set up by "setup"). Sends quote reminders and review requests that are due. */
function hourlyCheck() {
  var sh = sheet_();
  var cols = columns_(sh);
  var last = sh.getLastRow();
  if (last < 2) return;
  var values = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  var now = new Date();
  var overdue = [];
  var reviewed = [];

  values.forEach(function (v, i) {
    var row = i + 2;
    var r = rowObject_(v, cols);
    if (!r['Reference']) return;
    var due = dueActions(r, now, SETTINGS);
    if (due.quoteReminder) {
      overdue.push(r);
      sh.getRange(row, cols['Quote reminder sent']).setValue(now);
    }
    if (due.reviewRequest) {
      var wa = waNumber(r['Mobile']);
      var waLink = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(reviewMessage(r['Name'], SETTINGS)) : '';
      try {
        if (isEmail(r['Email'])) sendReviewRequest_(r);
        sh.getRange(row, cols['Review requested']).setValue(now);
        sh.getRange(row, cols['Status']).setValue('Review requested');
        if (waLink) sh.getRange(row, cols['WhatsApp review link']).setFormula('=HYPERLINK("' + waLink.replace(/"/g, '""') + '","Send on WhatsApp")');
        reviewed.push({ r: r, waLink: waLink });
      } catch (err) { console.error('Review request failed for ' + r['Reference'] + ': ' + err); }
    }
  });

  if (overdue.length) {
    var items = overdue.map(function (r) {
      var wa = waNumber(r['Mobile']);
      return '<li><strong>' + esc(r['Reference']) + '</strong>: ' + esc(r['Name']) + (r['Company'] ? ' (' + esc(r['Company']) + ')' : '') +
        (r['Product / service'] ? ', ' + esc(r['Product / service']) : '') + ' · ' + esc(r['Mobile']) +
        (wa ? ' · <a href="https://wa.me/' + wa + '">WhatsApp</a>' : '') + '</li>';
    }).join('');
    MailApp.sendEmail({
      to: SETTINGS.ownerEmail,
      subject: 'Reminder: ' + overdue.length + ' enquir' + (overdue.length === 1 ? 'y has' : 'ies have') + ' had no quote for ' + SETTINGS.quoteReminderHours + ' hours',
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6"><p>These enquiries are still marked <strong>New</strong>:</p><ul>' + items +
        '</ul><p>Once a quote is sent, set Status to <strong>Quote sent</strong> in the <a href="' + SpreadsheetApp.getActive().getUrl() + '">enquiry sheet</a>.</p></div>',
    });
  }

  if (reviewed.length) {
    var list = reviewed.map(function (x) {
      return '<li>' + esc(x.r['Name']) + (x.r['Company'] ? ' (' + esc(x.r['Company']) + ')' : '') +
        (isEmail(x.r['Email']) ? ': review request emailed.' : ': no email on file.') +
        (x.waLink ? ' <a href="' + esc(x.waLink) + '">Also ask on WhatsApp</a>' : '') + '</li>';
    }).join('');
    MailApp.sendEmail({
      to: SETTINGS.ownerEmail,
      subject: 'Review requests sent: ' + reviewed.length,
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6"><p>Delivered 2 days ago:</p><ul>' + list +
        '</ul><p>Tap "Also ask on WhatsApp" on your phone to send the same request from your WhatsApp. It opens already typed.</p></div>',
    });
  }
}

// ================================================================ SHEET EDITS

/**
 * Runs automatically when you edit the sheet:
 *  - Status "Quote sent" fills "Quote sent on"; Status "Delivered" fills "Delivered on" (you can change the date).
 *  - A row you type in by hand (name + mobile or email) gets a reference, a received date and Status "New".
 */
function onEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== SHEET_NAME || e.range.getRow() < 2) return;
  var cols = columns_(sh);
  for (var row = e.range.getRow(); row <= e.range.getLastRow(); row++) {
    var r = rowObject_(sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0], cols);
    if (!r['Reference'] && r['Name'] && (r['Mobile'] || r['Email'])) {
      sh.getRange(row, cols['Reference']).setValue(newReference(new Date()));
      if (!r['Received']) sh.getRange(row, cols['Received']).setValue(new Date());
      if (!r['Status']) sh.getRange(row, cols['Status']).setValue('New');
      if (!r['Sent via']) sh.getRange(row, cols['Sent via']).setValue('Added by hand');
    }
    if (r['Status'] === 'Quote sent' && !r['Quote sent on']) sh.getRange(row, cols['Quote sent on']).setValue(new Date());
    if (r['Status'] === 'Delivered' && !r['Delivered on']) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      sh.getRange(row, cols['Delivered on']).setValue(today);
    }
  }
}

/** Adds an "ADD MET" menu to the sheet for running things by hand. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('ADD MET')
    .addItem('Run reminders and review requests now', 'hourlyCheck')
    .addItem('Send a test acknowledgement to me', 'sendTestEmail')
    .addToUi();
}

function sendTestEmail() {
  sendAcknowledgement_({
    Reference: newReference(new Date()), Name: 'Test customer', Email: SETTINGS.ownerEmail.split(',')[0].trim(),
    'Product / service': 'Electroless nickel plating', Quantity: '200 pcs', 'Part size': '250 × 120 × 60 mm',
  });
  SpreadsheetApp.getActive().toast('Test acknowledgement sent to ' + SETTINGS.ownerEmail, 'ADD MET', 6);
}
