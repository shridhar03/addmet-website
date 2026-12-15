import { LegalPage } from "@/components/legal/LegalPage";
import { company } from "@/content/company";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Privacy Policy", description: "How ADD MET Surface Technology collects and uses personal information.", path: "/privacy-policy" });

export default function Page() {
  return (
    <LegalPage title="Privacy Policy" updated="10 December 2026">
      <p>{company.legalName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) respects your privacy. This policy explains what information we collect through this website and how we use it.</p>
      <h2>Information we collect</h2>
      <ul>
        <li>Enquiry and quotation details you submit: name, company, email, phone, message and any file you attach.</li>
        <li>Order details: name, contact details, billing and shipping addresses, GSTIN (optional) and the products ordered.</li>
        <li>Payment status from our payment provider (Razorpay). We do not receive or store your card, UPI or bank credentials.</li>
        <li>A one-way hash of your IP address, used only to prevent spam and abuse.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To respond to enquiries, prepare quotations and fulfil orders.</li>
        <li>To issue invoices and meet our tax and legal obligations.</li>
        <li>To protect the website against spam and fraud.</li>
      </ul>
      <h2>Sharing</h2>
      <p>We share data only with service providers needed to run this website and process orders — hosting (Vercel), database and storage (Supabase), payments (Razorpay) and courier partners [to be confirmed] — or where required by law. We do not sell personal information.</p>
      <h2>Retention</h2>
      <p>Enquiries are kept for [to be confirmed] and order records for as long as required by Indian tax law.</p>
      <h2>Your choices</h2>
      <p>You may ask us to access, correct or delete your personal information by emailing <a href={`mailto:${company.email}`}>{company.email}</a>.</p>
      <h2>Contact</h2>
      <p>{company.legalName}, {company.address.line1}, {company.address.locality}, {company.address.city} – {company.address.postalCode}. Phone {company.phone}.</p>
    </LegalPage>
  );
}
