import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/Section";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow="Policy" title={title} intro={`Last updated: ${updated}`} />
      <section className="py-16 sm:py-20">
        <div className="container-x max-w-3xl">
          <div className="prose-am [&_a]:underline [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy-900 [&_li]:mb-2 [&_li]:ml-5 [&_li]:list-disc [&_li]:text-ink/80">{children}</div>
        </div>
      </section>
    </>
  );
}
