/**
 * ADD MET logo geometry, traced from the client's supplied artwork
 * (red outlined "ADD" pill + solid blue "MET" panel with an underline hook).
 * One source of truth for the animated SVG logo and the extruded 3D logo.
 * Coordinates are in the artwork's own pixel space.
 */
export const LOGO_VIEWBOX = { x: 112, y: 108, w: 1384, h: 362 };
export const LOGO_COLORS = { red: "#ee1c1c", blue: "#2d22e2", white: "#ffffff" };

/** Left pill: outline (stroke) and its white interior. */
export const pillOutline = "M800,122 H238 C170,122 126,180 126,250 V326 C126,396 170,455 238,455 H800";
export const pillInterior = `${pillOutline} Z`;
/** Same outline as a closed band, for extrusion in 3D. */
export const pillBand =
  "M800,117 H238 C167,117 121,178 121,250 V326 C121,398 167,460 238,460 H800 V451 H238 C173,451 131,394 131,326 V250 C131,182 173,127 238,127 H800 Z";

export const bluePanel = "M808,117 H1372 C1440,117 1487,180 1487,250 V326 C1487,397 1440,460 1372,460 H808 Z";

const D = (dx: number) =>
  `M${398 + dx},211 H${468 + dx} C${510 + dx},211 ${540 + dx},240 ${540 + dx},287 C${540 + dx},335 ${510 + dx},363 ${468 + dx},363 H${398 + dx} Z ` +
  `M${445 + dx},245 H${458 + dx} C${482 + dx},245 ${491 + dx},256 ${491 + dx},287 C${491 + dx},318 ${482 + dx},329 ${458 + dx},329 H${445 + dx} Z`;

/** Letter outlines (even-odd fill: inner contours are holes). */
export const letters = {
  A: "M216,363 L273,211 H324 L382,363 H332 L324,338 H271 L264,363 Z M281,305 L298,250 L315,305 Z",
  D1: D(0),
  D2: D(166),
  M: "M904,211 H966 L990,303 L1014,211 H1076 V363 H1037 V247 L1007,363 H972 L942,247 V363 H904 Z",
  E: "M1106,211 H1233 V243 H1153 V268 H1227 V298 H1153 V328 H1235 V363 H1106 Z",
  T: "M1250,211 H1393 V248 H1345 V363 H1298 V248 H1250 Z",
};

export const underline = "M889,390 H1370 C1398,390 1422,368 1422,340 H1428 C1428,372 1402,400 1370,400 H889 Z";
