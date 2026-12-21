import { Fragment } from "react";
import { company } from "@/content/company";

/** Renders WhatsApp's *bold* markers the way WhatsApp shows them. Text stays plain React text (no HTML injection). */
function formatLine(line: string, key: number) {
  const parts = line.split(/(\*[^*\n]+\*)/g);
  return (
    <Fragment key={key}>
      {parts.map((p, i) => (p.length > 2 && p.startsWith("*") && p.endsWith("*") ? <strong key={i}>{p.slice(1, -1)}</strong> : p))}
    </Fragment>
  );
}

/** A WhatsApp-style chat showing the customer's enquiry exactly as it will be sent. */
export function WhatsAppPreview({ text }: { text: string }) {
  const lines = text.split("\n");
  const time = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  return (
    <figure className="overflow-hidden rounded-[10px] border border-line shadow-sm" aria-label="Preview of your WhatsApp message">
      <div className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-white/90 text-[13px] font-bold text-[#075e54]">AM</span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-tight">{company.name}</p>
          <p className="text-[12px] text-white/75">{company.phone}</p>
        </div>
      </div>
      <div className="bg-[#efeae2] px-3 py-4 sm:px-5">
        <div className="ml-auto max-w-[92%] rounded-[8px] rounded-tr-none bg-[#d9fdd3] px-3 pb-1.5 pt-2 text-[14px] leading-[1.45] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] sm:max-w-[85%]">
          <p className="whitespace-pre-wrap break-words">
            {lines.map((l, i) => (
              <Fragment key={i}>
                {formatLine(l, i)}
                {i < lines.length - 1 && "\n"}
              </Fragment>
            ))}
          </p>
          <p className="mt-0.5 text-right text-[11px] text-[#667781]">
            {time} <span aria-hidden className="text-[#53bdeb]">✓✓</span>
          </p>
        </div>
      </div>
      <figcaption className="bg-white px-4 py-2 text-[13px] font-medium text-ink/80">This is how your message will look in WhatsApp.</figcaption>
    </figure>
  );
}
