import type { Decal, DecalSide } from "@/types/customizer";
import {
  MAX_PRINT_EXPORT_PX,
  PRINT_DPI,
  PRINT_H_CM,
  PRINT_W_CM,
  decalSizeCm,
} from "./printSpec";

/**
 * Print-file exporter.
 *
 * Renders each garment face that carries artwork into a transparent PNG that
 * matches the print zone 1:1 (300 DPI where the browser canvas allows it), so
 * a print vendor can drop the file straight onto the film.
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

export interface PrintFileResult {
  side: DecalSide;
  filename: string;
  width: number;
  height: number;
}

export function hasPrintableArtwork(decals: Decal[]): boolean {
  return decals.some((d) => d.side === "front" || d.side === "back");
}

export async function generatePrintFiles(decals: Decal[]): Promise<PrintFileResult[]> {
  const stamp = new Date()
    .toISOString()
    .slice(0, 16)
    .replace(/[-:T]/g, "");
  const pxPerCm = Math.min(
    PRINT_DPI / 2.54,
    MAX_PRINT_EXPORT_PX / Math.max(PRINT_W_CM, PRINT_H_CM)
  );
  const W = Math.round(PRINT_W_CM * pxPerCm);
  const H = Math.round(PRINT_H_CM * pxPerCm);
  const results: PrintFileResult[] = [];

  for (const side of ["front", "back"] as DecalSide[]) {
    const items = decals.filter((d) => d.side === side);
    if (items.length === 0) continue;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available in this browser.");

    for (const d of items) {
      const img = await loadImage(d.imageDataUrl);
      const { w, h } = decalSizeCm(d.scale, d.aspect);
      const bw = w * pxPerCm;
      const bh = h * pxPerCm;
      ctx.save();
      ctx.translate(d.positionU * W, (1 - d.positionV) * H);
      ctx.rotate((-d.rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh);
      ctx.restore();
    }

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not encode the print file.");

    const filename = `black-drip-${side}-print-${stamp}.png`;
    triggerDownload(blob, filename);
    results.push({ side, filename, width: W, height: H });
    // Small gap so browsers allow more than one download.
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  return results;
}
