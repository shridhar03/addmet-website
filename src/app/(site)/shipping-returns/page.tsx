import { LegalPage } from "@/components/legal/LegalPage";
import { getContact } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({ title: "Delivery and Returns", description: "How delivery and problems with coated components are handled at ADD MET Surface Technology, Kolhapur.", path: "/shipping-returns" });

export default async function Page() {
  const contact = await getContact();
  return (
    <LegalPage title="Delivery and Returns" updated="22 December 2026">
      <p>We coat components that customers send us. We do not sell or take payment on this website, so there are no online orders to cancel, return or refund.</p>
      <h2>Delivery</h2>
      <p>Transport of your components to and from our works, the completion date and any charges are agreed in the written quotation for each job.</p>
      <h2>If there is a problem with coated parts</h2>
      <p>
        Tell us as soon as you notice it, with your job or invoice number and photographs, at <a href={`mailto:${contact.email}`}>{contact.email}</a> or <a href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`}>{contact.phone}</a>.
        Please keep the parts so that we can inspect them. We settle the matter under the quotation agreed for that job and Indian law.
      </p>
    </LegalPage>
  );
}
