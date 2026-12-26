import type {
  Decal,
  DecalKind,
  DecalPlacement,
  FabricId,
  GarmentType,
  SavedDesign,
  TextAlign,
  TextProps,
} from "@/types/customizer";
import { FABRIC_PRESETS } from "./fabrics";
import { PLACEMENTS, defaultTextProps } from "./printSpec";

/**
 * Local persistence for saved designs.
 * Designs are stored on this device only — no account, no server.
 * The single "current" design restores on reload; duplicated designs live in
 * a small saved-designs list ("Designs" tab).
 */

const STORAGE_KEY = "black-drip-design-v2";
const LEGACY_KEY = "black-drip-design-v1";
const LIST_KEY = "black-drip-designs-v2";

function isHex(v: unknown): v is string {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
}

function isPlacement(v: unknown): v is DecalPlacement {
  return typeof v === "string" && (PLACEMENTS as string[]).includes(v);
}

function isTextAlign(v: unknown): v is TextAlign {
  return v === "left" || v === "center" || v === "right";
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function str(v: unknown, fallback: string): string {
  return typeof v === "string" ? v : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function migrateTextProps(raw: unknown, garmentColor: string): TextProps | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  if (typeof t.text !== "string") return null;
  const base = defaultTextProps();
  return {
    ...base,
    text: t.text,
    fontId: str(t.fontId, base.fontId),
    fontSize: num(t.fontSize, base.fontSize),
    color: isHex(t.color) ? t.color : t.color === undefined ? base.color : base.color,
    bold: bool(t.bold, false),
    italic: bool(t.italic, false),
    underline: bool(t.underline, false),
    letterSpacing: num(t.letterSpacing, 0),
    align: isTextAlign(t.align) ? t.align : "center",
    outline: bool(t.outline, false),
    outlineColor: isHex(t.outlineColor) ? t.outlineColor : base.outlineColor,
    outlineWidth: num(t.outlineWidth, base.outlineWidth),
    shadow: bool(t.shadow, false),
    shadowColor: isHex(t.shadowColor) ? t.shadowColor : base.shadowColor,
    shadowBlur: num(t.shadowBlur, base.shadowBlur),
    curve: num(t.curve, 0),
  };
  // garmentColor is accepted for future ink defaults; keeps the signature stable.
  void garmentColor;
}

/** Validate and upgrade any stored decal (v1 or v2) to the current shape. */
export function migrateDecal(raw: unknown, garmentColor = "#1A1A1A"): Decal | null {
  if (!raw || typeof raw !== "object") return null;
  const x = raw as Record<string, unknown>;
  if (typeof x.id !== "string" || typeof x.name !== "string") return null;
  if (typeof x.imageDataUrl !== "string" || !x.imageDataUrl.startsWith("data:image/")) return null;
  if (typeof x.positionU !== "number" || !Number.isFinite(x.positionU)) return null;
  if (typeof x.positionV !== "number" || !Number.isFinite(x.positionV)) return null;
  if (typeof x.scale !== "number" || !(x.scale > 0)) return null;
  if (typeof x.rotation !== "number" || !Number.isFinite(x.rotation)) return null;
  if (typeof x.aspect !== "number" || !(x.aspect > 0)) return null;

  const placement: DecalPlacement = isPlacement(x.placement)
    ? x.placement
    : x.side === "back"
      ? "back"
      : "front";

  const text = x.kind === "text" ? migrateTextProps(x.text, garmentColor) : null;
  const graphicId = typeof x.graphicId === "string" ? x.graphicId : undefined;
  const kind: DecalKind = text ? "text" : x.kind === "graphic" && graphicId ? "graphic" : "image";

  const hasPixelDims =
    typeof x.pixelWidth === "number" && x.pixelWidth > 0 && typeof x.pixelHeight === "number" && x.pixelHeight > 0;

  return {
    id: x.id,
    name: x.name,
    kind,
    imageDataUrl: x.imageDataUrl,
    placement,
    positionU: x.positionU,
    positionV: x.positionV,
    scale: x.scale,
    rotation: x.rotation,
    aspect: x.aspect,
    flipH: bool(x.flipH, false),
    flipV: bool(x.flipV, false),
    visible: bool(x.visible, true),
    locked: bool(x.locked, false),
    pixelWidth: hasPixelDims ? (x.pixelWidth as number) : 0,
    pixelHeight: hasPixelDims ? (x.pixelHeight as number) : 0,
    // Legacy rasters have unknown source size — never flag them as low-res.
    vector: bool(x.vector, kind !== "image" || !hasPixelDims),
    baseImageDataUrl:
      typeof x.baseImageDataUrl === "string" && x.baseImageDataUrl.startsWith("data:image/")
        ? x.baseImageDataUrl
        : undefined,
    color: isHex(x.color) ? x.color : undefined,
    graphicId,
    svgMarkup: typeof x.svgMarkup === "string" ? x.svgMarkup : undefined,
    text: text ?? undefined,
  };
}

function normalizeGarment(v: unknown): GarmentType {
  return v === "hoodie" || v === "bomber" || v === "tshirt" ? v : "tshirt";
}

function normalizeFabric(v: unknown): FabricId {
  return typeof v === "string" && FABRIC_PRESETS[v] ? (v as FabricId) : "heavyweight-cotton";
}

function parseDesign(data: unknown): SavedDesign | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (typeof d.color !== "string" || !isHex(d.color)) return null;
  const color = d.color;
  const decalsRaw = Array.isArray(d.decals) ? d.decals : [];
  const decals = decalsRaw
    .map((item) => migrateDecal(item, color))
    .filter((item): item is Decal => item !== null);
  return {
    version: 2,
    name: typeof d.name === "string" ? d.name : undefined,
    activeGarment: normalizeGarment(d.activeGarment),
    activeFabric: normalizeFabric(d.activeFabric),
    color,
    decals,
    savedAt: typeof d.savedAt === "number" && Number.isFinite(d.savedAt) ? d.savedAt : Date.now(),
  };
}

export function saveDesignToStorage(design: SavedDesign): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
    return true;
  } catch {
    return false;
  }
}

export function loadDesignFromStorage(): SavedDesign | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    return parseDesign(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function loadSavedDesigns(): SavedDesign[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .map((item) => parseDesign(item))
      .filter((item): item is SavedDesign => item !== null);
  } catch {
    return [];
  }
}

export function saveSavedDesigns(list: SavedDesign[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(LIST_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
