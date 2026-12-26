"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { FabricPicker } from "@/components/customizer/FabricPicker";
import { ColorPicker } from "@/components/customizer/ColorPicker";
import { PreviewToolbar } from "@/components/customizer/PreviewToolbar";
import { SelectionBar } from "@/components/customizer/SelectionBar";
import { ArtworkPanel } from "@/components/customizer/ArtworkPanel";
import { DesignInfoPanel } from "@/components/customizer/DesignInfoPanel";
import { ActionBar } from "@/components/customizer/ActionBar";
import { Toast } from "@/components/customizer/Toast";
import { useCustomizerStore } from "@/store/customizerStore";
import { loadDesignFromStorage } from "@/lib/savedDesign";
import { getProductById } from "@/lib/products";
import { generatePrintFiles } from "@/lib/printExport";
import { addArtworkFromFiles } from "@/lib/decalActions";
import { isSupportedArtworkFile } from "@/lib/artwork";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { colorLabel } from "@/lib/palette";

/**
 * GarmentCanvas must be dynamically imported with ssr:false
 * because @react-three/fiber references WebGL APIs unavailable in Node.
 */
const GarmentCanvas = dynamic(
  () =>
    import("@/components/customizer/GarmentCanvas").then(
      (m) => m.GarmentCanvas
    ),
  { ssr: false, loading: () => <CanvasLoader /> }
);

function CanvasLoader() {
  return (
    <div className="canvas-loader">
      <span className="canvas-loader__ring" aria-hidden="true" />
      <span className="canvas-loader__text">Preparing studio…</span>
    </div>
  );
}

function hasFiles(e: React.DragEvent): boolean {
  return Array.from(e.dataTransfer?.types ?? []).includes("Files");
}

export function CustomizerPageView() {
  const showcase = useCustomizerStore((s) => s.showcase);
  const setShowcase = useCustomizerStore((s) => s.setShowcase);
  const activeTab = useCustomizerStore((s) => s.activeTab);
  const setActiveTab = useCustomizerStore((s) => s.setActiveTab);
  const facing = useCustomizerStore((s) => s.facing);
  const autoRotate = useCustomizerStore((s) => s.autoRotate);
  const decalCount = useCustomizerStore((s) => s.decals.length);
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const color = useCustomizerStore((s) => s.color);
  const exportTriggered = useCustomizerStore((s) => s.exportTriggered);

  const [dragActive, setDragActive] = useState(false);
  const dragDepth = useRef(0);
  const exportRunning = useRef(false);

  // Lock body scroll and hide marketing chrome only while /customizer is actively shown.
  // Cleanup runs on unmount and when Next.js <Activity> hides the cached route.
  useEffect(() => {
    document.body.classList.add("is-customizer");
    return () => {
      document.body.classList.remove("is-customizer");
    };
  }, []);

  // Restore the last saved design once, on mount, then apply any ?product=<id> selection.
  useEffect(() => {
    const st = useCustomizerStore.getState();
    const saved = loadDesignFromStorage();
    if (saved) st.restoreDesign(saved);

    const params = new URLSearchParams(window.location.search);
    const product = getProductById(params.get("product"));
    if (product?.available) {
      st.setActiveGarment(product.garment);
      st.setActiveFabric(product.fabric);
      st.setColor(product.color);
      st.notify(`Loaded ${product.name}`);
      params.delete("product");
      const next = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${next ? `?${next}` : ""}`
      );
    }
  }, []);

  // Esc exits presentation mode or clears the artwork selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const st = useCustomizerStore.getState();
      if (st.showcase) st.setShowcase(false);
      else if (st.selectedDecalId) st.selectDecal(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Generate print-ready PNGs whenever the store export flag is triggered.
  useEffect(() => {
    if (!exportTriggered || exportRunning.current) return;
    exportRunning.current = true;
    useCustomizerStore.getState().resetExport();

    const run = async () => {
      const st = useCustomizerStore.getState();
      try {
        const results = await generatePrintFiles(st.decals);
        if (results.length === 0) {
          st.notify("Add artwork before generating a print file.");
        } else if (results.length === 1) {
          st.notify(`Print file ready — ${results[0].filename}`);
        } else {
          st.notify("Front and back print files are ready.");
        }
      } catch (err) {
        st.notify(
          err instanceof Error ? err.message : "Could not generate the print file."
        );
      } finally {
        exportRunning.current = false;
      }
    };
    void run();
  }, [exportTriggered]);

  // ── Drag & drop artwork onto the garment ────────────────────────────────────
  const onDragEnter = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current += 1;
    setDragActive(true);
  };
  const onDragOver = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };
  const onDragLeave = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragActive(false);
  };
  const onDrop = (e: React.DragEvent) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files).filter(isSupportedArtworkFile);
    if (files.length === 0) {
      useCustomizerStore.getState().notify("Use a PNG, JPG or SVG file.");
      return;
    }
    void addArtworkFromFiles(files);
  };

  const preset = FABRIC_PRESETS[fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];
  const sideLabel = facing === "back" ? "Back" : "Front";
  const viewLabel =
    facing === "back" ? "Back view" : facing === "side" ? "Side view" : "Front view";

  return (
    <main className={`cx-shell${showcase ? " is-showcase" : ""}`}>
      <div className="cx-body">
        {/* ── 3D viewport ──────────────────────────────────────────────────── */}
        <section
          id="cx-viewport"
          className="cx-viewport"
          aria-label="3D garment preview"
          onDragEnter={onDragEnter}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <Suspense fallback={<CanvasLoader />}>
            <GarmentCanvas />
          </Suspense>
          <div className="cx-vignette" aria-hidden="true" />

          {/* Brand plate */}
          <header className="cx-plate">
            <span className="cx-plate__brand">
              Black Drip<span aria-hidden="true">.</span>
            </span>
            <p className="cx-plate__title">Design Preview</p>
            <p className="cx-plate__hint">
              Drag the garment to rotate · Scroll to zoom
              <br />
              Drag artwork to move · Click artwork to select
            </p>
          </header>

          {/* Facing indicator */}
          <div className="cx-facing" aria-live="polite">
            <span className="cx-facing__dot" aria-hidden="true" />
            <span>{autoRotate ? "360° Turntable" : viewLabel}</span>
          </div>

          {/* Presentation mode top-right control */}
          {showcase && (
            <div className="cx-showcase-cta">
              <span className="cx-showcase-cta__label">Presentation preview</span>
              <button
                type="button"
                className="cx-btn cx-btn--ghost cx-btn--sm"
                onClick={() => setShowcase(false)}
              >
                <X size={14} aria-hidden="true" />
                Exit preview
              </button>
            </div>
          )}

          <PreviewToolbar />
          <SelectionBar />

          {/* Presentation caption */}
          {showcase && (
            <div className="cx-caption">
              <span className="cx-caption__brand">Black Drip</span>
              <span className="cx-caption__line">
                {GARMENT_LABELS[garment] ?? "Oversized Tee"} — {preset.label} ·{" "}
                {colorLabel(color)}
              </span>
            </div>
          )}

          {/* Drop overlay */}
          {dragActive && (
            <div className="cx-drop" aria-hidden="true">
              <div className="cx-drop__inner">
                <ImagePlus size={26} />
                <span>Drop to place on the {sideLabel.toLowerCase()}</span>
                <small>PNG · JPG · SVG</small>
              </div>
            </div>
          )}
        </section>

        {/* ── Control panel ────────────────────────────────────────────────── */}
        <aside className="cx-panel" aria-label="Design controls">
          <div className="cx-panel__scroll">
            <header className="cx-panel-head">
              <span className="label-xs">Black Drip Studio</span>
              <h2 className="cx-panel-head__title">Design Preview</h2>
              <p className="cx-panel-head__sub">
                Configure fabric, colour and artwork on a live 3D garment.
              </p>
            </header>

            <DesignInfoPanel />

            <div className="cx-tabs" role="tablist" aria-label="Customizer sections">
              <button
                type="button"
                role="tab"
                id="cx-tab-artwork"
                aria-selected={activeTab === "artwork"}
                aria-controls="cx-tabpanel"
                className={`cx-tabs__btn${activeTab === "artwork" ? " is-active" : ""}`}
                onClick={() => setActiveTab("artwork")}
              >
                Artwork
                {decalCount > 0 && <span className="cx-tabs__badge">{decalCount}</span>}
              </button>
              <button
                type="button"
                role="tab"
                id="cx-tab-garment"
                aria-selected={activeTab === "garment"}
                aria-controls="cx-tabpanel"
                className={`cx-tabs__btn${activeTab === "garment" ? " is-active" : ""}`}
                onClick={() => setActiveTab("garment")}
              >
                Garment
              </button>
            </div>

            <div
              className="cx-panel__content"
              id="cx-tabpanel"
              role="tabpanel"
              aria-labelledby={activeTab === "artwork" ? "cx-tab-artwork" : "cx-tab-garment"}
            >
              {activeTab === "artwork" ? (
                <ArtworkPanel />
              ) : (
                <div className="cx-garment-tab">
                  <FabricPicker />
                  <hr className="divider" style={{ margin: "1.5rem 0" }} />
                  <ColorPicker />
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <ActionBar />
      <Toast />
    </main>
  );
}
