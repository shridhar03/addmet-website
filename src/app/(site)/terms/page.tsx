import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { company } from "@/content/company";
import { getContact } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({ title: "Terms of Use", description: "Terms for using the ADD MET Surface Technology website and requesting quotations.", path: "/terms" });

export default async function Page() {
  const contact = await getContact();
  return (
    <LegalPage title="Terms of Use" updated="22 December 2026">
      <p>
        This website is run by {company.legalName}, {contact.addressLines.join(", ")} (GSTIN {contact.gstin}). By using it you agree to these terms.
      </p>
      <h2>Information on this website</h2>
      <p>Technical descriptions are general information. Whether a treatment suits a specific component must be confirmed with our team before you order.</p>
      <h2>Enquiries and quotations</h2>
      <ul>
        <li>The website takes enquiries only. Nothing is sold or paid for online.</li>
        <li>An enquiry is not an order. Work starts only after we give a written quotation and you accept it.</li>
        <li>Price, GST, validity, delivery and any warranty are those stated in the quotation. If it differs from this website, the quotation applies.</li>
      </ul>
      <h2>Using the website</h2>
      <ul>
        <li>Give correct details, and send only drawings and files that you are allowed to share.</li>
        <li>Do not send harmful files, try to break into the website or use it for anything unlawful.</li>
      </ul>
      <h2>Your drawings</h2>
      <p>Drawings and photos you send remain yours. We use them only to answer your enquiry and do the work you order.</p>
      <h2>Our content</h2>
      <p>The text, photographs and logo on this website may not be copied for commercial use without our written permission.</p>
      <h2>Liability</h2>
      <p>
        We try to keep the website correct and available, but we do not guarantee that it is free of errors or interruptions. As far as the law allows, we are not liable for loss caused only by relying on general information on this website.
        Nothing here limits liability that cannot be limited under Indian law, or what we agree in a quotation.
      </p>
      <h2>Privacy</h2>
      <p>Our <Link href="/privacy-policy">privacy notice</Link> explains how we handle personal data.</p>
      <h2>Complaints</h2>
      <p>Email <a href={`mailto:${contact.email}`}>{contact.email}</a> or call <a href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`}>{contact.phone}</a>.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. The courts at Kolhapur, Maharashtra have jurisdiction.</p>
    </LegalPage>
  );
}
