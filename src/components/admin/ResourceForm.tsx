"use client";
import type { Field } from "@/lib/admin/resources";
import type { ActionState } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "./ActionForm";
import { RowsEditor } from "./RowsEditor";
import { UploadField } from "./Upload";
import { ImagesEditor } from "./ImagesEditor";

function FieldInput({ f, value }: { f: Field; value: unknown }) {
  const id = `f-${f.name}`;
  const label = <label htmlFor={id} className="label">{f.label}{f.required && " *"}</label>;
  const help = f.help && <p className="mt-1 text-[12px] text-ink/50">{f.help}</p>;
  switch (f.type) {
    case "textarea": return <div>{label}<textarea id={id} name={f.name} rows={4} required={f.required} defaultValue={(value as string) ?? ""} className="field" />{help}</div>;
    case "list": return <div>{label}<textarea id={id} name={f.name} rows={5} defaultValue={((value as string[]) ?? []).join("\n")} className="field" />{help}</div>;
    case "json": return <div>{label}<textarea id={id} name={f.name} rows={6} required={f.required} defaultValue={value == null ? "" : JSON.stringify(value, null, 2)} className="field font-mono text-[13px]" spellCheck={false} />{help}</div>;
    case "number": return <div>{label}<input id={id} name={f.name} type="number" defaultValue={(value as number) ?? 0} className="field" /></div>;
    case "date": return <div>{label}<input id={id} name={f.name} type="date" defaultValue={(value as string) ?? ""} className="field" /></div>;
    case "boolean": return <label className="flex items-center gap-2 self-end pb-2 text-[14px]"><input type="checkbox" name={f.name} defaultChecked={Boolean(value)} className="size-4 accent-navy-900" />{f.label}</label>;
    case "select": return <div>{label}<select id={id} name={f.name} defaultValue={(value as string) ?? f.options?.[0]} className="field">{f.options?.map((o) => <option key={o} value={o}>{f.optionLabels?.[o] ?? o}</option>)}</select>{help}</div>;
    case "images": {
      const imgs = ((value as { src: string; alt: string }[] | null) ?? []).map((i) => ({ path: i.src, alt: i.alt ?? "" }));
      return <div><span className="label">{f.label}</span><ImagesEditor initial={imgs} folder="services" prefix={f.name} hint={f.help ?? ""} /></div>;
    }
    case "beforeafter": {
      const v = (value as { before?: string; after?: string; alt?: string; caption?: string } | null) ?? {};
      return (
        <fieldset className="grid gap-4 border border-dashed border-line p-4 sm:grid-cols-2">
          <legend className="label px-1">{f.label}</legend>
          <UploadField name={`${f.name}.before`} kind="image" folder="services/before-after" label="Before (untreated part)" defaultValue={v.before} />
          <UploadField name={`${f.name}.after`} kind="image" folder="services/before-after" label="After (coated part)" defaultValue={v.after} />
          <div><label htmlFor={`${id}-alt`} className="label">Describe the part</label><input id={`${id}-alt`} name={`${f.name}.alt`} defaultValue={v.alt ?? ""} placeholder="e.g. Injection mould cavity" className="field" /></div>
          <div><label htmlFor={`${id}-cap`} className="label">Caption (optional)</label><input id={`${id}-cap`} name={`${f.name}.caption`} defaultValue={v.caption ?? ""} className="field" /></div>
          {help && <div className="sm:col-span-2">{help}</div>}
        </fieldset>
      );
    }
    case "image": case "file": return <UploadField name={f.name} kind={f.type} folder="content" label={f.label + (f.required ? " *" : "")} defaultValue={value as string | null} />;
    case "specs": return <div><span className="label">{f.label}</span><RowsEditor prefix={f.name} addLabel="Add row" initial={(value as { label: string; value: string }[]) ?? []} columns={[{ name: "label", label: "Label" }, { name: "value", label: "Value" }]} /></div>;
    default: return <div>{label}<input id={id} name={f.name} required={f.required} defaultValue={(value as string) ?? ""} className="field" />{help}</div>;
  }
}

export function ResourceForm({ fields, value, action, isNew = false }: { fields: Field[]; value: Record<string, unknown>; action: (p: ActionState, fd: FormData) => Promise<ActionState>; isNew?: boolean }) {
  return (
    <ActionForm action={action} className="grid gap-5 border border-line bg-white p-6 sm:grid-cols-2">
      {fields.map((f) => <div key={f.name} className={f.colSpan === 2 || ["textarea", "list", "json", "specs", "images", "beforeafter"].includes(f.type) ? "sm:col-span-2" : ""}><FieldInput f={f} value={value[f.name] ?? (isNew ? f.default : undefined)} /></div>)}
      <div className="sm:col-span-2"><SubmitButton>Save</SubmitButton></div>
    </ActionForm>
  );
}
