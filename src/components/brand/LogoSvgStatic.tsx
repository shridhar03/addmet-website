import { LOGO_COLORS as C, LOGO_VIEWBOX as V, bluePanel, letters as L, pillInterior, pillOutline, underline } from "./logoGeometry";

/** Plain (non-animated, no hooks) logo for generated images such as the favicon and social card. */
export function LogoSvgStatic({ width }: { width: number }) {
  return (
    <svg width={width} height={Math.round((width * V.h) / V.w)} viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`}>
      <path d={pillInterior} fill={C.white} />
      <path d={pillOutline} fill="none" stroke={C.red} strokeWidth={9} />
      <path d={L.A} fill={C.red} fillRule="evenodd" />
      <path d={L.D1} fill={C.red} fillRule="evenodd" />
      <path d={L.D2} fill={C.red} fillRule="evenodd" />
      <path d={bluePanel} fill={C.blue} />
      <path d={L.M} fill={C.white} />
      <path d={L.E} fill={C.white} />
      <path d={L.T} fill={C.white} />
      <path d={underline} fill={C.white} />
    </svg>
  );
}
