# Enquiry follow-up and Google review requests

Free automation that runs in a Google Sheet on ADD MET's own Google account (addmetindia@gmail.com). No paid tools.

## What it does

| When | What happens |
|---|---|
| A customer presses **Send on WhatsApp** or **Send by email** on the website | The enquiry is saved as a row in the **Enquiries** sheet with a reference like `AM-261221-4K7Q`. The same reference is in the customer's WhatsApp message, so the chat and the row match. |
| Straight away | The customer gets an email: "We have received your enquiry (ref. …)" with a summary of what they asked for. ADD MET gets a "New enquiry" email with the details and a one-tap WhatsApp link. |
| 24 hours later, if Status is still **New** | ADD MET gets a reminder email listing every enquiry with no quote yet. |
| You set Status to **Quote sent** | "Quote sent on" fills in by itself, and no reminder is sent. |
| You set Status to **Delivered** | "Delivered on" fills in with today's date (you can change it). |
| 2 days after delivery | The customer gets a short "How did we do?" email with a **Leave a Google review** button. Status changes to **Review requested**. ADD MET gets an email with a link to send the same request on WhatsApp in one tap. |

Reminders and review requests go out only between 9 AM and 7 PM India time.

Enquiries that come by phone or straight to WhatsApp can be typed into the sheet too: fill in Name and Mobile (or Email) on a new row and the sheet adds a reference, the date and Status **New**. From then on they get the same reminder and review request. (The instant acknowledgement email is only for website enquiries.)

Statuses: **New → Quote sent → Order confirmed → Delivered → Review requested**, or **Lost**.

## One-time setup (about 15 minutes)

You need to be signed in to the Google account that should send the emails, normally **addmetindia@gmail.com**.

### 1. Create the sheet and paste the script

1. Go to <https://sheets.new>. Name the sheet **ADD MET Enquiries**.
2. Menu **Extensions → Apps Script**. A code editor opens in a new tab.
3. Delete everything in `Code.gs` and paste the whole of [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
4. Click the gear icon (**Project Settings**), tick **Show "appsscript.json" manifest file in editor**, go back to the editor, open `appsscript.json` and replace it with [`google-apps-script/appsscript.json`](google-apps-script/appsscript.json). This sets India time.
5. Click **Save** (the disk icon).

### 2. Add your Google review link

1. Open your Google Business Profile (search "ADD MET Surface Technology" on Google while signed in, or go to <https://business.google.com>).
2. Click **Ask for reviews** (or **Get more reviews**) and copy the link. It looks like `https://g.page/r/XXXX/review`.
3. In `Code.gs`, near the top, paste it between the quotes on the `reviewUrl:` line and save.

Until this link is filled in, everything else works but review requests are not sent.

### 3. Run setup once

1. In the function list at the top of the editor, choose **setup** and click **Run**.
2. Google asks for permission: **Review permissions → choose your account → Advanced → Go to (project name) (unsafe) → Allow**. The "unsafe" warning appears because this is your own script, not a published app. It asks to manage this spreadsheet, send email as you, and run on a timer.
3. Go back to the sheet. You'll see the **Enquiries** tab with its columns, and a new **ADD MET** menu (reload the sheet if it doesn't show).
4. Optional: **ADD MET → Send a test acknowledgement to me** to see what customers receive.

### 4. Publish the script as a web app

1. In the Apps Script editor: **Deploy → New deployment**.
2. Click the gear next to "Select type" and choose **Web app**.
3. Description: `Website enquiries`. **Execute as: Me**. **Who has access: Anyone**.
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Open that URL in a browser. It should show `{"ok":true,"service":"ADD MET enquiry log"}`.

"Anyone" is needed because website visitors aren't signed in to your Google account. They can only add an enquiry row; they can't read the sheet.

### 5. Connect the website

Send the `/exec` URL to whoever maintains the website (or paste it yourself) into `src/lib/enquiryLog.ts`:

```ts
export const ENQUIRY_LOG_URL = process.env.NEXT_PUBLIC_ENQUIRY_LOG_URL || "https://script.google.com/macros/s/…/exec";
```

then rebuild and publish the site. Until the URL is set, the website behaves exactly as before (WhatsApp only, no sheet).

### 6. Test

1. On the live site, fill in the contact form with your own email and press **Send on WhatsApp**.
2. Within a minute: a new row in the sheet, an acknowledgement in your inbox, and a "New enquiry" alert.

## Day-to-day use

- Keep the **Status** column up to date. That is all the automation needs.
- To see reminders or review requests right away instead of waiting for the hourly check: **ADD MET → Run reminders and review requests now**.
- If you change `Code.gs` later, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**, so the website URL stays the same.

## Limits and notes

- Gmail allows a free account about **100 emails a day** from scripts. That covers roughly 30–40 enquiries a day.
- Customers get an **email** acknowledgement. An automatic WhatsApp reply needs the paid WhatsApp Business API, so instead set a **Greeting message** in the WhatsApp Business app (Business tools → Greeting message); it answers customers when they first message you.
- The WhatsApp review request is one tap from the email ADD MET receives; WhatsApp doesn't allow free automatic sending.
- To stop everything: in Apps Script, **Triggers** (clock icon) → delete the `hourlyCheck` trigger, and **Deploy → Manage deployments → Archive**.
- Privacy: the website's consent box and privacy notice already mention the enquiry register, the confirmation email and the one review request. Delete a customer's row if they ask you to remove their data.
