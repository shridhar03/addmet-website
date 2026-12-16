import { LegalPage } from "@/components/legal/LegalPage";
import { company } from "@/content/company";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Shipping and Returns Policy", description: "Shipping, returns, cancellation and refund policy for ADD MET Surface Technology orders and coated components.", path: "/shipping-returns" });

export default function Page() {
  return (
    <LegalPage title="Shipping and Returns Policy" updated="10 December 2026">
      <h2>Shipping</h2>
      <ul>
        <li>We ship within India. Shipping charges, where applicable, are shown at checkout before payment.</li>
        <li>Orders are dispatched within [to be confirmed] business days of payment verification.</li>
        <li>Tracking details are shared by email once dispatched.</li>
      </ul>
      <h2>Cancellations</h2>
      <p>You may cancel an order before it is dispatched by emailing <a href={`mailto:${company.email}`}>{company.email}</a> with your order number.</p>
      <h2>Returns</h2>
      <p>Returns are accepted within [to be confirmed] days of delivery for items that are damaged in transit or not as described. Custom or made-to-order items [to be confirmed].</p>
      <h2>Refunds</h2>
      <p>Approved refunds are issued to the original payment method through Razorpay within [to be confirmed] business days.</p>
      <h2>Coating services</h2>
      <p>Surface treatment services on customer-supplied components are governed by the quotation and terms agreed for that job.</p>
    </LegalPage>
  );
}
