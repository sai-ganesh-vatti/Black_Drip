// ─── Fabric Types ─────────────────────────────────────────────────────────────

export type FabricId = "heavyweight-cotton" | "raw-denim";

export type FabricWeave = "jersey" | "twill";

export interface FabricPreset {
  id: FabricId;
  label: string;
  /** Short description shown in UI */
  description: string;
  /** PBR material params */
  roughness: number;
  metalness: number;
  /** 0–1: how much the normal map shows weave detail */
  normalScale: number;
  /** Repeats of the texture tile across the UV */
  textureRepeat: number;
  /** Base tint applied when no user color is set */
  defaultColor: string;
  /** Fabric sheen (MeshPhysicalMaterial) — gives cloth its soft rim light */
  sheen: number;
  /** Which procedural weave the fabric uses */
  weave: FabricWeave;
}

// ─── Garment Types ────────────────────────────────────────────────────────────

export type GarmentType = "tshirt" | "hoodie" | "bomber";

export interface GarmentVariant {
  id: GarmentType;
  label: string;
  modelPath: string;
}

// ─── Decal / Print Types ──────────────────────────────────────────────────────

export type DecalSide = "front" | "back";

export type DecalKind = "image" | "text";

export interface Decal {
  id: string;
  /** Human readable label shown in the layers list */
  name: string;
  kind: DecalKind;
  /** Rasterised artwork (PNG data URL) applied to the garment */
  imageDataUrl: string;
  /** Normalized print-area position [0,1] — 0.5 is the centre of the print zone */
  positionU: number;
  positionV: number;
  /** 1 = BASE_ARTWORK_CM wide */
  scale: number;
  /** Rotation in degrees, counter-clockwise as seen on that side of the garment */
  rotation: number;
  /** Which face of the garment carries the artwork */
  side: DecalSide;
  /** Raster height / width — keeps the artwork undistorted */
  aspect: number;
}

// ─── View / UI Types ──────────────────────────────────────────────────────────

export type ViewCommand =
  | "front"
  | "back"
  | "side"
  | "reset"
  | "zoom-in"
  | "zoom-out"
  | "360";

export type ActiveView = "front" | "back" | "side" | "360" | "free";

export type Facing = "front" | "back" | "side";

export type PanelTab = "artwork" | "garment";

export interface ToastMessage {
  id: number;
  message: string;
}

export interface ViewRequest {
  command: ViewCommand;
  nonce: number;
}

// ─── Persistence ──────────────────────────────────────────────────────────────

export interface SavedDesign {
  version: 1;
  activeGarment: GarmentType;
  activeFabric: FabricId;
  color: string;
  decals: Decal[];
  savedAt: number;
}

// ─── Customizer Store State ───────────────────────────────────────────────────

export interface CustomizerState {
  // Garment
  activeGarment: GarmentType;
  setActiveGarment: (g: GarmentType) => void;

  // Fabric
  activeFabric: FabricId;
  setActiveFabric: (f: FabricId) => void;

  // Color
  color: string; // hex
  setColor: (hex: string) => void;

  // Decals
  decals: Decal[];
  addDecal: (d: Decal) => void;
  removeDecal: (id: string) => void;
  updateDecal: (id: string, patch: Partial<Omit<Decal, "id">>) => void;

  // Selection & direct manipulation
  selectedDecalId: string | null;
  selectDecal: (id: string | null) => void;
  draggingDecal: boolean;
  setDraggingDecal: (v: boolean) => void;

  // Camera
  viewRequest: ViewRequest;
  requestView: (command: ViewCommand) => void;
  autoRotate: boolean;
  setAutoRotate: (v: boolean) => void;
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  facing: Facing;
  setFacing: (f: Facing) => void;

  // Presentation
  showcase: boolean;
  setShowcase: (v: boolean) => void;

  // Panel UI
  activeTab: PanelTab;
  setActiveTab: (tab: PanelTab) => void;

  // Feedback
  toast: ToastMessage | null;
  notify: (message: string) => void;
  dismissToast: () => void;

  // Persistence
  lastSavedAt: number | null;
  restoreDesign: (saved: SavedDesign) => void;
  snapshotDesign: () => SavedDesign;

  // Export
  exportTriggered: boolean;
  triggerExport: () => void;
  resetExport: () => void;
}
