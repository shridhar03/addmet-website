import { PageHeader, SectionHeading, AwaitingContent } from "@/components/ui/Section";
import { Reveal } from "@/components/motion/Reveal";
import { getContent, getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Electroless Nickel Plating Process & Technology",
  description: "Electroless (auto-catalytic) nickel, composite nickel–molybdenum, nickel–carbide and nickel–silicon dioxide deposition, passivation and abrasive-media treatment.",
  path: "/technology",
});

export default async function TechnologyPage() {
  const [services, infra] = await Promise.all([getServices(), getContent("technology.infrastructure")]);
  return (
    <>
      <PageHeader fx="letters" eyebrow="Technology & infrastructure" title="Process chemistry that adds function to the surface." intro="ADD MET treats small parts through to large parts with chemical nickel plating and advanced plating." />
      <section className="py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Process technologies" title="How each treatment works." />
          <div className="mt-12 overflow-x-auto border border-line bg-white">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="bg-navy-900 text-white"><tr><th className="p-4 font-medium">Treatment</th><th className="p-4 font-medium">Process / composition</th><th className="p-4 font-medium">Documented figures</th></tr></thead>
              <tbody className="divide-y divide-line">
                {services.map((s) => {
                  const proc = s.specs.find((x) => /process|composition|chemistry/i.test(x.label));
                  const figs = s.specs.filter((x) => x !== proc).map((x) => `${x.label}: ${x.value}`);
                  return (
                    <tr key={s.slug} className="align-top">
                      <th scope="row" className="p-4 font-semibold text-navy-900">{s.name}</th>
                      <td className="p-4 text-ink/75">{proc?.value ?? "—"}</td>
                      <td className="p-4 text-ink/75">{figs.length ? figs.join(" · ") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="bg-mist py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Infrastructure" title="Plant & equipment" />
          <Reveal className="mt-10">
            {infra?.body ? <div className="prose-am max-w-3xl text-[17px]"><p>{infra.body}</p></div> : (
              <AwaitingContent title="Machinery and facility details" body="Tank capacities, maximum part sizes, equipment and facility photographs will appear here once supplied and approved by ADD MET. Edit them in Admin → Content (key: technology.infrastructure)." />
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}
