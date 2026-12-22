import { PageHeader, SectionHeading, AwaitingContent } from "@/components/ui/Section";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { getContent } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Coating Quality: Uniform, Dense Nickel Deposits",
  description: "Uniform deposit thickness, dimensional precision and dense, non-porous electroless nickel coatings from ADD MET Surface Technology, MIDC Shiroli, Kolhapur.",
  path: "/quality",
});

const documented = [
  ["Uniform deposit", "Chemical nickel produces a deposit of uniform thickness over the entire surface of the part, with no excess or shortfall at high points."],
  ["Dimensional precision", "Very thin deposits (minimum 5 µm) with uniformity and dimensional precision — eliminating finish grinding in most cases."],
  ["Dense, non-porous", "Electroless nickel carbide coatings are dense and without porosities."],
  ["Precise thickness in holes", "Carbide coatings give precise thickness even in holes and complex geometries."],
  ["No dimensional change", "After mechanical treatment, the part keeps its natural form without dimensional change, contaminant-free."],
  ["Contamination removal", "Passivation removes free iron and contamination from stainless steel surfaces."],
];

export default async function QualityPage() {
  const qa = await getContent("quality.process");
  return (
    <>
      <PageHeader fx="wipe" eyebrow="Quality assurance" title="Consistency you can measure on the part." intro="The quality characteristics below are documented in ADD MET's treatment specifications." />
      <section className="py-20 sm:py-24">
        <ul className="container-x grid gap-px bg-line md:grid-cols-2 lg:grid-cols-3">
          {documented.map(([t, d], i) => (
            <li key={t} className="bg-paper"><Reveal immediate={i < 3} delay={(i % 3) * 0.05} className="h-full p-8"><h2 className="text-xl font-semibold text-navy-900">{t}</h2><p className="mt-3 text-[15px] leading-relaxed text-ink/70">{d}</p></Reveal></li>
          ))}
        </ul>
      </section>
      <section className="bg-mist py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Inspection & testing" title="Our quality process" />
          <Reveal className="mt-10">
            {qa?.body ? <div className="prose-am max-w-3xl text-[17px]"><p>{qa.body}</p></div> : (
              <AwaitingContent title="Inspection methods and test equipment" body="Thickness measurement, hardness and adhesion testing methods, inspection reports and quality standards will be published here once confirmed by ADD MET. Edit in Admin → Content (key: quality.process)." />
            )}
          </Reveal>
          <ButtonLink href="/certifications" variant="outline-dark" className="mt-10">Certifications</ButtonLink>
        </div>
      </section>
    </>
  );
}
