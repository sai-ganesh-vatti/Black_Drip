"use client";

import dynamic from "next/dynamic";
import { Suspense, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { PreviewToolbar } from "@/components/customizer/PreviewToolbar";
import { useCustomizerStore } from "@/store/customizerStore";
import { addArtworkFromFiles } from "@/lib/decalActions";
import { isSupportedArtworkFile } from "@/lib/artwork";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { colorLabel } from "@/lib/palette";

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

/**
 * Live 3D garment viewport shared by the 3D Studio section and the final
 * preview. Handles drag & drop artwork, camera toolbar, facing label and the
 * presentation caption.
 */
export function StudioViewport({ showGuide = false }: { showGuide?: boolean }) {
  const showcase = useCustomizerStore((s) => s.showcase);
  const setShowcase = useCustomizerStore((s) => s.setShowcase);
  const facing = useCustomizerStore((s) => s.facing);
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const color = useCustomizerStore((s) => s.color);

  const [dragActive, setDragActive] = useState(false);
  const dragDepth = useRef(0);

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
  const sideLabel = facing === "back" ? "back" : facing === "side" ? "sleeve" : "front";

  return (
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

      {showGuide && (
        <div className="cx-zoneguide" aria-hidden="true">
          <span className="cx-zoneguide__label">30 × 40 cm · PRINT ZONE</span>
          <span className="cx-zoneguide__handle cx-zoneguide__handle--tl" />
          <span className="cx-zoneguide__handle cx-zoneguide__handle--tr" />
          <span className="cx-zoneguide__handle cx-zoneguide__handle--bl" />
          <span className="cx-zoneguide__handle cx-zoneguide__handle--br" />
          <span className="cx-zoneguide__handle cx-zoneguide__handle--tc" />
        </div>
      )}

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

      {showcase && (
        <div className="cx-caption">
          <span className="cx-caption__brand">Black Drip</span>
          <span className="cx-caption__line">
            {GARMENT_LABELS[garment] ?? "Oversized Tee"} — {preset.label} ·{" "}
            {colorLabel(color)}
          </span>
        </div>
      )}

      {dragActive && (
        <div className="cx-drop" aria-hidden="true">
          <div className="cx-drop__inner">
            <ImagePlus size={26} />
            <span>Drop to place on the {sideLabel}</span>
            <small>PNG · JPG · SVG</small>
          </div>
        </div>
      )}
    </section>
  );
}
