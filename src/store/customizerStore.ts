import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type {
  ActiveView,
  CustomizerState,
  Decal,
  FabricId,
  Facing,
  GarmentType,
  PanelTab,
  SavedDesign,
  ViewCommand,
  ViewRequest,
} from "@/types/customizer";
import { clampDecalScale, clampDecalUV } from "@/lib/printSpec";

/**
 * Black Drip Customizer Store
 *
 * Uses `subscribeWithSelector` so the R3F canvas can subscribe to
 * individual slices (e.g. color, fabric) without triggering full re-renders.
 *
 * Usage:
 *   const color = useCustomizerStore((s) => s.color);
 *   const setColor = useCustomizerStore((s) => s.setColor);
 */

let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let viewNonce = 0;

/** Re-clamp a decal so it always stays a valid, in-bounds design item. */
function normalizeDecal(d: Decal): Decal {
  const scale = clampDecalScale(d.scale, d.aspect);
  const pos = clampDecalUV(d.positionU, d.positionV, scale, d.aspect);
  return { ...d, scale, positionU: pos.u, positionV: pos.v };
}

const VIEW_COMMANDS: ViewCommand[] = [
  "front",
  "back",
  "side",
  "reset",
  "zoom-in",
  "zoom-out",
  "360",
];

export const useCustomizerStore = create<CustomizerState>()(
  subscribeWithSelector((set, get) => ({
    // ── Garment ────────────────────────────────────────────────────────────────
    activeGarment: "tshirt" as GarmentType,
    setActiveGarment: (g) => set({ activeGarment: g }),

    // ── Fabric ─────────────────────────────────────────────────────────────────
    activeFabric: "heavyweight-cotton" as FabricId,
    setActiveFabric: (f) => set({ activeFabric: f }),

    // ── Color ──────────────────────────────────────────────────────────────────
    color: "#1A1A1A",
    setColor: (hex) => set({ color: hex }),

    // ── Decals ─────────────────────────────────────────────────────────────────
    decals: [],
    addDecal: (d) =>
      set((s) => ({
        decals: [...s.decals, normalizeDecal(d)],
        selectedDecalId: d.id,
      })),
    removeDecal: (id) =>
      set((s) => ({
        decals: s.decals.filter((d) => d.id !== id),
        selectedDecalId: s.selectedDecalId === id ? null : s.selectedDecalId,
      })),
    updateDecal: (id, patch) =>
      set((s) => ({
        decals: s.decals.map((d) =>
          d.id === id ? normalizeDecal({ ...d, ...patch }) : d
        ),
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
    activeTab: "artwork" as PanelTab,
    setActiveTab: (tab) => set({ activeTab: tab }),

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
        lastSavedAt: saved.savedAt,
      }),
    snapshotDesign: () => {
      const s = get();
      const saved: SavedDesign = {
        version: 1,
        activeGarment: s.activeGarment,
        activeFabric: s.activeFabric,
        color: s.color,
        decals: s.decals,
        savedAt: Date.now(),
      };
      return saved;
    },

    // ── Export ─────────────────────────────────────────────────────────────────
    exportTriggered: false,
    triggerExport: () => set({ exportTriggered: true }),
    resetExport: () => set({ exportTriggered: false }),
  }))
);
