import { PageHeader } from "@/components/ui/Section";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ title: "Request a Quote", description: "Request a quotation for chemical nickel, ENLUBE, nickel carbide, nickel silicon dioxide, passivation or mechanical surface treatment.", path: "/request-quote" });

export default async function QuotePage({ searchParams }: { searchParams: Promise<{ interest?: string }> }) {
  const [{ interest }, services] = await Promise.all([searchParams, getServices()]);
  return (
    <>
      <PageHeader eyebrow="Request a quote" title="Get a quotation for your components." />
      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <ol className="grid content-start gap-8">
            {[
              ["Share your requirement", "Material, dimensions, quantity, and the property you need — corrosion, wear, hardness or lubricity."],
              ["We review it", "Our team reviews the component and recommends a suitable treatment."],
              ["Receive your quotation", "We contact you with a quotation and delivery timeline."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-5"><span className="font-mono text-[13px] text-gold-500">{String(i + 1).padStart(2, "0")}</span><div><h2 className="font-semibold text-navy-900">{t}</h2><p className="mt-1 text-[15px] text-ink/65">{d}</p></div></li>
            ))}
          </ol>
          <EnquiryForm type="quote" interests={services.map((s) => s.name)} defaultInterest={interest?.slice(0, 200) ?? ""} />
        </div>
      </section>
    </>
  );
}
