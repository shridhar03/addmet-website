"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";

type NavLink = { href: string; label: string; note?: string };
type NavGroup = { label: string; href: string; children?: NavLink[] };

export function Header({ treatments, products }: { treatments: { slug: string; name: string }[]; products: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);

  const nav: NavGroup[] = [
    {
      label: "Surface Treatments", href: "/surface-treatments",
      children: [...treatments.map((t) => ({ href: `/surface-treatments/${t.slug}`, label: t.name })), { href: "/surface-treatments", label: "All treatments →" }],
    },
    { label: "Products", href: "/products", children: [
      ...products.map((p) => ({ href: `/products/${p.slug}`, label: p.name })),
      { href: "/products", label: "All products →" },
    ] },
    { label: "Industries", href: "/industries", children: [
      { href: "/industries", label: "Industries we serve" },
      { href: "/applications", label: "Applications" },
    ] },
    { label: "Company", href: "/about", children: [
      { href: "/about", label: "About us" },
      { href: "/technology", label: "Technology & infrastructure" },
      { href: "/quality", label: "Quality assurance" },
      { href: "/certifications", label: "Certifications" },
    ] },
    { label: "Contact", href: "/contact" },
  ];

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMobile(false); setOpen(null); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || mobile ? "bg-navy-900/92 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl" : "bg-gradient-to-b from-navy-950/70 to-transparent"}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-gold-400 focus:px-3 focus:py-2 focus:text-navy-900">Skip to content</a>
      <div className={`container-x flex items-center justify-between gap-6 transition-all duration-500 ${scrolled ? "h-[68px]" : "h-[84px]"}`}>
        <Logo animate delay={0.3} className={`w-auto transition-all duration-500 ${scrolled ? "h-9" : "h-10 sm:h-11"}`} />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((g) => (
              <li key={g.label} className="relative" onMouseEnter={() => g.children && setOpen(g.label)} onMouseLeave={() => setOpen(null)}>
                {g.children ? (
                  <button
                    type="button"
                    aria-expanded={open === g.label}
                    aria-haspopup="true"
                    onClick={() => setOpen(open === g.label ? null : g.label)}
                    onKeyDown={(e) => e.key === "Escape" && setOpen(null)}
                    className={`flex items-center gap-1 px-3.5 py-2 text-[14px] font-medium transition-colors ${active(g.href) ? "text-gold-400" : "text-white/85 hover:text-white"}`}
                  >
                    {g.label}
                    <ChevronDown aria-hidden className={`size-3.5 transition-transform ${open === g.label ? "rotate-180" : ""}`} />
                  </button>
                ) : (
                  <Link href={g.href} className={`block px-3.5 py-2 text-[14px] font-medium transition-colors ${active(g.href) ? "text-gold-400" : "text-white/85 hover:text-white"}`}>{g.label}</Link>
                )}
                <AnimatePresence>
                  {g.children && open === g.label && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.2 }}
                      className="absolute left-0 top-full pt-2"
                    >
                      <ul className="min-w-[300px] border border-white/10 bg-navy-900/97 p-2 shadow-2xl backdrop-blur-xl">
                        {g.children.map((c) => (
                          <li key={c.href + c.label}>
                            <Link href={c.href} className="block px-3.5 py-2.5 text-[14px] text-white/80 transition-colors hover:bg-white/5 hover:text-gold-400">{c.label}</Link>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <ButtonLink href="/request-quote" arrow={false} className="!min-h-10 whitespace-nowrap !px-5 !py-2 text-[13px]">
              Request a Quote
            </ButtonLink>
          </span>
          <button type="button" onClick={() => setMobile(!mobile)} aria-expanded={mobile} aria-controls="mobile-menu" aria-label={mobile ? "Close menu" : "Open menu"} className="grid size-11 place-items-center text-white lg:hidden">
            {mobile ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobile && (
          <motion.nav
            id="mobile-menu" aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "calc(100dvh - 68px)" }} exit={{ opacity: 0, height: 0 }}
            className="overflow-y-auto border-t border-white/10 bg-navy-900 lg:hidden"
          >
            <ul className="container-x py-6">
              {nav.map((g) => (
                <li key={g.label} className="border-b border-white/10 py-4">
                  <Link href={g.href} className="font-display text-xl font-semibold text-white">{g.label}</Link>
                  {g.children && (
                    <ul className="mt-3 grid gap-1">
                      {g.children.map((c) => (
                        <li key={c.href + c.label}><Link href={c.href} className="block py-2 text-[15px] text-white/65">{c.label}</Link></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              <li className="pt-6">
                <ButtonLink href="/request-quote" className="w-full">Request a Quote</ButtonLink>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
