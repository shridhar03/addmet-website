"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Activity, ExternalLink, FileText, FolderTree, Images, Inbox, LayoutDashboard, LogOut, Menu, Package, ShieldCheck, ShoppingBag, Sparkles, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { EnquiryAlerts } from "./EnquiryAlerts";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/content/services", label: "Services", icon: Sparkles },
  { href: "/admin/content/gallery", label: "Photo gallery", icon: Images },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/content", label: "Website content", icon: FileText },
  { href: "/admin/activity", label: "Activity log", icon: Activity },
  { href: "/admin/security", label: "Security & 2FA", icon: ShieldCheck },
];

export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [newCount, setNewCount] = useState(0);
  useEffect(() => setOpen(false), [path]);
  const matches = (h: string, exact?: boolean) => (exact ? path === h : path === h || path.startsWith(h + "/"));
  // The most specific match wins, so Services doesn't also light up Website content.
  const activeHref = nav.filter((n) => matches(n.href, n.exact)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (h: string) => h === activeHref;
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-20 items-center px-5"><Logo href="/admin" className="h-12 w-auto" /></div>
      <nav aria-label="Admin" className="flex-1 px-3">
        <ul className="grid gap-0.5">
          {nav.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-[3px] px-3 text-[14px] transition-colors ${isActive(href) ? "bg-white/10 text-gold-400" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
                <Icon className="size-4" aria-hidden />{label}
                {href === "/admin/enquiries" && newCount > 0 && <span className="ml-auto rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-bold text-navy-900">{newCount} new</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-white/10 p-4 lg:pb-14 text-[13px] text-white/60">
        <a href="/" target="_blank" className="flex items-center gap-2 py-1.5 hover:text-white"><ExternalLink className="size-4" />View website</a>
        <p className="mt-2 truncate" title={email}>{email}</p>
        <form action="/auth/signout?to=admin" method="post"><button className="mt-2 flex items-center gap-2 hover:text-white"><LogOut className="size-4" />Sign out</button></form>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-mist">
      {/* Mounted once for the whole panel, so there is a single live connection. */}
      <EnquiryAlerts onCount={setNewCount} />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-900 lg:block">{sidebar}</aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-navy-900 px-4 lg:hidden">
        <Logo href="/admin" className="h-10 w-auto" />
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-11 place-items-center text-white">{open ? <X /> : <Menu />}</button>
      </header>
      {open && <div className="fixed inset-0 top-16 z-40 bg-navy-900 lg:hidden">{sidebar}</div>}
      <main className="lg:pl-64"><div className="mx-auto max-w-[1280px] p-4 sm:p-8">{children}</div></main>
    </div>
  );
}
