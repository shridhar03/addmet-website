"use client";
import Image from "next/image";
import { useState } from "react";
import { Loader2, Upload as UploadIcon, X } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { publicAssetUrl } from "@/lib/supabase/storage";

const ACCEPT = { image: "image/jpeg,image/png,image/webp,image/avif", file: "application/pdf,image/jpeg,image/png,image/webp" };

/** Uploads to the public-assets bucket (admin-only write via storage RLS) and stores the path in a hidden input. */
export async function uploadAsset(file: File, folder: string): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error("Max file size is 10 MB");
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from("public-assets").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export function UploadField({ name, kind, defaultValue, folder, label }: { name: string; kind: "image" | "file"; defaultValue?: string | null; folder: string; label: string }) {
  const [path, setPath] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const url = publicAssetUrl(path);
  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={path} />
      <div className="flex flex-wrap items-center gap-3">
        {path && kind === "image" && url && <div className="relative size-20 border border-line bg-mist"><Image src={url} alt="" fill sizes="80px" className="object-contain" /></div>}
        {path && kind === "file" && url && <a href={url} target="_blank" rel="noopener" className="max-w-[240px] truncate text-[13px] text-steel-600 underline">{path.split("/").pop()}</a>}
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-line bg-white px-3 text-[13px] hover:border-steel-600">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <UploadIcon className="size-4" />}{path ? "Replace" : "Upload"}
          <input type="file" accept={ACCEPT[kind]} className="sr-only" disabled={busy} onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            setBusy(true); setErr("");
            try { setPath(await uploadAsset(f, folder)); } catch (x) { setErr(x instanceof Error ? x.message : "Upload failed"); } finally { setBusy(false); }
          }} />
        </label>
        {path && <button type="button" onClick={() => setPath("")} className="inline-flex items-center gap-1 text-[13px] text-ink/60 hover:text-red-700"><X className="size-3.5" />Remove</button>}
      </div>
      {err && <p className="mt-1 text-[13px] text-red-700">{err}</p>}
    </div>
  );
}
