"use client";
import { useState } from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";

/** Repeating rows of inputs; each column posts as `${prefix}.${col.name}` (FormData.getAll keeps order). */
export function RowsEditor({ prefix, columns, initial, addLabel }: {
  prefix: string; columns: { name: string; label: string; type?: "text" | "select"; options?: string[]; width?: string; hidden?: boolean }[];
  initial: Record<string, string>[]; addLabel: string;
}) {
  const [rows, setRows] = useState<{ k: number; v: Record<string, string> }[]>(() => initial.map((r, i) => ({ k: i, v: r })));
  const move = (i: number, d: number) => setRows((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <div className="grid gap-2">
      {rows.map((row, i) => (
        <div key={row.k} className="flex flex-wrap items-end gap-2 border border-line bg-mist/60 p-2">
          <div className="flex flex-col">
            <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="text-ink/40 hover:text-ink"><GripVertical className="size-4" /></button>
          </div>
          {columns.map((c) => c.hidden ? <input key={c.name} type="hidden" name={`${prefix}.${c.name}`} defaultValue={row.v[c.name] ?? ""} /> : (
            <label key={c.name} className={`grid gap-1 text-[12px] text-ink/60 ${c.width ?? "flex-1 min-w-[140px]"}`}>
              {c.label}
              {c.type === "select" ? (
                <select name={`${prefix}.${c.name}`} defaultValue={row.v[c.name] ?? c.options?.[0]} className="field py-2">{c.options?.map((o) => <option key={o}>{o}</option>)}</select>
              ) : (
                <input name={`${prefix}.${c.name}`} defaultValue={row.v[c.name] ?? ""} className="field py-2" />
              )}
            </label>
          ))}
          <button type="button" aria-label="Remove row" onClick={() => setRows((r) => r.filter((x) => x.k !== row.k))} className="grid size-10 place-items-center text-ink/50 hover:text-red-700"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setRows((r) => [...r, { k: Date.now(), v: {} }])} className="inline-flex w-fit items-center gap-1.5 text-[13px] font-semibold text-steel-600"><Plus className="size-4" />{addLabel}</button>
    </div>
  );
}
