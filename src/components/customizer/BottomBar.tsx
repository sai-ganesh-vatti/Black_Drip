"use client";

import {
  CopyPlus,
  Download,
  Eraser,
  Eye,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
} from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { hasPrintableArtwork } from "@/lib/printExport";

/**
 * Bottom action bar: history (undo / redo), design edits (reset, clear,
 * duplicate), save, presentation preview and print-file export.
 */
export function BottomBar() {
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const lastSavedAt = useCustomizerStore((s) => s.lastSavedAt);
  const canUndo = useCustomizerStore((s) => s.past.length > 0);
  const canRedo = useCustomizerStore((s) => s.future.length > 0);
  const decalCount = useCustomizerStore((s) => s.decals.length);
  const canPrint = useCustomizerStore((s) => hasPrintableArtwork(s.decals));
  const canUndoCount = useCustomizerStore((s) => s.past.length);
  const canRedoCount = useCustomizerStore((s) => s.future.length);

  const preset = FABRIC_PRESETS[fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];

  const handleUndo = () => useCustomizerStore.getState().undo();
  const handleRedo = () => useCustomizerStore.getState().redo();

  const handleReset = () => {
    const st = useCustomizerStore.getState();
    st.resetDesign();
    st.notify("Design reset — Undo brings it back.");
  };

  const handleClear = () => {
    const st = useCustomizerStore.getState();
    if (st.decals.length === 0) return;
    st.clearArtwork();
    st.notify("All artwork cleared — Undo brings it back.");
  };

  const handleDuplicate = () => useCustomizerStore.getState().duplicateDesign();
  const handleSave = () => useCustomizerStore.getState().saveDesign();
  const handlePreview = () => useCustomizerStore.getState().setShowcase(true);
  const handlePrint = () => {
    const st = useCustomizerStore.getState();
    if (!hasPrintableArtwork(st.decals)) {
      st.notify("Add visible artwork before generating print files.");
      return;
    }
    st.triggerExport();
  };

  const savedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <footer className="cx-actionbar" aria-label="Design actions">
      <div className="cx-actionbar__meta">
        <span className="cx-actionbar__brand">Black Drip</span>
        <span className="cx-actionbar__div" aria-hidden="true" />
        <span className="cx-actionbar__desc">
          {GARMENT_LABELS[garment] ?? "Oversized Tee"} — {preset.label}
        </span>
        {savedTime && <span className="cx-actionbar__saved">Saved {savedTime}</span>}
      </div>

      <div className="cx-actionbar__actions">
        <div className="cx-actionbar__group" role="group" aria-label="History">
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--icon cx-tip"
            data-tip="Undo"
            aria-label={`Undo${canUndo && canUndoCount ? ` (${canUndoCount})` : ""}`}
            disabled={!canUndo}
            onClick={handleUndo}
          >
            <Undo2 size={15} aria-hidden="true" />
            <span className="cx-btn__label">Undo</span>
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--icon cx-tip"
            data-tip="Redo"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={handleRedo}
          >
            <Redo2 size={15} aria-hidden="true" />
            <span className="cx-btn__label">Redo</span>
          </button>
        </div>

        <span className="cx-actionbar__sep" aria-hidden="true" />

        <div className="cx-actionbar__group" role="group" aria-label="Design edits">
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--icon cx-tip"
            data-tip="Reset design (garment, colour and artwork)"
            aria-label="Reset design"
            onClick={handleReset}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span className="cx-btn__label">Reset</span>
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--icon cx-tip"
            data-tip="Clear all artwork"
            aria-label="Clear artwork"
            disabled={decalCount === 0}
            onClick={handleClear}
          >
            <Eraser size={15} aria-hidden="true" />
            <span className="cx-btn__label">Clear</span>
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--icon cx-tip"
            data-tip="Duplicate design (save a copy in Designs)"
            aria-label="Duplicate design"
            onClick={handleDuplicate}
          >
            <CopyPlus size={15} aria-hidden="true" />
            <span className="cx-btn__label">Duplicate</span>
          </button>
        </div>

        <span className="cx-actionbar__sep" aria-hidden="true" />

        <button type="button" className="cx-btn cx-btn--ghost" onClick={handleSave}>
          <Save size={15} aria-hidden="true" />
          <span className="cx-btn__long">Save Design</span>
          <span className="cx-btn__short">Save</span>
        </button>
        <button type="button" className="cx-btn cx-btn--ghost" onClick={handlePreview}>
          <Eye size={15} aria-hidden="true" />
          <span className="cx-btn__long">Preview Design</span>
          <span className="cx-btn__short">Preview</span>
        </button>
        <button
          type="button"
          className="cx-btn cx-btn--primary"
          disabled={!canPrint}
          title={canPrint ? "Export print-ready PNG, SVG and placement spec" : "Add visible artwork first"}
          onClick={handlePrint}
        >
          <Download size={15} aria-hidden="true" />
          <span className="cx-btn__long">Generate Print File</span>
          <span className="cx-btn__short">Print File</span>
        </button>
      </div>
    </footer>
  );
}
