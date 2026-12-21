"use client";
import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Trash2, Upload } from "lucide-react";
import { uploadAsset } from "./Upload";
import { publicAssetUrl } from "@/lib/supabase/storage";

export function ImagesEditor({ initial, folder, prefix = "image", hint = "First image is the main image. Remember to save the product." }: { initial: { path: string; alt: string }[]; folder: string; prefix?: string; hint?: string }) {
  const [imgs, setImgs] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const move = (i: number, d: number) => setImgs((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {imgs.map((img, i) => (
          <li key={img.path} className="border border-line bg-white p-2">
            <input type="hidden" name={`${prefix}.path`} value={img.path} />
            <div className="relative aspect-square bg-mist"><Image src={publicAssetUrl(img.path)!} alt="" fill sizes="160px" className="object-contain" /></div>
            <input name={`${prefix}.alt`} defaultValue={img.alt} placeholder="Alt text" aria-label="Image alt text" className="field mt-2 py-1.5 text-[13px]" />
            <div className="mt-2 flex justify-between">
              <span className="flex gap-1">
                <button type="button" aria-label="Move left" onClick={() => move(i, -1)} className="grid size-8 place-items-center hover:bg-mist"><ArrowLeft className="size-3.5" /></button>
                <button type="button" aria-label="Move right" onClick={() => move(i, 1)} className="grid size-8 place-items-center hover:bg-mist"><ArrowRight className="size-3.5" /></button>
              </span>
              <button type="button" aria-label="Remove image" onClick={() => setImgs((r) => r.filter((_, n) => n !== i))} className="grid size-8 place-items-center text-ink/50 hover:text-red-700"><Trash2 className="size-3.5" /></button>
            </div>
          </li>
        ))}
      </ul>
      <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-dashed border-line bg-white px-4 text-[13px] hover:border-steel-600">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload images
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={async (e) => {
          const files = [...(e.target.files ?? [])]; if (!files.length) return;
          setBusy(true); setErr("");
          try { for (const f of files) { const p = await uploadAsset(f, folder); setImgs((r) => [...r, { path: p, alt: "" }]); } }
          catch (x) { setErr(x instanceof Error ? x.message : "Upload failed"); } finally { setBusy(false); e.target.value = ""; }
        }} />
      </label>
      {err && <p className="mt-1 text-[13px] text-red-700">{err}</p>}
      <p className="mt-1 text-[12px] text-ink/50">{hint} Removed photos are deleted when you save.</p>
    </div>
  );
}
