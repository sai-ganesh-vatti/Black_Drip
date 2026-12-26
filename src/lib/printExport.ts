import type { Decal, DecalPlacement } from "@/types/customizer";
import {
  MAX_PRINT_EXPORT_PX,
  PLACEMENTS,
  PLACEMENT_LABELS,
  PRINT_DPI,
  decalCenterCm,
  decalResolution,
  decalSizeCm,
  zoneSize,
} from "./printSpec";
import { rasterizeSvg, renderTextArtwork } from "./artwork";
import { applyFiltersToDataUrl, isFilterActive } from "./decalFilters";
import { FABRIC_PRESETS } from "./fabrics";
import { useCustomizerStore } from "@/store/customizerStore";

/**
 * Print-file exporter.
 *
 * Renders every printable area (front, back, left sleeve, right sleeve) that
 * carries visible artwork into:
 *   - a transparent PNG matched to the print zone (300 DPI where the browser
 *     canvas allows it),
 *   - an SVG in real centimetres (same placement, vector wrappers, embedded
 *     high-resolution artwork),
 *   - a JSON placement specification for the print vendor.
 */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("An artwork image could not be loaded."));
    img.src = src;
  });
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stampNow(): string {
  return new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Pixels per centimetre for a placement (300 DPI, capped for memory). */
export function pxPerCmFor(placement: DecalPlacement): number {
  const z = zoneSize(placement);
  return Math.min(PRINT_DPI / 2.54, MAX_PRINT_EXPORT_PX / Math.max(z.w, z.h));
}

export function placementPixelSize(placement: DecalPlacement): { w: number; h: number } {
  const z = zoneSize(placement);
  const k = pxPerCmFor(placement);
  return { w: Math.round(z.w * k), h: Math.round(z.h * k) };
}

export function visibleArtwork(decals: Decal[]): Decal[] {
  return decals.filter((d) => d.visible);
}

export function hasPrintableArtwork(decals: Decal[]): boolean {
  return visibleArtwork(decals).length > 0;
}

interface SourceImage {
  el: HTMLImageElement;
  dataUrl: string;
}

/** Re-render vectors at export resolution so text and graphics stay crisp. */
async function sourceForExport(d: Decal, neededPx: number): Promise<SourceImage> {
  const hi = Math.min(3200, Math.max(1400, Math.ceil(neededPx)));
  let raster: { imageDataUrl: string } | null = null;
  if (d.kind === "text" && d.text) {
    raster = await renderTextArtwork(d.text, { maxDim: hi });
  } else if (d.kind === "graphic" && d.svgMarkup) {
    raster = await rasterizeSvg(d.svgMarkup, { color: d.color ?? "#FFFFFF", maxDim: hi });
  } else if (d.svgMarkup && !d.color) {
    raster = await rasterizeSvg(d.svgMarkup, { maxDim: hi });
  }
  if (raster) {
    let dataUrl = raster.imageDataUrl;
    if (isFilterActive(d.filters)) {
      dataUrl = (await applyFiltersToDataUrl(dataUrl, d.filters)).imageDataUrl;
    }
    return { el: await loadImage(dataUrl), dataUrl };
  }
  return { el: await loadImage(d.imageDataUrl), dataUrl: d.imageDataUrl };
}

async function renderPlacementCanvas(
  placement: DecalPlacement,
  items: Decal[],
  pxPerCm: number
): Promise<HTMLCanvasElement> {
  const z = zoneSize(placement);
  const W = Math.round(z.w * pxPerCm);
  const H = Math.round(z.h * pxPerCm);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");

  for (const d of items) {
    const { w, h } = decalSizeCm(d.scale, d.aspect);
    const bw = w * pxPerCm;
    const bh = h * pxPerCm;
    const src = await sourceForExport(d, Math.max(bw, bh));
    ctx.save();
    ctx.translate(d.positionU * W, (1 - d.positionV) * H);
    ctx.rotate((-d.rotation * Math.PI) / 180);
    ctx.scale(d.flipH ? -1 : 1, d.flipV ? -1 : 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src.el, -bw / 2, -bh / 2, bw, bh);
    ctx.restore();
  }
  return canvas;
}

async function buildPlacementSvg(
  placement: DecalPlacement,
  items: Decal[],
  pxPerCm: number
): Promise<string> {
  const z = zoneSize(placement);
  const parts: string[] = [];
  for (const d of items) {
    const { w, h } = decalSizeCm(d.scale, d.aspect);
    const src = await sourceForExport(d, Math.max(w, h) * pxPerCm);
    const c = decalCenterCm(d);
    const cx = z.w / 2 + c.x;
    const cy = z.h / 2 - c.y;
    const fh = d.flipH ? -1 : 1;
    const fv = d.flipV ? -1 : 1;
    parts.push(
      `<g transform="translate(${round2(cx)} ${round2(cy)}) rotate(${round2(-d.rotation)}) scale(${fh} ${fv})"><image href="${src.dataUrl}" x="${round2(-w / 2)}" y="${round2(-h / 2)}" width="${round2(w)}" height="${round2(h)}" preserveAspectRatio="none"/></g>`
    );
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${z.w}cm" height="${z.h}cm" viewBox="0 0 ${z.w} ${z.h}">`,
    `<title>Black Drip — ${PLACEMENT_LABELS[placement]} print</title>`,
    ...parts,
    "</svg>",
    "",
  ].join("\n");
}

// ─── Placement specification ──────────────────────────────────────────────────

export interface PrintItemSpec {
  name: string;
  kind: Decal["kind"];
  widthCm: number;
  heightCm: number;
  centerXCm: number;
  centerYCm: number;
  rotationDeg: number;
  flipH: boolean;
  flipV: boolean;
  resolution: { dpi: number | "vector"; low: boolean };
}

export interface PlacementSpec {
  placement: DecalPlacement;
  label: string;
  printWidthCm: number;
  printHeightCm: number;
  dpi: number;
  pxWidth: number;
  pxHeight: number;
  pngFile: string;
  svgFile: string;
  items: PrintItemSpec[];
  lowResolution: string[];
}

export interface PrintSpecFile {
  brand: "Black Drip";
  generatedAt: string;
  garment: string;
  fabric: string;
  garmentColor: string;
  units: "cm";
  note: string;
  placements: PlacementSpec[];
}

const GARMENT_NAMES: Record<string, string> = {
  tshirt: "Oversized Tee",
  hoodie: "Hoodie",
  bomber: "Bomber",
};

export function buildPrintSpec(decals: Decal[], stamp = stampNow()): PrintSpecFile {
  const placements: PlacementSpec[] = [];
  for (const placement of PLACEMENTS) {
    const items = visibleArtwork(decals).filter((d) => d.placement === placement);
    if (items.length === 0) continue;
    const z = zoneSize(placement);
    const { w: pxWidth, h: pxHeight } = placementPixelSize(placement);
    const itemSpecs: PrintItemSpec[] = items.map((d) => {
      const { w, h } = decalSizeCm(d.scale, d.aspect);
      const c = decalCenterCm(d);
      const res = decalResolution(d);
      return {
        name: d.name,
        kind: d.kind,
        widthCm: round2(w),
        heightCm: round2(h),
        centerXCm: round2(z.w / 2 + c.x),
        centerYCm: round2(z.h / 2 - c.y),
        rotationDeg: round2(d.rotation),
        flipH: d.flipH,
        flipV: d.flipV,
        resolution: { dpi: res.vector ? "vector" : res.dpi, low: res.low },
      };
    });
    placements.push({
      placement,
      label: PLACEMENT_LABELS[placement],
      printWidthCm: z.w,
      printHeightCm: z.h,
      dpi: PRINT_DPI,
      pxWidth,
      pxHeight,
      pngFile: `black-drip-${placement}-print-${stamp}.png`,
      svgFile: `black-drip-${placement}-print-${stamp}.svg`,
      items: itemSpecs,
      lowResolution: items.filter((d) => decalResolution(d).low).map((d) => d.name),
    });
  }
  return {
    brand: "Black Drip",
    generatedAt: new Date().toISOString(),
    garment: GARMENT_NAMES["tshirt"],
    fabric: FABRIC_PRESETS["heavyweight-cotton"]?.label ?? "Heavyweight Cotton",
    garmentColor: "",
    units: "cm",
    note: "Each PNG is transparent and scaled to its print placement. Origin (0,0) of the printed area is its top-left corner. Place artwork above the garment surface; do not mirror.",
    placements,
  };
}

// ─── Downloads ────────────────────────────────────────────────────────────────

export interface PrintFileResult {
  placement: DecalPlacement;
  filename: string;
  svgFilename: string;
  width: number;
  height: number;
  lowResolution: string[];
}

export interface GeneratePrintOptions {
  placements?: DecalPlacement[];
  includeSvg?: boolean;
  includeSpec?: boolean;
}

export async function generatePrintFiles(
  decals: Decal[],
  opts: GeneratePrintOptions = {}
): Promise<PrintFileResult[]> {
  const stamp = stampNow();
  const includeSvg = opts.includeSvg !== false;
  const includeSpec = opts.includeSpec !== false;
  const results: PrintFileResult[] = [];
  const wanted = opts.placements ?? PLACEMENTS;
  const visible = visibleArtwork(decals);

  for (const placement of PLACEMENTS) {
    if (!wanted.includes(placement)) continue;
    const items = visible.filter((d) => d.placement === placement);
    if (items.length === 0) continue;

    const pxPerCm = pxPerCmFor(placement);
    const canvas = await renderPlacementCanvas(placement, items, pxPerCm);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not encode the print file.");

    const filename = `black-drip-${placement}-print-${stamp}.png`;
    triggerDownload(blob, filename);
    await wait(250);

    let svgFilename = "";
    if (includeSvg) {
      const svg = await buildPlacementSvg(placement, items, pxPerCm);
      svgFilename = `black-drip-${placement}-print-${stamp}.svg`;
      triggerDownload(new Blob([svg], { type: "image/svg+xml" }), svgFilename);
      await wait(250);
    }

    results.push({
      placement,
      filename,
      svgFilename,
      width: canvas.width,
      height: canvas.height,
      lowResolution: items.filter((d) => decalResolution(d).low).map((d) => d.name),
    });
  }

  if (includeSpec && results.length > 0) {
    const spec = buildPrintSpec(decals, stamp);
    const st = useStoreColor();
    spec.garmentColor = st.color;
    spec.fabric =
      FABRIC_PRESETS[st.fabric]?.label ?? spec.fabric;
    spec.garment = GARMENT_NAMES[st.garment] ?? spec.garment;
    triggerDownload(
      new Blob([JSON.stringify(spec, null, 2)], { type: "application/json" }),
      `black-drip-print-spec-${stamp}.json`
    );
    await wait(200);
  }

  return results;
}

/** Single-file download used by the per-placement buttons in the Export tab. */
export async function downloadPlacementFile(
  decals: Decal[],
  placement: DecalPlacement,
  format: "png" | "svg"
): Promise<string | null> {
  const stamp = stampNow();
  const items = visibleArtwork(decals).filter((d) => d.placement === placement);
  if (items.length === 0) return null;
  const pxPerCm = pxPerCmFor(placement);
  if (format === "png") {
    const canvas = await renderPlacementCanvas(placement, items, pxPerCm);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not encode the print file.");
    const filename = `black-drip-${placement}-print-${stamp}.png`;
    triggerDownload(blob, filename);
    return filename;
  }
  const svg = await buildPlacementSvg(placement, items, pxPerCm);
  const filename = `black-drip-${placement}-print-${stamp}.svg`;
  triggerDownload(new Blob([svg], { type: "image/svg+xml" }), filename);
  return filename;
}

export function downloadPrintSpec(decals: Decal[]): string | null {
  if (!hasPrintableArtwork(decals)) return null;
  const stamp = stampNow();
  const spec = buildPrintSpec(decals, stamp);
  const st = useStoreColor();
  spec.garmentColor = st.color;
  spec.fabric = FABRIC_PRESETS[st.fabric]?.label ?? spec.fabric;
  spec.garment = GARMENT_NAMES[st.garment] ?? spec.garment;
  const filename = `black-drip-print-spec-${stamp}.json`;
  triggerDownload(new Blob([JSON.stringify(spec, null, 2)], { type: "application/json" }), filename);
  return filename;
}

/** Current garment state from the store (read lazily at export time). */
function useStoreColor(): { color: string; fabric: string; garment: string } {
  const s = useCustomizerStore.getState();
  return { color: s.color, fabric: s.activeFabric, garment: s.activeGarment };
}
