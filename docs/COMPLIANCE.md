# Indian law: what applies to this website

Checked on 22 December 2026. This is a working summary, not legal advice.

| Rule | Applies? | What the site does / what ADD MET must do |
|---|---|---|
| DPDP Act 2023 and DPDP Rules 2025 | Yes. Main duties start **13 May 2027**. A January 2026 proposal to bring this forward had not been notified when checked | Notice and consent on the form (English, Hindi, Marathi), `/privacy-request`, Admin → Privacy requests |
| IT Act s. 43A and SPDI Rules 2011 | Until 13 May 2027 | Published privacy policy; **named** Grievance Officer; complaints answered within one month (the site promises 30 days) |
| CERT-In Directions, 28 April 2022 | Yes | Report listed cyber incidents within **6 hours** of noticing them; keep system logs for 180 days (confirm what Hostinger keeps) |
| Companies (Incorporation) Rules 2014, rule 26 (CIN on the website) | Only if ADD MET is a registered company. The GSTIN's PAN has the code for an individual, which suggests a proprietorship | Confirm. If it is a company, add the CIN and registered office |
| Consumer Protection (E-Commerce) Rules 2020 | Not while nothing is sold online | Review if online ordering returns |

## Decisions ADD MET must confirm

1. Grievance Officer: Balakrishna Kawade (confirmed 22 December 2026). To change it: `grievanceOfficer` in `src/content/company.ts`, or Admin → Website content → Contact & settings → `contact`.
2. Enquiries that do not become a job are deleted 24 months after the last activity (`src/lib/privacy.ts`). Deletion is manual: Admin → Privacy requests lists the ones that are due.
3. Liability and jurisdiction wording in the terms. Have a legal adviser read it.
4. The Hindi and Marathi consent wording. Have a fluent reader check it.

## Handling a privacy request

1. Open it in Admin → Privacy requests. Reply within 30 days.
2. Email the address saved **on the enquiry** and ask the person to confirm. Do not rely on the address typed into the form.
3. Send the data, correct it, or use **Delete enquiry**. Also delete copies in Gmail, WhatsApp and any exported CSV.
4. Write down what you did and close the request.

From 13 May 2027, rule 8(3) requires some data and logs to be kept for at least one year from processing. Ask a legal adviser how this applies before deleting data younger than that after this date.

## If data is leaked, lost or accessed by someone else

1. Change the admin and Hostinger passwords and sign out all sessions.
2. Within 6 hours of noticing: report to CERT-In (https://www.cert-in.org.in).
3. Tell the affected people without delay: what happened, likely effect, what you are doing, what they can do, who to contact.
4. From 13 May 2027: tell the Data Protection Board without delay, and send the full details within 72 hours.

## When the website changes

New form field, analytics, chat widget, email tool or provider: update the privacy notice and `src/content/consent.ts`, and bump `CONSENT_VERSION`. Analytics or advertising cookies need their own opt-in. The enquiry follow-up automation (Google Sheets) must be named in the notice before it is switched on.
