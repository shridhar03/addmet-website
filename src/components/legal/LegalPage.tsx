import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/Section";

/** Policy pages ship as clearly-marked DRAFTS until ADD MET (and its legal adviser) approve them. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow="Policy" title={title} intro={`Last updated: ${updated}`} />
      <section className="py-16 sm:py-20">
        <div className="container-x max-w-3xl">
          <p role="note" className="mb-10 border-l-2 border-gold-500 bg-gold-400/10 px-5 py-4 text-[14px] text-ink/80">
            <strong>Draft for review.</strong> This policy is a starting template and must be reviewed and approved by ADD MET Surface Technology before payments are enabled. Items marked [to be confirmed] require a business decision.
          </p>
          <div className="prose-am [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy-900 [&_li]:mb-2 [&_li]:ml-5 [&_li]:list-disc [&_li]:text-ink/80">{children}</div>
        </div>
      </section>
    </>
  );
}
