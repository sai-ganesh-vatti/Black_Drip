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

/** Torso faces of the garment. */
export type DecalSide = "front" | "back";

/** Every printable area of the garment. */
export type DecalPlacement = "front" | "back" | "left-sleeve" | "right-sleeve";

export type DecalKind = "image" | "text" | "graphic";

export type TextAlign = "left" | "center" | "right";

/** Live-editable properties of a text element. */
export interface TextProps {
  text: string;
  fontId: string;
  /** Display size control (10–160). Tied to the physical width via scale. */
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  /** Extra space between letters, px at a 180 px font (0–40). */
  letterSpacing: number;
  align: TextAlign;
  outline: boolean;
  outlineColor: string;
  /** Outline thickness 0–12. */
  outlineWidth: number;
  shadow: boolean;
  shadowColor: string;
  /** Shadow softness 0–30. */
  shadowBlur: number;
  /** Arc bend: -100 (valley) … 0 (straight) … 100 (arch). */
  curve: number;
}

export interface DecalFilters {
  /** 50–150 (%) */
  brightness: number;
  /** 50–150 (%) */
  contrast: number;
  /** 0–200 (%) */
  saturation: number;
  preset: "none" | "grayscale" | "sepia" | "invert";
}

export interface Decal {
  id: string;
  /** Human readable label shown in the layers list */
  name: string;
  kind: DecalKind;
  /** Rasterised artwork (image data URL) applied to the garment */
  imageDataUrl: string;
  /** Printable area the artwork sits on */
  placement: DecalPlacement;
  /** Normalized print-area position [0,1] — 0.5 is the centre of the zone */
  positionU: number;
  positionV: number;
  /** 1 = BASE_ARTWORK_CM wide */
  scale: number;
  /** Rotation in degrees, counter-clockwise as seen on that side of the garment */
  rotation: number;
  /** Layer opacity 0–1 (undefined = 1). */
  opacity?: number;
  /** Colour filter and tone controls (undefined = no filter). */
  filters?: DecalFilters;
  /** Raster height / width — keeps the artwork undistorted */
  aspect: number;
  flipH: boolean;
  flipV: boolean;
  visible: boolean;
  locked: boolean;
  /** Source pixel size of the raster (0 when fully vector). Used for DPI checks. */
  pixelWidth: number;
  pixelHeight: number;
  /** True when the artwork can be re-rendered at any size (text, SVG, library). */
  vector: boolean;
  /** Untinted raster for photos/SVG uploads, kept so the tint can be removed. */
  baseImageDataUrl?: string;
  /** Colour applied to graphics, text or a silhouette tint. */
  color?: string;
  /** Built-in graphic id, when the item comes from the graphics library. */
  graphicId?: string;
  /** Vector markup with `currentColor` for library graphics / uploaded SVG. */
  svgMarkup?: string;
  /** Text properties, for kind === "text". */
  text?: TextProps;
}

// ─── View / UI Types ──────────────────────────────────────────────────────────

export type ViewCommand =
  | "front"
  | "back"
  | "side"
  | "left"
  | "reset"
  | "zoom-in"
  | "zoom-out"
  | "360";

export type ActiveView = "front" | "back" | "side" | "360" | "free";

export type Facing = "front" | "back" | "side";

export type LeftTab = "add" | "templates" | "garment" | "export" | "designs";

/** Top workspace sections from the Black Drip studio shell. */
export type StudioSection =
  | "studio"
  | "graphics"
  | "typography"
  | "templates"
  | "patterns"
  | "layers"
  | "export";

/** Tools in the 3D Studio left rail. */
export type StudioTool =
  | "uploads"
  | "graphics"
  | "text"
  | "elements"
  | "templates"
  | "patterns"
  | "colours"
  | "designs";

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
  version: 2;
  name?: string;
  activeGarment: GarmentType;
  activeFabric: FabricId;
  color: string;
  decals: Decal[];
  savedAt: number;
}

/** Minimal part of the design that undo / redo restores. */
export interface DesignSnapshot {
  activeGarment: GarmentType;
  activeFabric: FabricId;
  color: string;
  decals: Decal[];
}

export interface HistoryEntry {
  snapshot: DesignSnapshot;
  /** Coalescing key — repeated edits with the same key share one undo step. */
  key?: string;
  at: number;
}

// ─── Customizer Store State ───────────────────────────────────────────────────

export interface UpdateDecalOptions {
  /** false = no history step; string = coalesce history steps with this key. */
  history?: boolean | string;
}

export interface CustomizerState {
  // Garment
  activeGarment: GarmentType;
  setActiveGarment: (g: GarmentType) => void;

  // Fabric
  activeFabric: FabricId;
  setActiveFabric: (f: FabricId) => void;
  /** Switch fabric and reset the colour to the fabric default in one undo step. */
  applyFabric: (f: FabricId) => void;

  // Color
  color: string; // hex
  setColor: (hex: string) => void;
  customColors: string[];
  addCustomColor: (hex: string) => void;

  // Decals
  decals: Decal[];
  addDecal: (d: Decal) => void;
  removeDecal: (id: string) => void;
  updateDecal: (id: string, patch: Partial<Omit<Decal, "id">>, opts?: UpdateDecalOptions) => void;
  duplicateDecal: (id: string) => void;
  moveLayer: (id: string, dir: "up" | "down") => void;
  toggleVisible: (id: string) => void;
  toggleLock: (id: string) => void;

  // History
  past: HistoryEntry[];
  future: HistoryEntry[];
  /** Save a restore point now (before a drag / slider gesture). */
  checkpoint: (key?: string) => void;
  undo: () => void;
  redo: () => void;
  resetDesign: () => void;
  clearArtwork: () => void;
  applyDesign: (design: DesignSnapshot) => void;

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
  leftTab: LeftTab;
  setLeftTab: (tab: LeftTab) => void;

  // Studio shell navigation
  section: StudioSection;
  setSection: (section: StudioSection) => void;
  tool: StudioTool;
  setTool: (tool: StudioTool) => void;
  projectName: string;
  setProjectName: (name: string) => void;

  // Feedback
  toast: ToastMessage | null;
  notify: (message: string) => void;
  dismissToast: () => void;

  // Persistence
  lastSavedAt: number | null;
  restoreDesign: (saved: SavedDesign) => void;
  snapshotDesign: () => SavedDesign;
  saveDesign: () => boolean;
  savedDesigns: SavedDesign[];
  refreshSavedDesigns: () => void;
  duplicateDesign: () => void;
  openSavedDesign: (savedAt: number) => void;
  deleteSavedDesign: (savedAt: number) => void;

  // Export
  exportTriggered: boolean;
  triggerExport: () => void;
  resetExport: () => void;
}
