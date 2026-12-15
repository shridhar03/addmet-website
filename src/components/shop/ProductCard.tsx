import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import type { ProductCard } from "@/lib/data/public";
import { formatINR } from "@/lib/money";

export function priceLabel(p: Pick<ProductCard, "purchase_mode" | "price_paise">) {
  if (p.purchase_mode === "fixed_price" && p.price_paise) return formatINR(p.price_paise);
  if (p.purchase_mode === "quote_only") return "Price on request";
  return "Not available online";
}

export function ProductCardView({ p }: { p: ProductCard }) {
  return (
    <Link href={`/products/${p.slug}`} className="group flex h-full flex-col border border-line bg-white transition-all duration-500 hover:-translate-y-1 hover:border-steel-600/40 hover:shadow-[0_20px_40px_-20px_rgba(7,20,38,0.35)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {p.image ? (
          <Image src={p.image} alt={p.imageAlt} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-ink/25"><Package className="size-10" aria-hidden /></div>
        )}
        {p.stock_status === "out_of_stock" && <span className="absolute left-3 top-3 bg-navy-900 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-white">Out of stock</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        {p.category && <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-steel-600">{p.category.name}</p>}
        <h3 className="mt-2 font-semibold leading-snug text-navy-900">{p.name}</h3>
        {p.short_description && <p className="mt-2 line-clamp-2 text-[14px] text-ink/60">{p.short_description}</p>}
        <p className="mt-auto pt-4 text-[15px] font-semibold text-navy-900">{priceLabel(p)}</p>
      </div>
    </Link>
  );
}
