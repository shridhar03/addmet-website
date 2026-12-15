/** Minimal accessible bar chart (server-rendered SVG). */
export function BarChart({ data, label, color = "#1769b5" }: { data: { day: string; value: number }[]; label: string; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 600, H = 160, gap = 2, bw = W / data.length - gap;
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 20}`} className="h-auto w-full" role="img" aria-label={`${label}: ${total} in the last ${data.length} days`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="#dbe3ee" />
        {data.map((d, i) => {
          const h = (d.value / max) * (H - 10);
          return (
            <g key={d.day}>
              <rect x={i * (bw + gap)} y={H - h} width={bw} height={Math.max(h, d.value ? 2 : 0)} fill={color} rx="1"><title>{`${d.day}: ${d.value}`}</title></rect>
            </g>
          );
        })}
        <text x="0" y={H + 16} fontSize="11" fill="#17243a99">{data[0]?.day}</text>
        <text x={W} y={H + 16} fontSize="11" fill="#17243a99" textAnchor="end">{data.at(-1)?.day}</text>
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}
