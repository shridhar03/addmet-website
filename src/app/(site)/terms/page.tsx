import { LegalPage } from "@/components/legal/LegalPage";
import { company } from "@/content/company";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Terms and Conditions", description: "Terms for using the ADD MET Surface Technology website and purchasing online.", path: "/terms" });

export default function Page() {
  return (
    <LegalPage title="Terms and Conditions" updated="10 December 2026">
      <p>These terms govern use of this website and purchases made through it from {company.legalName} (GSTIN {company.gstin}).</p>
      <h2>Information on this website</h2>
      <p>Technical descriptions are general information. Suitability of a treatment for a specific component must be confirmed with our team before ordering.</p>
      <h2>Quotations</h2>
      <p>Coating and treatment services are supplied against a written quotation. A quotation is valid for [to be confirmed] days unless stated otherwise.</p>
      <h2>Online orders</h2>
      <ul>
        <li>Prices are shown in Indian Rupees. GST is added at checkout at the rate shown for each product.</li>
        <li>An order is confirmed only after payment is verified by our payment provider and our server.</li>
        <li>We may cancel an order and issue a full refund if a product is unavailable or a pricing error has occurred.</li>
      </ul>
      <h2>Liability</h2>
      <p>[To be confirmed by ADD MET&apos;s legal adviser.]</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Courts at Kolhapur, Maharashtra have jurisdiction [to be confirmed].</p>
    </LegalPage>
  );
}
