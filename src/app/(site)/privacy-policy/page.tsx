import { LegalPage } from "@/components/legal/LegalPage";
import { company } from "@/content/company";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Privacy Notice",
  description: "How ADD MET Surface Technology collects, uses and protects personal data under India's Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025.",
  path: "/privacy-policy",
});

/**
 * Privacy notice written for the Digital Personal Data Protection Act, 2023 (DPDP Act)
 * and the Digital Personal Data Protection Rules, 2025. Items in [brackets] are business
 * decisions ADD MET must confirm.
 */
export default function Page() {
  const mail = <a href={`mailto:${company.email}`}>{company.email}</a>;
  return (
    <LegalPage title="Privacy Notice" updated="21 December 2026">
      <p>
        {company.legalName} (&ldquo;ADD MET&rdquo;, &ldquo;we&rdquo;) is the <strong>Data Fiduciary</strong> for the personal data you share on this website.
        This notice explains, in plain language, what we collect, why, how long we keep it and how you can exercise your rights under the
        Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025.
      </p>

      <h2>1. What we collect and why</h2>
      <ul>
        <li><strong>Enquiry and quotation requests:</strong> your name, company, email, phone number, the product or service you are interested in, your requirement (material, part size, coating thickness, quantity, date needed), your message and any drawing or photo you attach. <em>Purpose:</em> to reply to you and prepare a quotation.</li>
        <li><strong>Proof of consent:</strong> the date and the version of this notice you agreed to. <em>Purpose:</em> to show that we had your consent, as the law requires.</li>
        <li><strong>Security data:</strong> a one-way scrambled (hashed) form of your IP address, which cannot be turned back into the address. <em>Purpose:</em> to stop spam and abuse of the enquiry form.</li>
        <li><strong>Orders (only if online ordering is switched on):</strong> billing and shipping details, optional GSTIN and the items ordered. <em>Purpose:</em> to fulfil the order and meet tax law. We never receive card, UPI or bank credentials.</li>
      </ul>
      <p>We do not use cookies for advertising or tracking, we do not sell personal data, and we do not use it for marketing unless you separately ask us to.</p>

      <h2>2. Your consent</h2>
      <p>
        We process enquiry data only after you tick the consent box on the form. The box is never pre-ticked. You can <strong>withdraw consent at any time</strong>,
        as easily as you gave it, by emailing {mail} or messaging us on WhatsApp. After you withdraw, we stop processing your data and delete it,
        unless a law requires us to keep part of it (for example, invoices).
      </p>

      <h2>3. WhatsApp and email</h2>
      <p>
        If you choose to send your enquiry through WhatsApp or email, the message goes through that service (WhatsApp is run by Meta Platforms; email by your own provider),
        and its own privacy terms also apply. Only send what you are comfortable sharing there.
      </p>
      <p>
        When you send an enquiry from this website, a copy of the details you typed is also saved in our enquiry register (a Google Sheet that only ADD MET can open),
        and we email you a confirmation with your reference number. If you place an order with us, we may send <strong>one</strong> email (and possibly one WhatsApp message)
        a couple of days after delivery asking how we did and inviting a Google review. You can tell us to stop at any time.
      </p>

      <h2>4. Who we share it with</h2>
      <p>Only with service providers that process data on our behalf and under our instructions (Data Processors), and only as much as they need:</p>
      <ul>
        <li>Website hosting: GitHub Pages or Vercel.</li>
        <li>Enquiry register and confirmation emails: Google (Google Sheets and Gmail).</li>
        <li>Database and file storage: Supabase (servers in Mumbai, India, where available).</li>
        <li>Payments, only if online ordering is enabled: Razorpay.</li>
      </ul>
      <p>We also disclose data where an Indian law or a lawful order requires it.</p>

      <h2>5. How long we keep it</h2>
      <ul>
        <li>Enquiries that do not lead to an order: deleted <strong>[24 months — to be confirmed]</strong> after our last contact with you, or sooner if you ask.</li>
        <li>Orders and invoices: kept for as long as Indian tax and accounting law requires.</li>
        <li>Security and access logs: kept for one year, as the DPDP Rules require, then deleted.</li>
      </ul>

      <h2>6. How we protect it</h2>
      <ul>
        <li>All traffic is encrypted (HTTPS). Attachments are stored privately and opened only through short-lived links.</li>
        <li>Database access is locked down by row-level security. Only ADD MET&rsquo;s administrator can read enquiries, and the admin account is protected by two-factor authentication.</li>
        <li>Admin actions are recorded in an activity log.</li>
      </ul>

      <h2>7. Your rights</h2>
      <p>Under the DPDP Act you can ask us to:</p>
      <ul>
        <li>give you a summary of the personal data we hold about you and how we process it;</li>
        <li>correct, complete or update it;</li>
        <li>erase it, where it is no longer needed or you withdraw consent;</li>
        <li>nominate another person to exercise these rights if you die or become unable to;</li>
        <li>resolve a grievance about how we handled your data.</li>
      </ul>
      <p>Write to {mail} with the subject &ldquo;Data request&rdquo;. We will reply within <strong>90 days</strong> at the latest, and usually much sooner. We may ask you to confirm your identity first.</p>

      <h2>8. Grievance officer</h2>
      <p>
        <strong>[Name — to be confirmed]</strong>, Grievance Officer, {company.legalName}, {company.address.line1}, {company.address.locality}, {company.address.city} – {company.address.postalCode}.
        Email {mail}, phone <a href={company.phoneHref}>{company.phone}</a>.
        If you are not satisfied with our response, you can complain to the Data Protection Board of India.
      </p>

      <h2>9. Data breaches</h2>
      <p>If a breach affects your personal data, we will inform you and the Data Protection Board of India as the DPDP Rules require, explaining what happened, the likely impact and what we are doing about it.</p>

      <h2>10. Children</h2>
      <p>This website is for businesses. We do not knowingly collect data from anyone under 18. If you are under 18, please do not submit the form.</p>

      <h2>11. Changes</h2>
      <p>If we change this notice, we will update the date above. If a change affects how we use data you have already given, we will ask for your consent again.</p>
    </LegalPage>
  );
}
