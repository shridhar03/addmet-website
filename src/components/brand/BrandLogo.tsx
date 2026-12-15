"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";
import { LOGO_COLORS as C, LOGO_VIEWBOX as V, bluePanel, letters, pillInterior, pillOutline, underline } from "./logoGeometry";

const EASE = [0.65, 0, 0.35, 1] as const;

/** Wave-topped liquid body; translated upward it "fills" whatever it is clipped to. */
function Liquid({ x0, x1, top, bottom, color, delay, play }: {
  x0: number; x1: number; top: number; bottom: number; color: string; delay: number; play: boolean;
}) {
  const w = 60;
  let d = `M${x0 - 2 * w},${top} `;
  for (let x = x0 - 2 * w; x < x1 + w; x += w) d += `q${w / 2},-14 ${w},0 `;
  d += `V${bottom + 40} H${x0 - 2 * w} Z`;
  const rise = bottom - top + 30;
  return (
    <motion.path
      d={d}
      fill={color}
      initial={play ? { y: rise, x: -w } : false}
      animate={{ y: -18, x: 0 }}
      transition={{ duration: 1.1, delay, ease: EASE }}
    />
  );
}

/**
 * The ADD MET logo as vector artwork with an optional "filling" intro:
 * the red outline draws itself, red liquid fills ADD, the blue panel sweeps in,
 * white liquid fills MET and the underline hook slides across.
 */
export function BrandLogo({ animate = false, delay = 0, className = "", title = "ADD MET" }: {
  animate?: boolean; delay?: number; className?: string; title?: string;
}) {
  const reduce = useReducedMotion();
  const play = animate && !reduce;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const t = (s: number) => delay + s;

  return (
    <svg viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`} className={className} role="img" aria-label={title}>
      <defs>
        <clipPath id={`add-${uid}`}>
          <path d={letters.A} clipRule="evenodd" /><path d={letters.D1} clipRule="evenodd" /><path d={letters.D2} clipRule="evenodd" />
        </clipPath>
        <clipPath id={`met-${uid}`}>
          <path d={letters.M} /><path d={letters.E} /><path d={letters.T} />
        </clipPath>
        <clipPath id={`panel-${uid}`}>
          <motion.rect x={808} y={100} height={380} initial={play ? { width: 0 } : false} animate={{ width: 700 }} transition={{ duration: 0.9, delay: t(0.55), ease: EASE }} />
        </clipPath>
        <clipPath id={`line-${uid}`}>
          <motion.rect x={880} y={330} height={80} initial={play ? { width: 0 } : false} animate={{ width: 560 }} transition={{ duration: 0.8, delay: t(1.7), ease: EASE }} />
        </clipPath>
      </defs>

      {/* ADD: white pill with red outline */}
      <motion.path d={pillInterior} fill={C.white} initial={play ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: t(0.35) }} />
      <motion.path
        d={pillOutline} fill="none" stroke={C.red} strokeWidth={9}
        initial={play ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: t(0), ease: EASE }}
      />
      {play && (
        <g fill="none" stroke={C.red} strokeWidth={3}>
          {[letters.A, letters.D1, letters.D2].map((d, i) => (
            <motion.path key={i} d={d} initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: 0 }} transition={{ pathLength: { duration: 0.8, delay: t(0.15 + i * 0.08) }, opacity: { duration: 0.3, delay: t(1.4) } }} />
          ))}
        </g>
      )}
      <g clipPath={`url(#add-${uid})`}>
        <Liquid x0={200} x1={720} top={205} bottom={370} color={C.red} delay={t(0.6)} play={play} />
      </g>

      {/* MET: blue panel sweeps in, white liquid fills the letters, underline hook slides across */}
      <g clipPath={`url(#panel-${uid})`}>
        <path d={bluePanel} fill={C.blue} />
      </g>
      <g clipPath={`url(#met-${uid})`}>
        <Liquid x0={890} x1={1410} top={205} bottom={370} color={C.white} delay={t(1.15)} play={play} />
      </g>
      <g clipPath={`url(#line-${uid})`}>
        <path d={underline} fill={C.white} />
      </g>
    </svg>
  );
}
