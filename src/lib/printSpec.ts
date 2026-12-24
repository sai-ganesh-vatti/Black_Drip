import type { Decal, DecalSide } from "@/types/customizer";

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

/** Print zone on each face of the garment, in centimetres. */
export const PRINT_W_CM = 30;
export const PRINT_H_CM = 40;

/** Width of an artwork item at scale = 1. */
export const BASE_ARTWORK_CM = 14;

export const PRINT_DPI = 300;
export const MIN_SCALE = 0.25;

/** Upper bound for the export canvas so browsers never run out of memory. */
export const MAX_PRINT_EXPORT_PX = 3600;

export function decalWidthCm(scale: number): number {
  return BASE_ARTWORK_CM * scale;
}

export function decalSizeCm(scale: number, aspect: number): { w: number; h: number } {
  const w = decalWidthCm(scale);
  return { w, h: w * Math.max(aspect, 0.01) };
}

/** Largest scale that still keeps the artwork inside the print zone. */
export function maxScaleForAspect(aspect: number): number {
  const a = Math.max(aspect, 0.01);
  return Math.min(
    (PRINT_W_CM * 0.96) / BASE_ARTWORK_CM,
    (PRINT_H_CM * 0.96) / (BASE_ARTWORK_CM * a)
  );
}

export function clampDecalScale(scale: number, aspect: number): number {
  const max = Math.max(MIN_SCALE, maxScaleForAspect(aspect));
  return Math.min(Math.max(scale, MIN_SCALE), max);
}

/** Keep the whole artwork inside the print zone. */
export function clampDecalUV(
  u: number,
  v: number,
  scale: number,
  aspect: number
): { u: number; v: number } {
  const { w, h } = decalSizeCm(scale, aspect);
  const marginU = Math.max(0, (PRINT_W_CM - w) / 2) / PRINT_W_CM;
  const marginV = Math.max(0, (PRINT_H_CM - h) / 2) / PRINT_H_CM;
  return {
    u: Math.min(1 - marginU, Math.max(marginU, u)),
    v: Math.min(1 - marginV, Math.max(marginV, v)),
  };
}

export function decalCenterCm(d: Pick<Decal, "positionU" | "positionV">) {
  return {
    x: (d.positionU - 0.5) * PRINT_W_CM,
    y: (d.positionV - 0.5) * PRINT_H_CM,
  };
}

/** Bounding box (cm) of every artwork on one side of the garment. */
export function designBoundsCm(
  decals: Decal[],
  side: DecalSide
): { w: number; h: number; count: number } | null {
  const items = decals.filter((d) => d.side === side);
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
