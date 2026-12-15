import { PageHeader } from "@/components/ui/Section";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { paymentsEnabled } from "@/lib/env";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Checkout", description: "Secure checkout.", path: "/checkout", noindex: true });

export default function CheckoutPage() {
  return (
    <>
      <PageHeader eyebrow="Checkout" title="Secure checkout" />
      <section className="py-16"><div className="container-x"><CheckoutForm paymentsEnabled={paymentsEnabled()} /></div></section>
    </>
  );
}
