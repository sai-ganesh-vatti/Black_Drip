import type { Decal, DecalPlacement, TextAlign, TextProps } from "@/types/customizer";

/**
 * Print specification shared by the 3D preview, the artwork tools and the
 * print-file exporter. Pure data + math — no Three.js imports, so the store
 * and UI can use it without pulling in the renderer.
 *
 * Artwork positions are normalized coordinates inside the print zone:
 *   positionU: 0 = left edge  → 1 = right edge   (as seen on that side)
 *   positionV: 0 = bottom edge → 1 = top edge
 */

/** World scale shared with the 3D garment: 1 scene unit = 40 cm. */
export const CM = 1 / 40;

/** Width of an artwork item at scale = 1. */
export const BASE_ARTWORK_CM = 14;

export const PRINT_DPI = 300;
export const MIN_SCALE = 0.25;

/** Upper bound for the export canvas so browsers never run out of memory. */
export const MAX_PRINT_EXPORT_PX = 3600;

export interface PrintZone {
  w: number;
  h: number;
  label: string;
  short: string;
}

/** Printable area (cm) of every placement on the garment. */
export const PRINT_ZONES: Record<DecalPlacement, PrintZone> = {
  front: { w: 30, h: 40, label: "Front", short: "Front" },
  back: { w: 30, h: 40, label: "Back", short: "Back" },
  "left-sleeve": { w: 8, h: 10, label: "Left sleeve", short: "L sleeve" },
  "right-sleeve": { w: 8, h: 10, label: "Right sleeve", short: "R sleeve" },
};

export const PLACEMENTS: DecalPlacement[] = [
  "front",
  "back",
  "left-sleeve",
  "right-sleeve",
];

export const PLACEMENT_LABELS: Record<DecalPlacement, string> = {
  front: "Front",
  back: "Back",
  "left-sleeve": "Left sleeve",
  "right-sleeve": "Right sleeve",
};

/** Torso face used for camera and colour decisions. */
export function torsoSide(placement: DecalPlacement): "front" | "back" {
  return placement === "back" ? "back" : "front";
}

/** Backwards-compatible print-zone constants for the torso. */
export const PRINT_W_CM = PRINT_ZONES.front.w;
export const PRINT_H_CM = PRINT_ZONES.front.h;

export function zoneSize(placement: DecalPlacement = "front"): { w: number; h: number } {
  const z = PRINT_ZONES[placement] ?? PRINT_ZONES.front;
  return { w: z.w, h: z.h };
}

export function decalWidthCm(scale: number): number {
  return BASE_ARTWORK_CM * scale;
}

export function decalSizeCm(scale: number, aspect: number): { w: number; h: number } {
  const w = decalWidthCm(scale);
  return { w, h: w * Math.max(aspect, 0.01) };
}

/** Size (cm) of the whole artwork area on one placement. */
export function designAreaCm(placement: DecalPlacement = "front"): { w: number; h: number } {
  const e = moveExtentCm(placement);
  return { w: e.xMax - e.xMin, h: e.yMax - e.yMin };
}

/** Largest scale that still fits the artwork on the whole shirt panel. */
export function maxScaleForAspect(aspect: number, placement: DecalPlacement = "front"): number {
  const a = Math.max(aspect, 0.01);
  const area = designAreaCm(placement);
  return Math.min(
    (area.w * 0.98) / BASE_ARTWORK_CM,
    (area.h * 0.98) / (BASE_ARTWORK_CM * a)
  );
}

export function clampDecalScale(
  scale: number,
  aspect: number,
  placement: DecalPlacement = "front"
): number {
  const max = Math.max(MIN_SCALE, maxScaleForAspect(aspect, placement));
  return Math.min(Math.max(scale, MIN_SCALE), max);
}

/**
 * Whole-shirt movement area in centimetres from the print-zone centre.
 * Artwork can be moved over the full front / back body and the sleeves, not
 * only inside the 30 × 40 cm print zone. Print export still frames the zone.
 */
export const SHIRT_MOVE_CM = {
  torso: { xMin: -40, xMax: 40, yMin: -36.5, yMax: 30 },
  sleeve: { xMin: -10.8, xMax: 16.2, yMin: -25, yMax: 25 },
} as const;

export function moveExtentCm(placement: DecalPlacement = "front") {
  return placement === "left-sleeve" || placement === "right-sleeve"
    ? SHIRT_MOVE_CM.sleeve
    : SHIRT_MOVE_CM.torso;
}

/** UV range the artwork centre can reach on the whole shirt (for sliders). */
export function moveBounds(placement: DecalPlacement = "front"): {
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
} {
  const z = zoneSize(placement);
  const e = moveExtentCm(placement);
  return {
    minU: 0.5 + e.xMin / z.w,
    maxU: 0.5 + e.xMax / z.w,
    minV: 0.5 + e.yMin / z.h,
    maxV: 0.5 + e.yMax / z.h,
  };
}

/** Keep the whole artwork inside the shirt panel (not only the print zone). */
export function clampDecalUV(
  u: number,
  v: number,
  scale: number,
  aspect: number,
  placement: DecalPlacement = "front"
): { u: number; v: number } {
  const z = zoneSize(placement);
  const e = moveExtentCm(placement);
  const { w, h } = decalSizeCm(scale, aspect);
  const fit = (pos: number, min: number, max: number, size: number) => {
    const lo = min + size / 2;
    const hi = max - size / 2;
    return lo > hi ? (min + max) / 2 : Math.min(hi, Math.max(lo, pos));
  };
  const x = fit((u - 0.5) * z.w, e.xMin, e.xMax, w);
  const y = fit((v - 0.5) * z.h, e.yMin, e.yMax, h);
  return { u: 0.5 + x / z.w, v: 0.5 + y / z.h };
}

export function decalCenterCm(d: Pick<Decal, "positionU" | "positionV">) {
  return {
    x: (d.positionU - 0.5) * PRINT_W_CM,
    y: (d.positionV - 0.5) * PRINT_H_CM,
  };
}

/** Bounding box (cm) of every artwork on one placement. */
export function designBoundsCm(
  decals: Decal[],
  placement: DecalPlacement
): { w: number; h: number; count: number } | null {
  const items = decals.filter((d) => d.placement === placement);
  if (items.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const d of items) {
    const c = decalCenterCm(d);
    const { w, h } = decalSizeCm(d.scale, d.aspect);
    const r = (d.rotation * Math.PI) / 180;
    const cr = Math.cos(r);
    const sr = Math.sin(r);
    const corners: Array<[number, number]> = [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ];
    for (const [lx, ly] of corners) {
      const x = c.x + lx * cr - ly * sr;
      const y = c.y + lx * sr + ly * cr;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }

  return { w: maxX - minX, h: maxY - minY, count: items.length };
}

export function formatCm(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} cm`;
}

// ─── Placement presets ────────────────────────────────────────────────────────

export interface PositionPreset {
  id: string;
  label: string;
  placement: DecalPlacement;
  u: number;
  v: number;
}

/** Quick print positions from the design brief. */
export const POSITION_PRESETS: PositionPreset[] = [
  { id: "front-center", label: "Front centre", placement: "front", u: 0.5, v: 0.55 },
  { id: "front-left-chest", label: "Front left chest", placement: "front", u: 0.29, v: 0.7 },
  { id: "front-right-chest", label: "Front right chest", placement: "front", u: 0.71, v: 0.7 },
  { id: "back-center", label: "Back centre", placement: "back", u: 0.5, v: 0.55 },
  { id: "upper-back", label: "Upper back", placement: "back", u: 0.5, v: 0.8 },
  { id: "lower-back", label: "Lower back", placement: "back", u: 0.5, v: 0.22 },
  { id: "left-sleeve", label: "Left sleeve", placement: "left-sleeve", u: 0.5, v: 0.5 },
  { id: "right-sleeve", label: "Right sleeve", placement: "right-sleeve", u: 0.5, v: 0.5 },
];

// ─── Text defaults ────────────────────────────────────────────────────────────

export const TEXT_SCALE_PER_PT = 0.02;
export const TEXT_MIN_SIZE = 10;
/** Large enough to scale text up to the whole shirt panel. */
export const TEXT_MAX_SIZE = 300;

export function fontSizeFromScale(scale: number): number {
  return Math.round(
    Math.min(TEXT_MAX_SIZE, Math.max(TEXT_MIN_SIZE, scale / TEXT_SCALE_PER_PT))
  );
}

export function scaleFromFontSize(fontSize: number): number {
  return Math.min(TEXT_MAX_SIZE, Math.max(TEXT_MIN_SIZE, fontSize)) * TEXT_SCALE_PER_PT;
}

export function defaultTextProps(overrides: Partial<TextProps> = {}): TextProps {
  return {
    text: "BLACK DRIP",
    fontId: "anton",
    fontSize: 48,
    color: "#F5F1E8",
    bold: false,
    italic: false,
    underline: false,
    letterSpacing: 0,
    align: "center" as TextAlign,
    outline: false,
    outlineColor: "#0D0D0D",
    outlineWidth: 3,
    shadow: false,
    shadowColor: "#000000",
    shadowBlur: 8,
    curve: 0,
    ...overrides,
  };
}

// ─── Resolution helpers ───────────────────────────────────────────────────────

export interface ResolutionInfo {
  /** Effective DPI of the raster at its printed size. */
  dpi: number;
  /** Pixels needed for 300 DPI at the printed size. */
  requiredPx: number;
  low: boolean;
  vector: boolean;
}

/** Effective print resolution of an artwork item at its current size. */
export function decalResolution(decal: Decal): ResolutionInfo {
  const { w } = decalSizeCm(decal.scale, decal.aspect);
  const inches = Math.max(w / 2.54, 0.1);
  const requiredPx = Math.ceil(inches * PRINT_DPI);
  if (decal.vector || !decal.pixelWidth) {
    return { dpi: PRINT_DPI, requiredPx, low: false, vector: true };
  }
  const dpi = Math.round(decal.pixelWidth / inches);
  return { dpi, requiredPx, low: dpi < 180, vector: false };
}
