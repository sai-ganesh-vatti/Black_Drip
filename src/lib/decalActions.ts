import { useCustomizerStore } from "@/store/customizerStore";
import type { Decal, DecalKind, DecalSide } from "@/types/customizer";
import { fileToArtwork, renderTextArtwork, type ArtworkRaster } from "./artwork";
import { BASE_ARTWORK_CM, PRINT_H_CM, PRINT_W_CM, clampDecalScale } from "./printSpec";

/** High-level artwork actions shared by the panel, selection bar and drop zone. */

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
  return base.length > 30 ? `${base.slice(0, 28)}…` : base;
}

/** The garment face the user is currently looking at. */
export function activeSide(): DecalSide {
  return useCustomizerStore.getState().facing === "back" ? "back" : "front";
}

/** Pick a starting scale that sits comfortably inside the print zone. */
function fitScale(aspect: number): number {
  const fit = Math.min(
    (PRINT_W_CM * 0.62) / BASE_ARTWORK_CM,
    (PRINT_H_CM * 0.6) / (BASE_ARTWORK_CM * Math.max(aspect, 0.01))
  );
  return clampDecalScale(Math.max(0.5, Math.min(1, fit)), aspect);
}

export function decalFromRaster(
  raster: ArtworkRaster,
  opts: { name: string; kind: DecalKind; side: DecalSide }
): Decal {
  return {
    id: newId(),
    name: opts.name,
    kind: opts.kind,
    imageDataUrl: raster.imageDataUrl,
    positionU: 0.5,
    positionV: 0.5,
    scale: fitScale(raster.aspect),
    rotation: 0,
    side: opts.side,
    aspect: raster.aspect,
  };
}

export async function addArtworkFromFiles(files: File[], side?: DecalSide): Promise<number> {
  let added = 0;
  for (const file of files) {
    try {
      const raster = await fileToArtwork(file);
      const decal = decalFromRaster(raster, {
        name: cleanName(file.name),
        kind: "image",
        side: side ?? activeSide(),
      });
      useCustomizerStore.getState().addDecal(decal);
      added += 1;
    } catch (err) {
      useCustomizerStore
        .getState()
        .notify(err instanceof Error ? err.message : "That file could not be added.");
    }
  }

  if (added > 0) {
    const st = useCustomizerStore.getState();
    st.setActiveTab("artwork");
    if (st.facing === "side") st.requestView(side ?? "front");
    st.notify(
      added === 1
        ? "Artwork added — drag it on the garment to place it."
        : `${added} artworks added — drag them on the garment to place them.`
    );
  }
  return added;
}

export async function addTextDecal(opts: {
  text: string;
  fontId: string;
  color: string;
}): Promise<boolean> {
  try {
    const raster = await renderTextArtwork(opts);
    const decal = decalFromRaster(raster, {
      name: opts.text.trim().slice(0, 28),
      kind: "text",
      side: activeSide(),
    });
    const st = useCustomizerStore.getState();
    st.addDecal(decal);
    st.setActiveTab("artwork");
    if (st.facing === "side") st.requestView("front");
    st.notify("Text added — drag it on the garment to place it.");
    return true;
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "Could not add the text.");
    return false;
  }
}

export async function replaceDecalArtwork(id: string, file: File): Promise<boolean> {
  try {
    const raster = await fileToArtwork(file);
    useCustomizerStore.getState().updateDecal(id, {
      imageDataUrl: raster.imageDataUrl,
      aspect: raster.aspect,
      name: cleanName(file.name),
      kind: "image",
    });
    useCustomizerStore.getState().notify("Artwork replaced.");
    return true;
  } catch (err) {
    useCustomizerStore
      .getState()
      .notify(err instanceof Error ? err.message : "That file could not be used.");
    return false;
  }
}
