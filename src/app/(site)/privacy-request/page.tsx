import Link from "next/link";
import { PageHeader } from "@/components/ui/Section";
import { PrivacyRequestForm } from "@/components/forms/PrivacyRequestForm";
import { getContact } from "@/lib/data/public";
import { PRIVACY_REPLY_DAYS } from "@/lib/privacy";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "Privacy Request",
  description: "Withdraw your consent, or ask ADD MET Surface Technology to show, correct or delete the personal data you shared.",
  path: "/privacy-request",
});

export default async function Page() {
  const contact = await getContact();
  return (
    <>
      <PageHeader eyebrow="Your data" title="Privacy Request" intro="Withdraw your consent, or ask us to show, correct or delete the personal data you shared with us. It is free." />
      <section className="py-16 sm:py-20">
        <div className="container-x max-w-3xl">
          <p className="mb-8 leading-relaxed text-ink/80">
            We reply within {PRIVACY_REPLY_DAYS} days. You can also email <a href={`mailto:${contact.email}`} className="underline">{contact.email}</a> or
            call <a href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`} className="underline">{contact.phone}</a>. Read the <Link href="/privacy-policy" className="underline">privacy notice</Link> to see what we collect and why.
          </p>
          <PrivacyRequestForm email={contact.email} />
        </div>
      </section>
    </>
  );
}
