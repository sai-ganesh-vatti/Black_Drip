import { useCustomizerStore } from "@/store/customizerStore";
import type { Decal, DecalFilters, DecalPlacement, DecalSide, TextProps } from "@/types/customizer";
import {
  fileToArtwork,
  rasterizeSvg,
  renderTextArtwork,
  tintRaster,
  type UploadedRaster,
} from "./artwork";
import { graphicById } from "./graphics";
import {
  DEFAULT_FILTERS,
  applyFiltersToDataUrl,
  isFilterActive,
  renderFilteredSource,
} from "./decalFilters";
import { templateById } from "./templates";
import { defaultInkFor } from "./palette";
import {
  BASE_ARTWORK_CM,
  POSITION_PRESETS,
  clampDecalScale,
  clampDecalUV,
  decalResolution,
  maxScaleForAspect,
  defaultTextProps,
  fontSizeFromScale,
  scaleFromFontSize,
  zoneSize,
} from "./printSpec";

/** High-level artwork actions shared by the panels, properties and drop zone. */

function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // ignore — fall through to a timestamp id
  }
  return `decal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cleanName(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  if (!base) return "Artwork";
  return base.length > 28 ? `${base.slice(0, 26)}…` : base;
}

function autoTextName(text: string): string {
  const first = text.split(/\r?\n/)[0]?.trim() ?? "";
  if (!first) return "Text";
  return first.length > 24 ? `${first.slice(0, 22)}…` : first;
}

/** The garment face the user is currently looking at. */
export function activeSide(): DecalSide {
  return useCustomizerStore.getState().facing === "back" ? "back" : "front";
}

/** The default placement for a new item: whatever face is in view. */
export function activePlacement(): DecalPlacement {
  const st = useCustomizerStore.getState();
  if (st.facing === "back") return "back";
  if (st.facing === "side") return st.autoRotate ? "front" : "right-sleeve";
  return "front";
}

/** Pick a starting scale that sits comfortably inside the print zone. */
function fitScale(aspect: number, placement: DecalPlacement): number {
  const z = zoneSize(placement);
  const fit = Math.min(
    (z.w * 0.62) / BASE_ARTWORK_CM,
    (z.h * 0.6) / (BASE_ARTWORK_CM * Math.max(aspect, 0.01))
  );
  return clampDecalScale(Math.max(0.5, Math.min(1, fit)), aspect, placement);
}

function focusPlacement(placement: DecalPlacement): void {
  const st = useCustomizerStore.getState();
  if (placement === "front" || placement === "back") {
    if (st.facing !== placement) st.requestView(placement);
  } else if (st.facing !== "side") {
    st.requestView(placement === "left-sleeve" ? "left" : "side");
  }
}

function baseDecalFields(aspect: number, placement: DecalPlacement) {
  return {
    placement,
    positionU: 0.5,
    positionV: 0.5,
    scale: fitScale(aspect, placement),
    rotation: 0,
    aspect,
    flipH: false,
    flipV: false,
    visible: true,
    locked: false,
  };
}

// ─── Uploads ──────────────────────────────────────────────────────────────────

function decalFromUpload(raster: UploadedRaster, opts: { name: string; placement: DecalPlacement }): Decal {
  return {
    id: newId(),
    name: opts.name,
    kind: "image",
    imageDataUrl: raster.imageDataUrl,
    ...baseDecalFields(raster.aspect, opts.placement),
    pixelWidth: raster.pixelWidth,
    pixelHeight: raster.pixelHeight,
    vector: raster.vector,
    baseImageDataUrl: raster.imageDataUrl,
    graphicId: undefined,
    svgMarkup: raster.svgMarkup,
  };
}

export async function addArtworkFromFiles(files: File[], placement?: DecalPlacement): Promise<number> {
  let added = 0;
  let lowRes = 0;
  for (const file of files) {
    try {
      const raster = await fileToArtwork(file);
      const decal = decalFromUpload(raster, {
        name: cleanName(file.name),
        placement: placement ?? activePlacement(),
      });
      const store = useCustomizerStore.getState();
      store.addDecal(decal);
      if (decalResolution(decal).low) lowRes += 1;
      added += 1;
    } catch (err) {
      useCustomizerStore
        .getState()
        .notify(err instanceof Error ? err.message : "That file could not be added.");
    }
  }

  if (added > 0) {
    const st = useCustomizerStore.getState();
    st.setLeftTab("add");
    focusPlacement(placement ?? st.decals[st.decals.length - 1]?.placement ?? "front");
    if (lowRes > 0) {
      st.notify(
        `${added === 1 ? "Artwork added" : `${added} artworks added`}, but ${lowRes === 1 ? "it is" : "some are"} low resolution for print. Drag to place.`
      );
    } else {
      st.notify(
        added === 1
          ? "Artwork added — drag it on the garment to place it."
          : `${added} artworks added — drag them on the garment to place them.`
      );
    }
  }
  return added;
}

export async function replaceDecalArtwork(id: string, file: File): Promise<boolean> {
  try {
    const raster = await fileToArtwork(file);
    useCustomizerStore.getState().updateDecal(
      id,
      {
        imageDataUrl: raster.imageDataUrl,
        aspect: raster.aspect,
        name: cleanName(file.name),
        kind: "image",
        pixelWidth: raster.pixelWidth,
        pixelHeight: raster.pixelHeight,
        vector: raster.vector,
        svgMarkup: raster.svgMarkup,
        baseImageDataUrl: raster.imageDataUrl,
        color: undefined,
        graphicId: undefined,
        text: undefined,
        filters: undefined,
      },
      { history: `replace:${id}:${Date.now()}` }
    );
    useCustomizerStore.getState().notify("Artwork replaced.");
    return true;
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "That file could not be used.");
    return false;
  }
}

// ─── Text ─────────────────────────────────────────────────────────────────────

export interface AddTextOptions {
  text: string;
  fontId: string;
  color: string;
  placement?: DecalPlacement;
  /** Optional starting width (scale). */
  scale?: number;
  /** Starting text styling (weight, curve, alignment, …). */
  overrides?: Partial<TextProps>;
  /** Starting rotation in degrees. */
  rotation?: number;
  /** Skip the toast and the switch to the Add tab (used by studio tools). */
  silent?: boolean;
}

export async function addTextDecal(opts: AddTextOptions): Promise<boolean> {
  try {
    const placement = opts.placement ?? activePlacement();
    const props: TextProps = defaultTextProps({
      text: opts.text,
      fontId: opts.fontId,
      color: opts.color,
      ...opts.overrides,
    });
    const raster = await renderTextArtwork(props);
    const wanted = opts.scale ?? 0.95;
    const scale = clampDecalScale(wanted, raster.aspect, placement);
    props.fontSize = fontSizeFromScale(scale);
    const decal: Decal = {
      id: newId(),
      name: autoTextName(props.text),
      kind: "text",
      imageDataUrl: raster.imageDataUrl,
      ...baseDecalFields(raster.aspect, placement),
      scale,
      rotation: opts.rotation ?? 0,
      pixelWidth: raster.width,
      pixelHeight: raster.height,
      vector: true,
      text: props,
    };
    const st = useCustomizerStore.getState();
    st.addDecal(decal);
    if (!opts.silent) {
      st.setLeftTab("add");
      focusPlacement(placement);
      st.notify("Text added — edit it in the Inspector or drag it on the garment.");
    }
    return true;
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not add the text.");
    return false;
  }
}

/** Per-decal render sequence so fast slider drags never apply stale rasters. */
const textSeq = new Map<string, number>();

const RASTER_KEYS: Array<keyof TextProps> = [
  "text",
  "fontId",
  "color",
  "bold",
  "italic",
  "underline",
  "letterSpacing",
  "align",
  "outline",
  "outlineColor",
  "outlineWidth",
  "shadow",
  "shadowColor",
  "shadowBlur",
  "curve",
];

/**
 * Live-update a text layer. Any styling change re-renders the text raster and
 * the 3D preview picks it up at once. `historyKey` groups a slider drag into
 * one undo step.
 */
export async function updateTextDecal(
  id: string,
  patch: Partial<TextProps>,
  historyKey?: string
): Promise<void> {
  const store = useCustomizerStore.getState();
  const decal = store.decals.find((d) => d.id === id);
  if (!decal || decal.kind !== "text" || !decal.text) return;
  if (decal.locked) return;

  const prev = decal.text;
  const merged: TextProps = { ...prev, ...patch };
  const needsRaster = RASTER_KEYS.some(
    (k) => k in patch && patch[k] !== prev[k]
  );
  const sizeChanged = "fontSize" in patch && patch.fontSize !== prev.fontSize;
  const history = historyKey ?? `text:${id}:${Object.keys(patch).sort().join(",")}`;

  if (needsRaster) {
    const seq = (textSeq.get(id) ?? 0) + 1;
    textSeq.set(id, seq);
    let raster;
    try {
      raster = await renderTextArtwork(merged);
      if (isFilterActive(decal.filters)) {
        raster = await applyFiltersToDataUrl(raster.imageDataUrl, decal.filters);
      }
    } catch (err) {
      useCustomizerStore
        .getState()
        .notify(err instanceof Error ? err.message : "Could not update the text.");
      return;
    }
    if (textSeq.get(id) !== seq) return;
    const scaleWanted = sizeChanged
      ? scaleFromFontSize(merged.fontSize)
      : decal.scale;
    const scale = clampDecalScale(scaleWanted, raster.aspect, decal.placement);
    merged.fontSize = fontSizeFromScale(scale);
    const patchDecal: Partial<Omit<Decal, "id">> = {
      text: merged,
      imageDataUrl: raster.imageDataUrl,
      aspect: raster.aspect,
      pixelWidth: raster.width,
      pixelHeight: raster.height,
      scale,
    };
    if ("text" in patch && decal.name === autoTextName(prev.text)) {
      patchDecal.name = autoTextName(merged.text);
    }
    useCustomizerStore.getState().updateDecal(id, patchDecal, { history });
    return;
  }

  if (sizeChanged) {
    const scale = clampDecalScale(scaleFromFontSize(merged.fontSize), decal.aspect, decal.placement);
    merged.fontSize = fontSizeFromScale(scale);
    useCustomizerStore.getState().updateDecal(id, { text: merged, scale }, { history });
  }
}

// ─── Built-in graphics ────────────────────────────────────────────────────────

export interface AddGraphicOptions {
  graphicId: string;
  color: string;
  placement?: DecalPlacement;
  u?: number;
  v?: number;
  scale?: number;
  rotation?: number;
  name?: string;
  /** Skip history push (used while building templates). */
  silent?: boolean;
}

export async function addGraphicDecal(opts: AddGraphicOptions): Promise<Decal | null> {
  const g = graphicById(opts.graphicId);
  if (!g) return null;
  try {
    const placement = opts.placement ?? activePlacement();
    const raster = await rasterizeSvg(g.svg, { color: opts.color });
    const scale = clampDecalScale(opts.scale ?? fitScale(raster.aspect, placement), raster.aspect, placement);
    const pos = clampDecalUV(opts.u ?? 0.5, opts.v ?? 0.5, scale, raster.aspect, placement);
    const decal: Decal = {
      id: newId(),
      name: opts.name ?? g.name,
      kind: "graphic",
      imageDataUrl: raster.imageDataUrl,
      ...baseDecalFields(raster.aspect, placement),
      scale,
      positionU: pos.u,
      positionV: pos.v,
      rotation: opts.rotation ?? 0,
      pixelWidth: raster.width,
      pixelHeight: raster.height,
      vector: true,
      color: opts.color,
      graphicId: g.id,
      svgMarkup: g.svg,
    };
    if (!opts.silent) {
      const st = useCustomizerStore.getState();
      st.addDecal(decal);
      st.setLeftTab("add");
      focusPlacement(placement);
      st.notify(`${g.name} added — drag it on the garment to place it.`);
    }
    return decal;
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not add that graphic.");
    return null;
  }
}

// ─── Patterns (tiled vector overlays) ─────────────────────────────────────────

export interface AddSvgOverlayOptions {
  svg: string;
  name: string;
  color: string;
  placement?: DecalPlacement;
  /** Fill the print zone instead of sitting at a comfortable size. */
  fill?: boolean;
}

/** Add any vector SVG (for example a repeating pattern) as an editable layer. */
export async function addSvgOverlay(opts: AddSvgOverlayOptions): Promise<Decal | null> {
  try {
    const placement = opts.placement ?? activePlacement();
    const raster = await rasterizeSvg(opts.svg, { color: opts.color });
    const wanted = opts.fill
      ? maxScaleForAspect(raster.aspect, placement)
      : fitScale(raster.aspect, placement);
    const scale = clampDecalScale(wanted, raster.aspect, placement);
    const decal: Decal = {
      id: newId(),
      name: opts.name,
      kind: "graphic",
      imageDataUrl: raster.imageDataUrl,
      ...baseDecalFields(raster.aspect, placement),
      scale,
      pixelWidth: raster.width,
      pixelHeight: raster.height,
      vector: true,
      color: opts.color,
      svgMarkup: opts.svg,
    };
    const st = useCustomizerStore.getState();
    st.addDecal(decal);
    st.notify(`${opts.name} added as a layer — adjust it in the Inspector.`);
    return decal;
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not add that pattern.");
    return null;
  }
}

// ─── Colour on artwork ────────────────────────────────────────────────────────

/**
 * Recolour a layer. Text re-renders in the new ink; library graphics re-tint
 * their vector; uploaded images become a single-colour silhouette.
 */
const colorSeq = new Map<string, number>();

export async function setDecalColor(id: string, color: string): Promise<void> {
  const decal = useCustomizerStore.getState().decals.find((d) => d.id === id);
  if (!decal || decal.locked) return;
  const history = `artcolor:${id}`;
  if (decal.kind === "text") {
    await updateTextDecal(id, { color }, history);
    return;
  }
  const seq = (colorSeq.get(id) ?? 0) + 1;
  colorSeq.set(id, seq);
  try {
    if (decal.kind === "graphic" && decal.svgMarkup) {
      const base = await rasterizeSvg(decal.svgMarkup, { color });
      const raster = isFilterActive(decal.filters)
        ? await applyFiltersToDataUrl(base.imageDataUrl, decal.filters)
        : base;
      if (colorSeq.get(id) !== seq) return;
      const latest = useCustomizerStore.getState().decals.find((d) => d.id === id);
      if (!latest) return;
      useCustomizerStore.getState().updateDecal(
        id,
        {
          imageDataUrl: raster.imageDataUrl,
          aspect: raster.aspect,
          color,
          pixelWidth: raster.width,
          pixelHeight: raster.height,
        },
        { history }
      );
      return;
    }
    const base = decal.baseImageDataUrl ?? decal.imageDataUrl;
    const baseRaster = await tintRaster(base, color);
    const raster = isFilterActive(decal.filters)
      ? await applyFiltersToDataUrl(baseRaster.imageDataUrl, decal.filters)
      : baseRaster;
    if (colorSeq.get(id) !== seq) return;
    const latest = useCustomizerStore.getState().decals.find((d) => d.id === id);
    if (!latest) return;
    useCustomizerStore.getState().updateDecal(
      id,
      {
        imageDataUrl: raster.imageDataUrl,
        aspect: raster.aspect,
        color,
        pixelWidth: raster.width,
        pixelHeight: raster.height,
      },
      { history }
    );
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not recolour that artwork.");
  }
}

/** Remove a silhouette tint from an uploaded image. */
export async function removeDecalTint(id: string): Promise<void> {
  const decal = useCustomizerStore.getState().decals.find((d) => d.id === id);
  if (!decal || decal.kind !== "image" || !decal.baseImageDataUrl) return;
  const base = decal.baseImageDataUrl;
  const raster = isFilterActive(decal.filters)
    ? await applyFiltersToDataUrl(base, decal.filters)
    : { imageDataUrl: base };
  useCustomizerStore.getState().updateDecal(
    id,
    { imageDataUrl: raster.imageDataUrl, color: undefined },
    { history: `artcolor:${id}` }
  );
}

// ─── Colour filters & tone ───────────────────────────────────────────────────

const filterSeq = new Map<string, number>();

/**
 * Change a layer's colour filter, brightness, contrast or saturation. The
 * filter is always rendered from the original source, so quality is kept.
 */
export async function setDecalFilters(
  id: string,
  patch: Partial<DecalFilters>
): Promise<void> {
  const decal = useCustomizerStore.getState().decals.find((d) => d.id === id);
  if (!decal || decal.locked) return;
  const next: DecalFilters = { ...DEFAULT_FILTERS, ...(decal.filters ?? {}), ...patch };
  const seq = (filterSeq.get(id) ?? 0) + 1;
  filterSeq.set(id, seq);
  useCustomizerStore.getState().updateDecal(id, { filters: next });
  try {
    const raster = await renderFilteredSource({ ...decal, filters: next });
    if (filterSeq.get(id) !== seq) return;
    const latest = useCustomizerStore.getState().decals.find((d) => d.id === id);
    if (!latest) return;
    useCustomizerStore.getState().updateDecal(
      id,
      {
        imageDataUrl: raster.imageDataUrl,
        pixelWidth: raster.width,
        pixelHeight: raster.height,
      },
      { history: `filters:${id}` }
    );
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not apply that filter.");
  }
}

/** Clear all filters and tone changes on a layer. */
export async function resetDecalFilters(id: string): Promise<void> {
  await setDecalFilters(id, DEFAULT_FILTERS);
}

// ─── Placement presets ────────────────────────────────────────────────────────

/** Move a layer to one of the quick print positions and show that side. */
export function placeOnZone(id: string, presetId: string): void {
  const preset = POSITION_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  const st = useCustomizerStore.getState();
  st.updateDecal(
    id,
    { placement: preset.placement, positionU: preset.u, positionV: preset.v },
    { history: `zone:${id}:${preset.id}:${Date.now()}` }
  );
  focusPlacement(preset.placement);
}

// ─── Templates ────────────────────────────────────────────────────────────────

export async function applyTemplate(templateId: string): Promise<boolean> {
  const tpl = templateById(templateId);
  if (!tpl) return false;
  const decals: Decal[] = [];
  try {
    for (const item of tpl.items) {
      if (item.kind === "text") {
        const props = defaultTextProps({
          color: defaultInkFor(tpl.garmentColor),
          ...item.text,
        });
        const raster = await renderTextArtwork(props);
        const scale = clampDecalScale(item.scale, raster.aspect, item.placement);
        const pos = clampDecalUV(item.u, item.v, scale, raster.aspect, item.placement);
        props.fontSize = fontSizeFromScale(scale);
        decals.push({
          id: newId(),
          name: autoTextName(props.text),
          kind: "text",
          imageDataUrl: raster.imageDataUrl,
          ...baseDecalFields(raster.aspect, item.placement),
          scale,
          positionU: pos.u,
          positionV: pos.v,
          rotation: item.rotation ?? 0,
          pixelWidth: raster.width,
          pixelHeight: raster.height,
          vector: true,
          text: props,
        });
      } else {
        const g = graphicById(item.graphicId);
        if (!g) continue;
        const raster = await rasterizeSvg(g.svg, { color: item.color });
        const scale = clampDecalScale(item.scale, raster.aspect, item.placement);
        const pos = clampDecalUV(item.u, item.v, scale, raster.aspect, item.placement);
        decals.push({
          id: newId(),
          name: item.name ?? g.name,
          kind: "graphic",
          imageDataUrl: raster.imageDataUrl,
          ...baseDecalFields(raster.aspect, item.placement),
          scale,
          positionU: pos.u,
          positionV: pos.v,
          rotation: item.rotation ?? 0,
          pixelWidth: raster.width,
          pixelHeight: raster.height,
          vector: true,
          color: item.color,
          graphicId: g.id,
          svgMarkup: g.svg,
        });
      }
    }
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not apply that template.");
    return false;
  }

  const st = useCustomizerStore.getState();
  st.applyDesign({
    activeGarment: st.activeGarment,
    activeFabric: st.activeFabric,
    color: tpl.garmentColor,
    decals,
  });
  st.requestView("front");
  st.notify(`${tpl.name} template applied — every layer is editable. Undo restores your last design.`);
  return true;
}
