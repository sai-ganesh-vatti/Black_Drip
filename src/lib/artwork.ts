/**
 * Artwork rasterisation helpers — turns uploads and custom text into PNG data
 * URLs that can be used both as garment textures and in the print export.
 * Client-side only.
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

export interface TextFont {
  id: string;
  label: string;
  family: string;
  weight: number;
}

/** Fonts available for custom text. Families are loaded in globals.css. */
export const TEXT_FONTS: TextFont[] = [
  { id: "anton", label: "Anton", family: "'Anton', 'Arial Narrow', sans-serif", weight: 400 },
  { id: "bebas", label: "Bebas Neue", family: "'Bebas Neue', 'Arial Narrow', sans-serif", weight: 400 },
  { id: "archivo", label: "Archivo Black", family: "'Archivo Black', 'Arial Black', sans-serif", weight: 400 },
  { id: "playfair", label: "Playfair Display", family: "'Playfair Display', Georgia, serif", weight: 700 },
  { id: "jakarta", label: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', system-ui, sans-serif", weight: 600 },
  { id: "cormorant", label: "Cormorant Garamond", family: "'Cormorant Garamond', Georgia, serif", weight: 500 },
];

export const TEXT_INKS: { hex: string; label: string }[] = [
  { hex: "#F5F1E8", label: "Bone" },
  { hex: "#0D0D0D", label: "Ink" },
  { hex: "#C5A059", label: "Bronze" },
  { hex: "#B3202A", label: "Crimson" },
];

export const DEFAULT_FONT_ID = "anton";
export const DEFAULT_INK = "#F5F1E8";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That image could not be read."));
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

export async function fileToArtwork(file: File): Promise<ArtworkRaster> {
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!isSupportedArtworkFile(file)) {
    throw new Error("Unsupported file. Use PNG, JPG or SVG.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That file is larger than 12 MB.");
  }

  if (isSvg) {
    const text = await file.text();
    const doc = new DOMParser().parseFromString(text, "image/svg+xml");
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") {
      throw new Error("That SVG could not be read.");
    }
    const vb = (svg.getAttribute("viewBox") || "")
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    let aspect = 1;
    const wAttr = parseFloat(svg.getAttribute("width") || "");
    const hAttr = parseFloat(svg.getAttribute("height") || "");
    if (Number.isFinite(wAttr) && Number.isFinite(hAttr) && wAttr > 0 && hAttr > 0) {
      aspect = hAttr / wAttr;
    } else if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      aspect = vb[3] / vb[2];
    }
    aspect = Math.min(Math.max(aspect, 0.05), 20);

    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
    const img = await loadImage(url).catch(() => {
      throw new Error("That SVG could not be read.");
    });

    let cw = MAX_ARTWORK_DIM;
    let ch = Math.round(cw * aspect);
    if (ch > MAX_ARTWORK_DIM) {
      ch = MAX_ARTWORK_DIM;
      cw = Math.round(ch / aspect);
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, cw);
    canvas.height = Math.max(1, ch);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the artwork.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      imageDataUrl: canvas.toDataURL("image/png"),
      width: canvas.width,
      height: canvas.height,
      aspect: canvas.height / canvas.width,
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
  };
}

export async function renderTextArtwork({
  text,
  fontId,
  color,
}: {
  text: string;
  fontId: string;
  color: string;
}): Promise<ArtworkRaster> {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) throw new Error("Type some text first.");

  const font = TEXT_FONTS.find((f) => f.id === fontId) ?? TEXT_FONTS[0];
  const fontSpec = (px: number) => `${font.weight} ${px}px ${font.family}`;

  // Wait briefly for the webfont so the canvas draws the real typeface.
  try {
    await Promise.race([
      document.fonts.load(fontSpec(200), clean),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  } catch {
    // fall back to the system font stack
  }

  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) throw new Error("Could not prepare the text.");

  let fontSize = 260;
  probe.font = fontSpec(fontSize);
  let width = probe.measureText(clean).width;
  const maxTextWidth = MAX_ARTWORK_DIM - 120;
  if (width > maxTextWidth) {
    fontSize = Math.max(40, Math.floor((fontSize * maxTextWidth) / width));
    probe.font = fontSpec(fontSize);
    width = probe.measureText(clean).width;
  }
  const m = probe.measureText(clean);
  const ascent = m.actualBoundingBoxAscent || fontSize * 0.72;
  const descent = m.actualBoundingBoxDescent || fontSize * 0.22;
  const pad = Math.round(fontSize * 0.16);
  const cw = Math.min(MAX_ARTWORK_DIM, Math.ceil(width + pad * 2));
  const ch = Math.min(MAX_ARTWORK_DIM, Math.ceil(ascent + descent + pad * 2));

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the text.");
  ctx.font = fontSpec(fontSize);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(clean, cw / 2, pad + ascent);

  return {
    imageDataUrl: canvas.toDataURL("image/png"),
    width: cw,
    height: ch,
    aspect: ch / cw,
  };
}
