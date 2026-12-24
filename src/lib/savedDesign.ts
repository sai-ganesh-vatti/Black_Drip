import type { Decal, FabricId, GarmentType, SavedDesign } from "@/types/customizer";
import { FABRIC_PRESETS } from "./fabrics";

/**
 * Local persistence for "Save Design".
 * Designs are stored on this device only — no account, no server.
 */

const STORAGE_KEY = "black-drip-design-v1";

function isDecal(d: unknown): d is Decal {
  if (!d || typeof d !== "object") return false;
  const x = d as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    typeof x.name === "string" &&
    (x.kind === "image" || x.kind === "text") &&
    typeof x.imageDataUrl === "string" &&
    x.imageDataUrl.startsWith("data:image/") &&
    typeof x.positionU === "number" &&
    typeof x.positionV === "number" &&
    typeof x.scale === "number" &&
    typeof x.rotation === "number" &&
    (x.side === "front" || x.side === "back") &&
    typeof x.aspect === "number" &&
    x.aspect > 0
  );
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
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SavedDesign>;
    if (!data || data.version !== 1) return null;
    if (typeof data.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(data.color)) return null;

    const fabric: FabricId =
      typeof data.activeFabric === "string" && FABRIC_PRESETS[data.activeFabric]
        ? (data.activeFabric as FabricId)
        : "heavyweight-cotton";
    const garment: GarmentType =
      data.activeGarment === "hoodie" || data.activeGarment === "bomber" || data.activeGarment === "tshirt"
        ? data.activeGarment
        : "tshirt";
    const decals = Array.isArray(data.decals) ? data.decals.filter(isDecal) : [];

    return {
      version: 1,
      activeGarment: garment,
      activeFabric: fabric,
      color: data.color,
      decals,
      savedAt: typeof data.savedAt === "number" ? data.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}
