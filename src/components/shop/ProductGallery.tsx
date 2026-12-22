"use client";
import Image from "next/image";
import { useState } from "react";
import { Package } from "lucide-react";

export function ProductGallery({ images, name, priority = true }: { images: { src: string; alt: string }[]; name: string; priority?: boolean }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="grid aspect-square place-items-center border border-line bg-mist text-ink/25"><Package className="size-16" aria-label={`No image for ${name}`} /></div>;
  return (
    <div>
      <div className="relative aspect-square overflow-hidden border border-line bg-white">
        <Image key={images[i].src} src={images[i].src} alt={images[i].alt} fill priority={priority} sizes="(min-width:1024px) 45vw, 90vw" className="animate-[fadeIn_.4s_ease] object-contain p-4" />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-3" aria-label="Product images">
          {images.map((img, n) => (
            <li key={img.src}>
              <button type="button" aria-pressed={i === n} aria-label={`Image ${n + 1}`} onClick={() => setI(n)} className={`relative block aspect-square w-full border bg-white ${i === n ? "border-navy-900" : "border-line hover:border-steel-600"}`}>
                <Image src={img.src} alt="" fill sizes="100px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
