import { useId, type CSSProperties } from "react";
import { LOGO_COLORS as C, LOGO_VIEWBOX as V, bluePanel, letters, pillInterior, pillOutline, underline } from "./logoGeometry";

const at = (s: number) => ({ "--d": `${s.toFixed(2)}s` }) as CSSProperties;

/** Wave-topped liquid body; translated upward it "fills" whatever it is clipped to. */
function Liquid({ x0, x1, color, delay }: { x0: number; x1: number; color: string; delay: number }) {
  const top = 205, w = 60;
  let d = `M${x0 - 2 * w},${top} `;
  for (let x = x0 - 2 * w; x < x1 + w; x += w) d += `q${w / 2},-14 ${w},0 `;
  return <path className="logo-fill" style={at(delay)} d={`${d}V410 H${x0 - 2 * w} Z`} fill={color} />;
}

/**
 * The ADD MET logo as vector artwork with an optional "filling" intro in CSS:
 * the red outline draws itself, red liquid fills ADD, the blue panel sweeps in,
 * white liquid fills MET and the underline hook slides across.
 */
export function BrandLogo({ animate = false, delay = 0, className = "", title = "ADD MET" }: {
  animate?: boolean; delay?: number; className?: string; title?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const box = { viewBox: `${V.x} ${V.y} ${V.w} ${V.h}`, className, role: "img", "aria-label": title };
  const add = [letters.A, letters.D1, letters.D2].map((d) => <path key={d} d={d} fill={C.red} fillRule="evenodd" clipRule="evenodd" />);
  const met = [letters.M, letters.E, letters.T].map((d) => <path key={d} d={d} fill={C.white} />);
  if (!animate) {
    return (
      <svg {...box}>
        <path d={pillInterior} fill={C.white} />
        <path d={pillOutline} fill="none" stroke={C.red} strokeWidth={9} />
        {add}
        <path d={bluePanel} fill={C.blue} />
        {met}
        <path d={underline} fill={C.white} />
      </svg>
    );
  }
  return (
    <svg {...box}>
      <defs>
        <clipPath id={`add-${uid}`}>{add}</clipPath>
        <clipPath id={`met-${uid}`}>{met}</clipPath>
        <clipPath id={`panel-${uid}`}><rect className="logo-sweep" style={at(delay + 0.55)} x={808} y={100} width={700} height={380} /></clipPath>
        <clipPath id={`line-${uid}`}><rect className="logo-sweep" style={at(delay + 1.7)} x={880} y={330} width={560} height={80} /></clipPath>
      </defs>
      <path className="logo-fade" style={at(delay + 0.35)} d={pillInterior} fill={C.white} />
      <path className="logo-draw" style={at(delay)} d={pillOutline} pathLength={1} fill="none" stroke={C.red} strokeWidth={9} />
      <g clipPath={`url(#add-${uid})`}><Liquid x0={200} x1={720} color={C.red} delay={delay + 0.6} /></g>
      <g clipPath={`url(#panel-${uid})`}><path d={bluePanel} fill={C.blue} /></g>
      <g clipPath={`url(#met-${uid})`}><Liquid x0={890} x1={1410} color={C.white} delay={delay + 1.15} /></g>
      <g clipPath={`url(#line-${uid})`}><path d={underline} fill={C.white} /></g>
    </svg>
  );
}
