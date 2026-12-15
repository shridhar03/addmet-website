import { PageHeader } from "@/components/ui/Section";
import { CartView } from "@/components/shop/CartView";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Cart", description: "Your shopping cart.", path: "/cart", noindex: true });

export default function CartPage() {
  return (
    <>
      <PageHeader eyebrow="Cart" title="Your cart" />
      <section className="py-16"><div className="container-x"><CartView /></div></section>
    </>
  );
}
