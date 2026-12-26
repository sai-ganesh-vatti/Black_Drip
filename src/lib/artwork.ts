import type { TextProps } from "@/types/customizer";

/**
 * Artwork rasterisation helpers — turns uploads, library graphics and custom
 * text into PNG data URLs that can be used both as garment textures and in the
 * print export. Client-side only.
 */

export interface ArtworkRaster {
  imageDataUrl: string;
  width: number;
  height: number;
  /** height / width */
  aspect: number;
}

export const MAX_ARTWORK_DIM = 1400;
export const MAX_FILE_BYTES = 12 * 1024 * 1024;

export type FontCategory = "bold" | "graffiti" | "minimal" | "vintage" | "handwritten" | "luxury" | "y2k";

export interface TextFont {
  id: string;
  label: string;
  family: string;
  weight: number;
  category: FontCategory;
  /** Extra italic style requested from the font (for serif/script faces). */
  italicStyle?: boolean;
}

/** Streetwear font collection. Families are loaded in globals.css. */
export const TEXT_FONTS: TextFont[] = [
  { id: "anton", label: "Anton", family: "'Anton', 'Arial Narrow', sans-serif", weight: 400, category: "bold" },
  { id: "bebas", label: "Bebas Neue", family: "'Bebas Neue', 'Arial Narrow', sans-serif", weight: 400, category: "bold" },
  { id: "archivo", label: "Archivo Black", family: "'Archivo Black', 'Arial Black', sans-serif", weight: 400, category: "bold" },
  { id: "bungee", label: "Bungee", family: "'Bungee', 'Arial Black', sans-serif", weight: 400, category: "bold" },
  { id: "oswald", label: "Oswald", family: "'Oswald', 'Arial Narrow', sans-serif", weight: 600, category: "minimal" },
  { id: "jakarta", label: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', system-ui, sans-serif", weight: 600, category: "minimal" },
  { id: "grotesk", label: "Space Grotesk", family: "'Space Grotesk', system-ui, sans-serif", weight: 500, category: "minimal" },
  { id: "playfair", label: "Playfair Display", family: "'Playfair Display', Georgia, serif", weight: 700, category: "luxury" },
  { id: "cormorant", label: "Cormorant Garamond", family: "'Cormorant Garamond', Georgia, serif", weight: 500, category: "luxury", italicStyle: true },
  { id: "monoton", label: "Monoton", family: "'Monoton', 'Arial Black', sans-serif", weight: 400, category: "y2k" },
  { id: "glitch", label: "Rubik Glitch", family: "'Rubik Glitch', 'Arial Black', sans-serif", weight: 400, category: "y2k" },
  { id: "marker", label: "Permanent Marker", family: "'Permanent Marker', 'Comic Sans MS', cursive", weight: 400, category: "handwritten" },
  { id: "pacifico", label: "Pacifico", family: "'Pacifico', 'Segoe Script', cursive", weight: 400, category: "handwritten" },
  { id: "sedgwick", label: "Sedgwick Ave Display", family: "'Sedgwick Ave Display', 'Comic Sans MS', cursive", weight: 400, category: "graffiti" },
  { id: "elite", label: "Special Elite", family: "'Special Elite', 'Courier New', monospace", weight: 400, category: "vintage" },
];

export const FONT_CATEGORIES: { id: FontCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "bold", label: "Bold" },
  { id: "graffiti", label: "Graffiti" },
  { id: "minimal", label: "Minimal" },
  { id: "vintage", label: "Vintage" },
  { id: "handwritten", label: "Handwritten" },
  { id: "luxury", label: "Luxury" },
  { id: "y2k", label: "Y2K" },
];

export function fontById(id: string): TextFont {
  return TEXT_FONTS.find((f) => f.id === id) ?? TEXT_FONTS[0];
}

export const TEXT_INKS: { hex: string; label: string }[] = [
  { hex: "#F5F1E8", label: "Bone" },
  { hex: "#0D0D0D", label: "Ink" },
  { hex: "#C5A059", label: "Bronze" },
  { hex: "#B3202A", label: "Crimson" },
];

export const DEFAULT_FONT_ID = "anton";
export const DEFAULT_INK = "#F5F1E8";

function loadImage(src: string, errorMessage = "That image could not be read."): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(errorMessage));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}

/** Accept rule shared by the upload input and drag & drop. */
export function isSupportedArtworkFile(file: File): boolean {
  if (file.type === "image/png" || file.type === "image/jpeg" || file.type === "image/svg+xml") return true;
  return /\.(png|jpe?g|svg)$/i.test(file.name);
}

/** Aspect ratio (height / width) declared by an SVG document. */
export function svgAspect(svgMarkup: string): number {
  try {
    const doc = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") return 1;
    const vb = (svg.getAttribute("viewBox") || "")
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      return Math.min(Math.max(vb[3] / vb[2], 0.05), 20);
    }
    const wAttr = parseFloat(svg.getAttribute("width") || "");
    const hAttr = parseFloat(svg.getAttribute("height") || "");
    if (Number.isFinite(wAttr) && Number.isFinite(hAttr) && wAttr > 0 && hAttr > 0) {
      return Math.min(Math.max(hAttr / wAttr, 0.05), 20);
    }
  } catch {
    // ignore — fall through
  }
  return 1;
}

/** Rasterise an SVG string to a transparent PNG, tinting `currentColor`. */
export async function rasterizeSvg(
  svgMarkup: string,
  opts: { color?: string; maxDim?: number } = {}
): Promise<ArtworkRaster & { svgString: string }> {
  const maxDim = opts.maxDim ?? MAX_ARTWORK_DIM;
  let svgString = svgMarkup.replace(/currentColor/gi, opts.color ?? "#FFFFFF");
  if (!/xmlns=/.test(svgString)) {
    svgString = svgString.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const aspect = svgAspect(svgString);
  let cw: number;
  let ch: number;
  if (aspect >= 1) {
    ch = maxDim;
    cw = Math.max(1, Math.round(maxDim / aspect));
  } else {
    cw = maxDim;
    ch = Math.max(1, Math.round(maxDim * aspect));
  }
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  const img = await loadImage(url, "That SVG could not be read.");
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the artwork.");
  ctx.drawImage(img, 0, 0, cw, ch);
  return {
    imageDataUrl: canvas.toDataURL("image/png"),
    width: cw,
    height: ch,
    aspect: ch / cw,
    svgString,
  };
}

/** Recolour a raster into a single-colour silhouette (alpha kept). */
export async function tintRaster(sourceDataUrl: string, color: string): Promise<ArtworkRaster> {
  const img = await loadImage(sourceDataUrl);
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error("That image could not be read.");
  const k = Math.min(1, MAX_ARTWORK_DIM / Math.max(nw, nh));
  const cw = Math.max(1, Math.round(nw * k));
  const ch = Math.max(1, Math.round(nh * k));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the artwork.");
  ctx.drawImage(img, 0, 0, cw, ch);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, cw, ch);
  return {
    imageDataUrl: canvas.toDataURL("image/png"),
    width: cw,
    height: ch,
    aspect: ch / cw,
  };
}

export interface UploadedRaster extends ArtworkRaster {
  vector: boolean;
  svgMarkup?: string;
  pixelWidth: number;
  pixelHeight: number;
}

export async function fileToArtwork(file: File): Promise<UploadedRaster> {
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!isSupportedArtworkFile(file)) {
    throw new Error("Unsupported file. Use PNG, JPG or SVG.");
  }
  if (file.size === 0) {
    throw new Error("That file is empty.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That file is larger than 12 MB.");
  }

  if (isSvg) {
    const text = await file.text();
    if (!/<svg[\s>]/i.test(text)) {
      throw new Error("That SVG could not be read.");
    }
    const raster = await rasterizeSvg(text).catch(() => {
      throw new Error("That SVG could not be read.");
    });
    return {
      imageDataUrl: raster.imageDataUrl,
      width: raster.width,
      height: raster.height,
      aspect: raster.aspect,
      vector: true,
      svgMarkup: text,
      pixelWidth: raster.width,
      pixelHeight: raster.height,
    };
  }

  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error("That image could not be read.");

  const k = Math.min(1, MAX_ARTWORK_DIM / Math.max(nw, nh));
  const cw = Math.max(1, Math.round(nw * k));
  const ch = Math.max(1, Math.round(nh * k));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the artwork.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, cw, ch);

  const isJpeg = file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name);
  return {
    imageDataUrl: isJpeg ? canvas.toDataURL("image/jpeg", 0.92) : canvas.toDataURL("image/png"),
    width: cw,
    height: ch,
    aspect: ch / cw,
    vector: false,
    pixelWidth: cw,
    pixelHeight: ch,
  };
}

// ─── Text rendering ───────────────────────────────────────────────────────────

const TEXT_BASE_PX = 180;

interface FontSpecOpts {
  bold: boolean;
  italic: boolean;
}

function fontSpec(font: TextFont, px: number, o: FontSpecOpts): string {
  const style = o.italic ? "italic " : "";
  const weight = o.bold ? 700 : font.weight;
  return `${style}${weight} ${px}px ${font.family}`;
}

type Ctx2D = CanvasRenderingContext2D & { letterSpacing?: string };

function spacingSupported(ctx: Ctx2D): boolean {
  return typeof ctx.letterSpacing === "string";
}

function setSpacing(ctx: Ctx2D, px: number): void {
  if (spacingSupported(ctx)) ctx.letterSpacing = `${px}px`;
}

/** Width of a line including letter spacing (no trailing spacing). */
function measureLine(ctx: Ctx2D, line: string, spacing: number): number {
  if (spacing === 0) return ctx.measureText(line).width;
  if (spacingSupported(ctx)) {
    setSpacing(ctx, spacing);
    const w = ctx.measureText(line).width;
    const chars = Array.from(line);
    // Chrome adds the spacing after the last glyph too — remove it.
    const trimmed = Math.max(0, w - (chars.length > 0 ? spacing : 0));
    setSpacing(ctx, 0);
    return trimmed;
  }
  let w = 0;
  const chars = Array.from(line);
  for (const c of chars) w += ctx.measureText(c).width + spacing;
  return Math.max(0, w - spacing);
}

function applyShadow(ctx: Ctx2D, props: TextProps, F: number): void {
  if (!props.shadow) return;
  ctx.shadowColor = props.shadowColor;
  ctx.shadowBlur = F * 0.01 * props.shadowBlur;
  ctx.shadowOffsetX = F * 0.045;
  ctx.shadowOffsetY = F * 0.055;
}

function clearShadow(ctx: Ctx2D): void {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

function strokeWidthFor(props: TextProps, F: number): number {
  return props.outline ? Math.max(0.5, F * 0.012 * props.outlineWidth) : 0;
}

/**
 * Paint one text run: optional soft shadow, outline, fill and synthetic bold.
 * `drawFill` and `drawStroke` draw the run with the current text settings.
 */
function paintGlyph(
  ctx: Ctx2D,
  drawFill: () => void,
  drawStroke: () => void,
  props: TextProps,
  F: number
): void {
  const lw = strokeWidthFor(props, F);
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.fillStyle = props.color;

  if (props.shadow) {
    applyShadow(ctx, props, F);
    if (props.outline && lw > 0) {
      ctx.strokeStyle = props.outlineColor;
      ctx.lineWidth = lw;
      drawStroke();
    } else {
      drawFill();
    }
    clearShadow(ctx);
  }

  if (props.outline && lw > 0) {
    ctx.strokeStyle = props.outlineColor;
    ctx.lineWidth = lw;
    drawStroke();
  }

  ctx.fillStyle = props.color;
  drawFill();

  // Synthetic bold so every typeface gains real weight when Bold is on.
  if (props.bold) {
    ctx.strokeStyle = props.color;
    ctx.lineWidth = Math.max(1, F * 0.032);
    drawStroke();
  }
}

function underlineY(F: number): number {
  return F * 0.165;
}

function underlineThickness(F: number): number {
  return Math.max(2, F * 0.045);
}

function paintUnderline(ctx: Ctx2D, x0: number, x1: number, F: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x0, underlineY(F), Math.max(1, x1 - x0), underlineThickness(F));
}

export interface TextRenderOptions {
  maxDim?: number;
}

/**
 * Render custom text with full styling: multi-line, alignment, letter spacing,
 * bold / italic / underline, outline, shadow and curved (arc) text.
 * Always drawn at a large base size and capped to `maxDim` pixels.
 */
export async function renderTextArtwork(
  props: TextProps,
  opts: TextRenderOptions = {}
): Promise<ArtworkRaster> {
  const maxDim = opts.maxDim ?? MAX_ARTWORK_DIM;
  const clean = props.text.replace(/[ \t]+/g, " ").trim();
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) throw new Error("Type some text first.");

  const font = fontById(props.fontId);
  const F = TEXT_BASE_PX;
  const spec = fontSpec(font, F, { bold: props.bold, italic: props.italic });

  try {
    await Promise.race([
      document.fonts.load(spec, clean),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    // fall back to the system font stack
  }

  const probe = document.createElement("canvas").getContext("2d") as Ctx2D | null;
  if (!probe) throw new Error("Could not prepare the text.");
  probe.font = spec;

  const spacing = Math.max(0, props.letterSpacing);
  const lineWidths = lines.map((l) => measureLine(probe, l, spacing));
  const maxW = Math.max(...lineWidths, 1);
  const lineH = F * 1.14;
  const pad = Math.round(F * 0.26 + (props.shadow ? F * 0.05 : 0) + strokeWidthFor(props, F));

  const curve = Math.max(-100, Math.min(100, props.curve));
  const curved = curve !== 0 && lines.some((l) => Array.from(l).length > 1);
  let cw: number;
  let ch: number;
  let sagitta = 0;
  const arcAngle = curved ? (curve / 100) * Math.PI * 0.9 : 0;

  if (curved) {
    sagitta = Math.max(
      ...lines.map((_, i) => {
        const R = lineWidths[i] / Math.abs(arcAngle);
        return R * (1 - Math.cos(Math.abs(arcAngle) / 2));
      })
    );
    cw = maxW + F * 1.1 + pad * 2;
    ch = F * 1.5 + sagitta + lineH * (lines.length - 1) + pad * 2;
  } else {
    cw = maxW + pad * 2;
    ch = lineH * lines.length + pad * 2;
  }

  const factor = Math.min(1, maxDim / Math.max(cw, ch));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(cw * factor));
  canvas.height = Math.max(1, Math.ceil(ch * factor));
  const ctx = canvas.getContext("2d") as Ctx2D | null;
  if (!ctx) throw new Error("Could not prepare the text.");
  ctx.scale(factor, factor);
  ctx.font = spec;
  ctx.textBaseline = "alphabetic";

  if (!curved) {
    const baseAscent = F * 0.79;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const w = lineWidths[i];
      let x0 = pad;
      if (props.align === "center") x0 = pad + (maxW - w) / 2;
      else if (props.align === "right") x0 = pad + (maxW - w);
      const y = pad + baseAscent + i * lineH;
      ctx.save();
      ctx.textAlign = "left";
      let spacingApplied = false;
      if (spacing > 0 && spacingSupported(ctx)) {
        setSpacing(ctx, spacing);
        spacingApplied = true;
      }
      const paint = () => ctx.fillText(line, x0, y);
      const paintStroke = () => ctx.strokeText(line, x0, y);
      paintGlyph(ctx, paint, paintStroke, props, F);
      if (spacingApplied) setSpacing(ctx, 0);
      if (props.underline) paintUnderline(ctx, x0, x0 + w, F, props.color);
      ctx.restore();
    }
  } else {
    const dir = Math.sign(arcAngle);
    const absArc = Math.abs(arcAngle);
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const chars = Array.from(line);
      const widths = chars.map((c) => measureLine(probe, c, 0));
      let advanceTotal = 0;
      for (const w of widths) advanceTotal += w + spacing;
      advanceTotal = Math.max(1, advanceTotal - spacing);
      const R = advanceTotal / absArc;
      const sag = R * (1 - Math.cos(absArc / 2));
      const cx = cw / 2;
      // Arch: apex (middle) is the highest point. Valley: middle is the lowest.
      const apexY = (dir > 0 ? pad + F * 0.85 : pad + F * 0.85 + sag) + li * lineH;
      const centreY = dir > 0 ? apexY + R : apexY - R;

      let cursor = -absArc / 2; // angle from the left end of the arc
      ctx.save();
      ctx.textAlign = "center";
      for (let ci = 0; ci < chars.length; ci++) {
        const adv = widths[ci];
        const theta = cursor + adv / 2 / R;
        const px = cx + R * Math.sin(theta);
        const py = dir > 0 ? centreY - R * Math.cos(theta) : centreY + R * Math.cos(theta);
        const rot = dir > 0 ? theta : -theta;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        const glyph = chars[ci];
        const paint = () => ctx.fillText(glyph, 0, 0);
        const paintStroke = () => ctx.strokeText(glyph, 0, 0);
        paintGlyph(ctx, paint, paintStroke, props, F);
        if (props.underline) paintUnderline(ctx, -adv / 2, adv / 2, F, props.color);
        ctx.restore();
        cursor += (adv + spacing) / R;
      }
      ctx.restore();
    }
  }

  return {
    imageDataUrl: canvas.toDataURL("image/png"),
    width: canvas.width,
    height: canvas.height,
    aspect: canvas.height / canvas.width,
  };
}
