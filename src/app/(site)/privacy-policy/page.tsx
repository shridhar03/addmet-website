import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { company } from "@/content/company";
import { getContact } from "@/lib/data/public";
import { ENQUIRY_RETENTION_MONTHS, PRIVACY_REPLY_DAYS } from "@/lib/privacy";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Privacy Notice",
  description: "How ADD MET Surface Technology collects, uses and protects personal data under India's Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025.",
  path: "/privacy-policy",
});

/**
 * Privacy notice for the Digital Personal Data Protection Act, 2023, the DPDP Rules, 2025 and, until 13 May 2027,
 * the IT (SPDI) Rules, 2011. Every statement must match what the site really does: update it, and bump
 * CONSENT_VERSION in src/content/consent.ts, when a new kind of data, purpose, provider or cookie is added.
 */
export default async function Page() {
  const contact = await getContact();
  const mail = <a href={`mailto:${contact.email}`}>{contact.email}</a>;
  const phone = <a href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`}>{contact.phone}</a>;
  const requestForm = <Link href="/privacy-request">privacy request form</Link>;
  return (
    <LegalPage title="Privacy Notice" updated="22 December 2026">
      <p>
        {company.legalName} (&ldquo;ADD MET&rdquo;, &ldquo;we&rdquo;) decides how the personal data you share on this website is used. The law calls this a <strong>Data Fiduciary</strong>.
        This notice explains what we collect, why, how long we keep it and how to use your rights under the Digital Personal Data Protection Act, 2023 (DPDP Act)
        and the Digital Personal Data Protection Rules, 2025.
      </p>

      <h2>1. What we collect and why</h2>
      <ul>
        <li><strong>Enquiries and quotation requests:</strong> your name, company, email, mobile number, the product or service you are interested in, your requirement (material, part size, coating thickness, quantity, date needed), your message, any file you attach and the page you sent it from. <em>Purpose:</em> to reply to you and prepare a quotation.</li>
        <li><strong>Record of consent:</strong> the date, and the version and language of the notice you agreed to. <em>Purpose:</em> to show that you gave consent.</li>
        <li><strong>Privacy requests:</strong> your name, email, enquiry reference and what you ask for. <em>Purpose:</em> to handle the request and keep a record that we did.</li>
        <li><strong>Security data:</strong> a scrambled (hashed) form of your IP address, saved when you send a form. <em>Purpose:</em> to stop spam and abuse. Our hosting provider may also keep standard server logs.</li>
      </ul>
      <p>Please do not send bank details, passwords, identity documents or health information through the forms. We do not need them.</p>
      <p>We do not sell personal data, and we do not use it for marketing.</p>

      <h2>2. Cookies</h2>
      <p>
        The public website sets no advertising, analytics or tracking cookies. Your browser remembers, until you close the tab, that you have seen the opening animation; this is not sent to us.
        A sign-in cookie is used only for ADD MET staff in the admin area.
      </p>

      <h2>3. Your consent</h2>
      <p>
        We save an enquiry only after you tick the consent box, which is never ticked for you. You can <strong>withdraw consent at any time</strong> with
        the {requestForm}, by email to {mail} or by phone. It is free. We then stop using your data and delete it, unless a law requires us to keep it.
        Withdrawing does not affect what we did before, but we may not be able to continue with your quotation.
      </p>

      <h2>4. WhatsApp and email</h2>
      <p>
        If you choose to send your enquiry through WhatsApp or email, or we reply to you there, the message passes through that service. WhatsApp is run by Meta and our email by Google,
        and their own privacy terms also apply.
      </p>

      <h2>5. Who we share it with</h2>
      <p>
        Our website, database and uploaded files are hosted by Hostinger, which processes the data for us. Hostinger, Google and Meta may store data on servers outside India, as the DPDP Act allows
        unless the Central Government restricts a country. We also disclose data where an Indian law or a lawful order requires it. We share it with no one else.
      </p>

      <h2>6. How long we keep it</h2>
      <ul>
        <li><strong>Enquiries that do not become a job:</strong> up to {ENQUIRY_RETENTION_MONTHS} months after the last activity on them, or less if you ask us to delete them.</li>
        <li><strong>Jobs and invoices:</strong> for as long as Indian tax and accounting law requires.</li>
        <li><strong>Privacy requests and admin activity records:</strong> at least one year.</li>
      </ul>
      <p>
        From 13 May 2027 the DPDP Rules require some personal data and processing logs to be kept for at least one year for purposes set by the government, such as national security and lawful requests.
        Where that applies, we stop using your data when you ask, and delete it when that period ends.
      </p>

      <h2>7. How we protect it</h2>
      <ul>
        <li>The website uses an encrypted connection (HTTPS).</li>
        <li>Enquiries and attachments can be opened only by a signed-in ADD MET administrator, who needs a password and a one-time code.</li>
        <li>Changes made in the admin area are recorded.</li>
      </ul>

      <h2>8. Your rights</h2>
      <p>You can ask us to:</p>
      <ul>
        <li>tell you what personal data we hold about you, what we do with it and who we shared it with;</li>
        <li>correct, complete or update it;</li>
        <li>delete it;</li>
        <li>record a person you nominate to use these rights if you die or cannot act for yourself;</li>
        <li>resolve a complaint about how we handled your data.</li>
      </ul>
      <p>Use the {requestForm} or write to {mail}. We reply within <strong>{PRIVACY_REPLY_DAYS} days</strong>. We may first ask you to confirm that the data is yours.</p>

      <h2>9. Grievance Officer</h2>
      <p>
        {contact.grievanceOfficer && <><strong>{contact.grievanceOfficer}</strong>, </>}Grievance Officer, {company.legalName}, {contact.addressLines.join(", ")}.
        Email {mail}, phone {phone}. This is also the contact for any question about your personal data.
      </p>
      <p>
        Please contact us first. If you are not satisfied with our answer, you can complain to the <a href="https://www.dpbi.gov.in" rel="noopener" target="_blank">Data Protection Board of India</a> once
        its complaint process opens. The law sets this for 13 May 2027.
      </p>

      <h2>10. Data breaches</h2>
      <p>If a breach affects your personal data, we will tell you without delay what happened, the likely effect, what we are doing and how you can protect yourself. We will also report it to the authorities that Indian law requires.</p>

      <h2>11. Children</h2>
      <p>This website is for businesses. Please do not use the forms if you are under 18. If we learn that we hold a child&rsquo;s data, we will delete it.</p>

      <h2>12. Languages</h2>
      <p>The consent notice on our enquiry form is available in English, Hindi and Marathi. If you need this notice in another language listed in the Eighth Schedule to the Constitution of India, write to {mail}.</p>

      <h2>13. Changes</h2>
      <p>If we change this notice, we will update the date above. If we want to use data you have already given for a new purpose, we will ask for your consent first.</p>
    </LegalPage>
  );
}
