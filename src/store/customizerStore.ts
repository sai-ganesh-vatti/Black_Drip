import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type {
  ActiveView,
  CustomizerState,
  Decal,
  DesignSnapshot,
  FabricId,
  Facing,
  GarmentType,
  HistoryEntry,
  LeftTab,
  SavedDesign,
  StudioSection,
  StudioTool,
  UpdateDecalOptions,
  ViewCommand,
  ViewRequest,
} from "@/types/customizer";
import { clampDecalScale, clampDecalUV } from "@/lib/printSpec";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { normalizeHex } from "@/lib/palette";
import {
  loadSavedDesigns,
  saveDesignToStorage,
  saveSavedDesigns,
} from "@/lib/savedDesign";

/**
 * Black Drip Customizer Store
 *
 * Uses `subscribeWithSelector` so the R3F canvas can subscribe to
 * individual slices (e.g. color, fabric) without triggering full re-renders.
 * Every design change goes through a small undo / redo history.
 */

let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let viewNonce = 0;
let idSeq = 0;

const MAX_HISTORY = 40;
const COALESCE_MS = 1200;

function newId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to a timestamp id
  }
  idSeq += 1;
  return `decal-${Date.now().toString(36)}-${idSeq.toString(36)}`;
}

/** Re-clamp a decal so it always stays a valid, in-bounds design item. */
function normalizeDecal(d: Decal): Decal {
  const scale = clampDecalScale(d.scale, d.aspect, d.placement);
  const pos = clampDecalUV(d.positionU, d.positionV, scale, d.aspect, d.placement);
  return { ...d, scale, positionU: pos.u, positionV: pos.v };
}

function snapshotOf(s: CustomizerState): DesignSnapshot {
  return {
    activeGarment: s.activeGarment,
    activeFabric: s.activeFabric,
    color: s.color,
    decals: s.decals,
  };
}

/**
 * Build the next undo stack. Repeated edits with the same key inside the
 * coalesce window share one undo step (slider drags, typing, colour scrubbing).
 */
function pushPast(s: CustomizerState, key?: string): HistoryEntry[] {
  const now = Date.now();
  const past = s.past;
  const last = past[past.length - 1];
  if (key && last && last.key === key && now - last.at < COALESCE_MS) {
    return [...past.slice(0, -1), { ...last, at: now }];
  }
  const next = [...past, { snapshot: snapshotOf(s), key, at: now }];
  if (next.length > MAX_HISTORY) next.shift();
  return next;
}

const GEOMETRY_KEYS: Array<keyof Decal> = [
  "positionU",
  "positionV",
  "scale",
  "rotation",
  "placement",
  "imageDataUrl",
  "text",
  "flipH",
  "flipV",
  "color",
  "aspect",
  "svgMarkup",
];

const VIEW_COMMANDS: ViewCommand[] = [
  "front",
  "back",
  "side",
  "left",
  "reset",
  "zoom-in",
  "zoom-out",
  "360",
];

export const useCustomizerStore = create<CustomizerState>()(
  subscribeWithSelector((set, get) => ({
    // ── Garment ────────────────────────────────────────────────────────────────
    activeGarment: "tshirt" as GarmentType,
    setActiveGarment: (g) =>
      set((s) => {
        if (s.activeGarment === g) return {};
        return { activeGarment: g, past: pushPast(s, "garment"), future: [] };
      }),

    // ── Fabric ─────────────────────────────────────────────────────────────────
    activeFabric: "heavyweight-cotton" as FabricId,
    setActiveFabric: (f) =>
      set((s) => {
        if (s.activeFabric === f) return {};
        return { activeFabric: f, past: pushPast(s, "fabric"), future: [] };
      }),
    applyFabric: (f) =>
      set((s) => {
        const preset = FABRIC_PRESETS[f];
        if (!preset) return {};
        if (s.activeFabric === f && s.color === preset.defaultColor) return {};
        return {
          activeFabric: f,
          color: preset.defaultColor,
          past: pushPast(s, "fabric"),
          future: [],
        };
      }),

    // ── Color ──────────────────────────────────────────────────────────────────
    color: "#1A1A1A",
    setColor: (hex) =>
      set((s) => {
        const norm = normalizeHex(hex);
        if (!norm || norm === s.color) return {};
        return { color: norm, past: pushPast(s, "garment-color"), future: [] };
      }),
    customColors: [],
    addCustomColor: (hex) =>
      set((s) => {
        const norm = normalizeHex(hex);
        if (!norm) return {};
        if (s.customColors.includes(norm)) return {};
        return { customColors: [norm, ...s.customColors].slice(0, 12) };
      }),

    // ── Decals ─────────────────────────────────────────────────────────────────
    decals: [],
    addDecal: (d) =>
      set((s) => ({
        decals: [...s.decals, normalizeDecal(d)],
        selectedDecalId: d.id,
        past: pushPast(s, `add:${d.id}`),
        future: [],
      })),
    removeDecal: (id) =>
      set((s) => {
        if (!s.decals.some((d) => d.id === id)) return {};
        return {
          decals: s.decals.filter((d) => d.id !== id),
          selectedDecalId: s.selectedDecalId === id ? null : s.selectedDecalId,
          past: pushPast(s, `remove:${id}`),
          future: [],
        };
      }),
    updateDecal: (id, patch, opts?: UpdateDecalOptions) => {
      const s = get();
      const cur = s.decals.find((d) => d.id === id);
      if (!cur) return;
      // A locked layer only accepts unlock, rename and visibility changes.
      const touchesGeometry = GEOMETRY_KEYS.some(
        (k) => k in patch && (patch as Record<string, unknown>)[k] !== undefined
      );
      if (cur.locked && touchesGeometry) return;

      const next = normalizeDecal({ ...cur, ...patch });
      const historyOpt = opts?.history;
      let past = s.past;
      if (historyOpt !== false) {
        const key =
          typeof historyOpt === "string"
            ? historyOpt
            : `decal:${id}:${Object.keys(patch).sort().join(",")}`;
        past = pushPast(s, key);
      }
      set({
        decals: s.decals.map((d) => (d.id === id ? next : d)),
        past,
        future: [],
      });
    },
    duplicateDecal: (id) =>
      set((s) => {
        const idx = s.decals.findIndex((d) => d.id === id);
        if (idx < 0) return {};
        const src = s.decals[idx];
        const copy: Decal = normalizeDecal({
          ...src,
          id: newId(),
          name: `${src.name} copy`.slice(0, 34),
          locked: false,
          positionU: Math.min(1, src.positionU + 0.06),
          positionV: Math.min(1, src.positionV - 0.06),
        });
        const decals = [...s.decals.slice(0, idx + 1), copy, ...s.decals.slice(idx + 1)];
        return {
          decals,
          selectedDecalId: copy.id,
          past: pushPast(s, `dup:${copy.id}`),
          future: [],
        };
      }),
    moveLayer: (id, dir) =>
      set((s) => {
        const idx = s.decals.findIndex((d) => d.id === id);
        if (idx < 0) return {};
        const target = dir === "up" ? idx + 1 : idx - 1;
        if (target < 0 || target >= s.decals.length) return {};
        const decals = [...s.decals];
        [decals[idx], decals[target]] = [decals[target], decals[idx]];
        return {
          decals,
          past: pushPast(s, `order:${id}:${target}`),
          future: [],
        };
      }),
    toggleVisible: (id) =>
      set((s) => {
        const cur = s.decals.find((d) => d.id === id);
        if (!cur) return {};
        return {
          decals: s.decals.map((d) => (d.id === id ? { ...d, visible: !d.visible } : d)),
          past: pushPast(s, `visible:${id}`),
          future: [],
        };
      }),
    toggleLock: (id) =>
      set((s) => {
        const cur = s.decals.find((d) => d.id === id);
        if (!cur) return {};
        return {
          decals: s.decals.map((d) => (d.id === id ? { ...d, locked: !d.locked } : d)),
          past: pushPast(s, `lock:${id}`),
          future: [],
        };
      }),

    // ── History ────────────────────────────────────────────────────────────────
    past: [],
    future: [],
    checkpoint: (key) => {
      const s = get();
      const unique = key ? `${key}:${Date.now()}:${Math.random()}` : undefined;
      set({ past: pushPast(s, unique), future: [] });
    },
    undo: () =>
      set((s) => {
        if (s.past.length === 0) return {};
        const entry = s.past[s.past.length - 1];
        const future = [...s.future, { snapshot: snapshotOf(s), at: Date.now() }].slice(-MAX_HISTORY);
        const snap = entry.snapshot;
        const keepSelection = snap.decals.some((d) => d.id === s.selectedDecalId);
        return {
          ...snap,
          decals: snap.decals,
          selectedDecalId: keepSelection ? s.selectedDecalId : null,
          past: s.past.slice(0, -1),
          future,
        };
      }),
    redo: () =>
      set((s) => {
        if (s.future.length === 0) return {};
        const entry = s.future[s.future.length - 1];
        const past = pushPast(s, undefined);
        const snap = entry.snapshot;
        const keepSelection = snap.decals.some((d) => d.id === s.selectedDecalId);
        return {
          ...snap,
          decals: snap.decals,
          selectedDecalId: keepSelection ? s.selectedDecalId : null,
          past,
          future: s.future.slice(0, -1),
        };
      }),
    resetDesign: () =>
      set((s) => {
        const base = FABRIC_PRESETS["heavyweight-cotton"];
        return {
          activeGarment: "tshirt" as GarmentType,
          activeFabric: "heavyweight-cotton" as FabricId,
          color: base.defaultColor,
          decals: [],
          selectedDecalId: null,
          past: pushPast(s, undefined),
          future: [],
        };
      }),
    clearArtwork: () =>
      set((s) => {
        if (s.decals.length === 0) return {};
        return {
          decals: [],
          selectedDecalId: null,
          past: pushPast(s, undefined),
          future: [],
        };
      }),
    applyDesign: (design) =>
      set((s) => ({
        activeGarment: design.activeGarment,
        activeFabric: design.activeFabric,
        color: design.color,
        decals: design.decals.map(normalizeDecal),
        selectedDecalId: null,
        draggingDecal: false,
        past: pushPast(s, undefined),
        future: [],
      })),

    // ── Selection & direct manipulation ────────────────────────────────────────
    selectedDecalId: null,
    selectDecal: (id) => set({ selectedDecalId: id }),
    draggingDecal: false,
    setDraggingDecal: (v) => set({ draggingDecal: v }),

    // ── Camera ─────────────────────────────────────────────────────────────────
    viewRequest: { command: "front" as ViewCommand, nonce: 0 } as ViewRequest,
    requestView: (command) => {
      if (!VIEW_COMMANDS.includes(command)) return;
      if (command === "360") {
        const next = !get().autoRotate;
        set({ autoRotate: next, activeView: (next ? "360" : get().facing) as ActiveView });
        return;
      }
      viewNonce += 1;
      set({ viewRequest: { command, nonce: viewNonce } as ViewRequest });
    },
    autoRotate: false,
    setAutoRotate: (v) =>
      set({ autoRotate: v, activeView: (v ? "360" : get().facing) as ActiveView }),
    activeView: "front" as ActiveView,
    setActiveView: (v) => {
      if (get().activeView !== v) set({ activeView: v });
    },
    facing: "front" as Facing,
    setFacing: (f) => {
      if (get().facing !== f) set({ facing: f });
    },

    // ── Presentation ───────────────────────────────────────────────────────────
    showcase: false,
    setShowcase: (v) => {
      if (v) {
        viewNonce += 1;
        set({
          showcase: true,
          autoRotate: true,
          activeView: "360" as ActiveView,
          selectedDecalId: null,
          draggingDecal: false,
          viewRequest: { command: "front", nonce: viewNonce } as ViewRequest,
        });
      } else {
        set({
          showcase: false,
          autoRotate: false,
          activeView: get().facing as ActiveView,
        });
      }
    },

    // ── Panel UI ───────────────────────────────────────────────────────────────
    leftTab: "add" as LeftTab,
    setLeftTab: (tab) => set({ leftTab: tab }),

    // ── Studio shell navigation ────────────────────────────────────────────────
    section: "studio" as StudioSection,
    setSection: (section) => set({ section }),
    tool: "graphics" as StudioTool,
    setTool: (tool) => set({ tool }),
    projectName: "FW26_Obsidian_Tee_v3",
    setProjectName: (projectName) =>
      set({ projectName: projectName.slice(0, 48) }),

    // ── Feedback ───────────────────────────────────────────────────────────────
    toast: null,
    notify: (message) => {
      toastSeq += 1;
      const id = toastSeq;
      set({ toast: { id, message } });
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null });
      }, 3400);
    },
    dismissToast: () => set({ toast: null }),

    // ── Persistence ────────────────────────────────────────────────────────────
    lastSavedAt: null,
    restoreDesign: (saved) =>
      set({
        activeGarment: saved.activeGarment,
        activeFabric: saved.activeFabric,
        color: saved.color,
        decals: saved.decals.map(normalizeDecal),
        selectedDecalId: null,
        draggingDecal: false,
        lastSavedAt: saved.savedAt,
        past: [],
        future: [],
      }),
    snapshotDesign: () => {
      const s = get();
      const saved: SavedDesign = {
        version: 2,
        activeGarment: s.activeGarment,
        activeFabric: s.activeFabric,
        color: s.color,
        decals: s.decals,
        savedAt: Date.now(),
      };
      return saved;
    },
    saveDesign: () => {
      const s = get();
      const design = s.snapshotDesign();
      const ok = saveDesignToStorage(design);
      if (!ok) {
        s.notify("Could not save — browser storage is full or blocked.");
        return false;
      }
      set({ lastSavedAt: design.savedAt });
      s.notify("Design saved to this device.");
      return true;
    },
    savedDesigns: [],
    refreshSavedDesigns: () => set({ savedDesigns: loadSavedDesigns() }),
    duplicateDesign: () => {
      const s = get();
      const base = s.snapshotDesign();
      const list = loadSavedDesigns();
      const copy: SavedDesign = {
        ...base,
        name: `Design copy ${list.length + 1}`,
        savedAt: Date.now(),
      };
      const next = [copy, ...list].slice(0, 20);
      if (!saveSavedDesigns(next)) {
        s.notify("Could not save the copy — browser storage is full.");
        return;
      }
      set({ savedDesigns: next, leftTab: "designs" });
      s.notify("Design copy saved. Open it from the Designs tab.");
    },
    openSavedDesign: (savedAt) => {
      const s = get();
      const saved =
        s.savedDesigns.find((d) => d.savedAt === savedAt) ??
        loadSavedDesigns().find((d) => d.savedAt === savedAt);
      if (!saved) {
        s.notify("That saved design could not be found.");
        return;
      }
      get().restoreDesign(saved);
      s.notify(`Loaded ${saved.name ?? "saved design"}.`);
    },
    deleteSavedDesign: (savedAt) => {
      const s = get();
      const next = (s.savedDesigns.length ? s.savedDesigns : loadSavedDesigns()).filter(
        (d) => d.savedAt !== savedAt
      );
      if (!saveSavedDesigns(next)) {
        s.notify("Could not update saved designs.");
        return;
      }
      set({ savedDesigns: next });
      s.notify("Saved design deleted.");
    },

    // ── Export ─────────────────────────────────────────────────────────────────
    exportTriggered: false,
    triggerExport: () => set({ exportTriggered: true }),
    resetExport: () => set({ exportTriggered: false }),
  }))
);
