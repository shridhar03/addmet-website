import Image from "next/image";
import { FileText } from "lucide-react";
import { PageHeader, AwaitingContent } from "@/components/ui/Section";
import { getCertifications } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
// An empty page is kept out of search results until something is published.
export async function generateMetadata() {
  return pageMetadata({ title: "Certifications", description: "Certifications and quality approvals held by ADD MET Surface Technology, Kolhapur, for chemical nickel and surface coating work.", path: "/certifications", noindex: (await getCertifications()).length === 0 });
}

export default async function CertificationsPage() {
  const certs = await getCertifications();
  return (
    <>
      <PageHeader eyebrow="Certifications" title="Certifications & registrations" intro="Only certificates verified by ADD MET are published on this page." />
      <section className="py-20 sm:py-24">
        <div className="container-x">
          {certs.length === 0 ? (
            <AwaitingContent title="No certifications published yet" body="Certificates will appear here after ADD MET uploads and publishes them in the admin dashboard." />
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {certs.map((c) => (
                <li key={c.id} className="flex flex-col border border-line bg-white">
                  {c.image && <div className="relative aspect-[4/3] bg-mist"><Image src={c.image} alt={c.name} fill sizes="33vw" className="object-contain p-6" /></div>}
                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-lg font-semibold text-navy-900">{c.name}</h2>
                    {c.issuer && <p className="mt-1 text-[14px] text-ink/70">Issued by {c.issuer}</p>}
                    {c.certificate_number && <p className="mt-1 font-mono text-[12px] text-ink/70">No. {c.certificate_number}</p>}
                    {c.valid_until && <p className="mt-1 text-[13px] text-ink/70">Valid until {new Date(c.valid_until).toLocaleDateString("en-IN")}</p>}
                    {c.file && <a href={c.file} target="_blank" rel="noopener" className="mt-auto inline-flex items-center gap-2 pt-5 text-[14px] font-semibold text-steel-600"><FileText className="size-4" aria-hidden />View certificate</a>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
