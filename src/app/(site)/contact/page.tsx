import { Mail, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { getContact, getServices } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;
export const metadata = pageMetadata({ title: "Contact Us | MIDC Shiroli, Kolhapur", description: "Contact ADD MET Surface Technology, Plot No. D-12, MIDC Shiroli, Kolhapur – 416122. Phone +91 88794 30795.", path: "/contact" });

export default async function ContactPage() {
  const [contact, services] = await Promise.all([getContact(), getServices()]);
  const mapQuery = encodeURIComponent("Plot No. D-12, MIDC Shiroli, Kolhapur 416122");
  return (
    <>
      <PageHeader fx="skew" eyebrow="Contact" title="Talk to our surface technology team." intro="Tell us about your components and the performance you need — corrosion, wear, friction or release." />
      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="grid gap-px self-start bg-line">
            {[
              { icon: MapPin, t: "Address", v: contact.addressLines.join(", "), href: `https://www.google.com/maps/search/?api=1&query=${mapQuery}` },
              { icon: Phone, t: "Phone", v: contact.phone, href: `tel:${contact.phone.replace(/[^+0-9]/g, "")}` },
              { icon: Mail, t: "Email", v: contact.email, href: `mailto:${contact.email}` },
            ].map(({ icon: Icon, t, v, href }) => (
              <a key={t} href={href} target={t === "Address" ? "_blank" : undefined} rel="noopener" className="group flex gap-4 bg-white p-7 transition-colors hover:bg-mist">
                <Icon aria-hidden className="mt-1 size-5 shrink-0 text-steel-600" />
                <span><span className="block font-mono text-[11px] uppercase tracking-[0.18em] text-ink/50">{t}</span><span className="mt-1 block text-lg font-medium text-navy-900 group-hover:text-steel-600">{v}</span></span>
              </a>
            ))}
            <div className="bg-white p-7 text-[14px] text-ink/60">GSTIN {contact.gstin}</div>
          </div>
          <EnquiryForm interests={services.map((s) => s.name)} />
        </div>
      </section>
    </>
  );
}
