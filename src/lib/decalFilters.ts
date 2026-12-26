import { MAX_ARTWORK_DIM, rasterizeSvg, renderTextArtwork } from "./artwork";
import type { Decal, DecalFilters } from "@/types/customizer";

/**
 * Colour filters and tone controls for artwork layers. Filters always restart
 * from the layer's original source (SVG markup, text or the untouched upload),
 * so the print quality never drops when a filter is changed again.
 */

export const DEFAULT_FILTERS: DecalFilters = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  preset: "none",
};

export const FILTER_PRESETS: { id: DecalFilters["preset"]; label: string }[] = [
  { id: "none", label: "None" },
  { id: "grayscale", label: "Mono" },
  { id: "sepia", label: "Sepia" },
  { id: "invert", label: "Invert" },
];

export function filtersOf(d: { filters?: DecalFilters }): DecalFilters {
  return { ...DEFAULT_FILTERS, ...(d.filters ?? {}) };
}

export function isFilterActive(f?: DecalFilters): boolean {
  if (!f) return false;
  return (
    f.brightness !== 100 ||
    f.contrast !== 100 ||
    f.saturation !== 100 ||
    f.preset !== "none"
  );
}

function cssFilter(f: DecalFilters): string {
  const parts: string[] = [];
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness / 100})`);
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast / 100})`);
  if (f.saturation !== 100) parts.push(`saturate(${f.saturation / 100})`);
  if (f.preset === "grayscale") parts.push("grayscale(1)");
  if (f.preset === "sepia") parts.push("sepia(1)");
  if (f.preset === "invert") parts.push("invert(1)");
  return parts.join(" ");
}

export interface FilteredRaster {
  imageDataUrl: string;
  width: number;
  height: number;
  aspect: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That artwork could not be read."));
    img.src = src;
  });
}

/** Draw a source image on a canvas with the filter settings applied. */
export async function applyFiltersToDataUrl(
  dataUrl: string,
  filters?: DecalFilters
): Promise<FilteredRaster> {
  const src = await loadImage(dataUrl);
  const w = src.naturalWidth || src.width || 1;
  const h = src.naturalHeight || src.height || 1;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not apply the filter.");
  const f = filters ?? DEFAULT_FILTERS;
  if (isFilterActive(f)) ctx.filter = cssFilter(f);
  ctx.drawImage(src, 0, 0, w, h);
  return {
    imageDataUrl: canvas.toDataURL("image/png"),
    width: w,
    height: h,
    aspect: h / w,
  };
}

/** Re-render a layer from its original source, then bake in its filters. */
export async function renderFilteredSource(
  decal: Decal,
  maxDim = MAX_ARTWORK_DIM
): Promise<FilteredRaster> {
  let base: { imageDataUrl: string };
  if (decal.kind === "text" && decal.text) {
    base = await renderTextArtwork(decal.text, { maxDim });
  } else if (decal.kind === "graphic" && decal.svgMarkup) {
    base = await rasterizeSvg(decal.svgMarkup, {
      color: decal.color ?? "#FFFFFF",
      maxDim,
    });
  } else {
    base = { imageDataUrl: decal.baseImageDataUrl ?? decal.imageDataUrl };
  }
  return applyFiltersToDataUrl(base.imageDataUrl, decal.filters);
}
