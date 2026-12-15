import { PageHeader } from "@/components/ui/Section";
import { AccountSignIn } from "@/components/shop/AccountSignIn";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Order History", description: "View your orders.", path: "/account", noindex: true });

export default async function AccountPage() {
  if (!isSupabaseConfigured) {
    return <><PageHeader eyebrow="Account" title="Order history" /><section className="py-16"><div className="container-x"><p className="text-ink/70">Order history is not available yet.</p></div></section></>;
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return (
      <>
        <PageHeader eyebrow="Account" title="Order history" intro="Enter the email you used at checkout. We'll send you a secure sign-in link." />
        <section className="py-16"><div className="container-x max-w-lg"><AccountSignIn /></div></section>
      </>
    );
  }
  // RLS returns only orders whose email matches the signed-in user's email.
  const { data: orders } = await supabase.from("orders").select("id,order_number,status,total_paise,created_at").order("created_at", { ascending: false });
  return (
    <>
      <PageHeader eyebrow="Account" title="Order history" intro={`Signed in as ${user.email}`} />
      <section className="py-16">
        <div className="container-x">
          {!orders?.length ? <p className="text-ink/70">No orders yet.</p> : (
            <div className="overflow-x-auto border border-line bg-white">
              <table className="w-full min-w-[560px] text-left text-[15px]">
                <thead className="border-b border-line bg-mist text-[13px] text-ink/60"><tr><th className="p-4 font-medium">Order</th><th className="p-4 font-medium">Date</th><th className="p-4 font-medium">Status</th><th className="p-4 text-right font-medium">Total</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {orders.map((o) => (
                    <tr key={o.id}><td className="p-4"><a href={`/order-confirmation/${o.id}`} className="font-semibold text-steel-600 hover:underline">{o.order_number}</a></td><td className="p-4">{new Date(o.created_at).toLocaleDateString("en-IN")}</td><td className="p-4 capitalize">{o.status.replace(/_/g, " ")}</td><td className="p-4 text-right">{formatINR(o.total_paise)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <form action="/auth/signout" method="post" className="mt-8"><button className="text-[14px] text-ink/60 underline">Sign out</button></form>
        </div>
      </section>
    </>
  );
}
