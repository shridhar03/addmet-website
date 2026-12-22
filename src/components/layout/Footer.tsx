import Link from "next/link";
import { ArrowUp, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { AnimatedText, HighlightSweep } from "@/components/motion/TextFx";
import type { ContactInfo } from "@/lib/data/public";

type L = { href: string; label: string };

export function Footer({ products, contact }: { products: { slug: string; name: string }[]; contact: ContactInfo }) {
  const tel = `tel:${contact.phone.replace(/[^+0-9]/g, "")}`;
  const wa = `https://wa.me/${contact.phone.replace(/[^0-9]/g, "")}`;
  const cols: { title: string; links: L[] }[] = [
    { title: "Products", links: [...products.map((p) => ({ href: `/products/${p.slug}`, label: p.name })), { href: "/products", label: "All products" }] },
    { title: "Company", links: [
      { href: "/about", label: "About us" }, { href: "/surface-treatments", label: "Surface treatments" },
      { href: "/technology", label: "Technology" }, { href: "/quality", label: "Quality assurance" },
      { href: "/industries", label: "Industries" }, { href: "/applications", label: "Applications" },
    ] },
    { title: "Support", links: [
      { href: "/request-quote", label: "Request a quote" }, { href: "/contact", label: "Contact us" },
      { href: "/resources", label: "Resources & downloads" }, { href: "/certifications", label: "Certifications" },
    ] },
  ];

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white">
      {/* call to action band */}
      <div className="relative border-b border-white/10">
        <div className="container-x relative flex flex-col gap-8 py-14 md:flex-row md:items-center md:justify-between md:py-16">
          <div className="max-w-2xl">
            <p className="eyebrow text-gold-400">Start a project</p>
            <p className="mt-4 font-display text-[clamp(1.6rem,3.2vw,2.5rem)] font-semibold leading-[1.1]">
              <AnimatedText fx="rise" text="Tell us about your components." /> <AnimatedText fx="rise" delay={0.3} text="We'll recommend the" />{" "}
              <HighlightSweep color="bg-gold-400/35" delay={0.9}><AnimatedText fx="rise" delay={0.5} text="right surface." /></HighlightSweep>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/request-quote">Request a quote</ButtonLink>
            <ButtonLink href={wa} variant="outline-light" target="_blank" rel="noopener">WhatsApp us</ButtonLink>
          </div>
        </div>
      </div>

      <div className="container-x relative grid gap-12 py-14 lg:grid-cols-12 lg:gap-10 lg:py-16">
        <div className="lg:col-span-4">
          <Logo className="h-12 w-auto" />
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-white/65">
            Chemical nickel and special plating for critical and precision metal components — from small parts to large parts.
          </p>
          <ul className="mt-7 grid gap-1 text-[14px] text-white/80">
            <li className="flex gap-3 py-2"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-400" /><span>{contact.addressLines.join(", ")}</span></li>
            <li><a className="flex min-h-11 items-center gap-3 hover:text-gold-400" href={tel}><Phone aria-hidden className="size-4 shrink-0 text-gold-400" />{contact.phone}</a></li>
            <li><a className="flex min-h-11 items-center gap-3 break-all hover:text-gold-400" href={`mailto:${contact.email}`}><Mail aria-hidden className="size-4 shrink-0 text-gold-400" />{contact.email}</a></li>
          </ul>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-8">
          {cols.map((c) => (
            <div key={c.title} className={c.title === "Products" ? "col-span-2 sm:col-span-1" : ""}>
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-gold-400">{c.title}</h2>
              <ul className="mt-4 grid">
                {c.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="group inline-flex min-h-10 items-center text-[14px] text-white/70 transition-colors hover:text-white">
                      <span className="mr-0 h-px w-0 bg-gold-400 transition-all duration-300 group-hover:mr-2 group-hover:w-3" aria-hidden />
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-[13px] text-white/50 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p>© {new Date().getFullYear()} ADD MET Surface Technology · Kolhapur, Maharashtra{contact.gstin ? ` · GSTIN ${contact.gstin}` : ""}</p>
            <p>
              Designed &amp; developed by{" "}
              <a href="https://vertextechnologiesatara.com/" target="_blank" rel="noopener" className="font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">
                Vertex Technologies
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <Link href="/privacy-policy" className="inline-flex min-h-10 items-center hover:text-white">Privacy</Link>
            <Link href="/terms" className="inline-flex min-h-10 items-center hover:text-white">Terms</Link>
            <Link href="/privacy-request" className="inline-flex min-h-10 items-center hover:text-white">Privacy request</Link>
            <a href="#main" className="inline-flex min-h-10 items-center gap-1.5 text-white/70 hover:text-gold-400">
              Back to top <ArrowUp aria-hidden className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
