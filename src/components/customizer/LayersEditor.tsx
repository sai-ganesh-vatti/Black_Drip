"use client";

import { AlignCenter, Copy, FlipHorizontal2, Redo2, Trash2, Undo2 } from "lucide-react";
import { StudioChrome } from "./StudioChrome";
import { StudioViewport } from "./StudioViewport";
import { StudioInspector } from "./StudioInspector";
import { useCustomizerStore } from "@/store/customizerStore";

/**
 * Layers & Precision Editor — centre canvas with a centre-axis guide, right
 * column with the compact layer properties, the layer list and the full
 * properties panel.
 */
export function LayersEditor() {
  const decals = useCustomizerStore((s) => s.decals);
  const selectedDecalId = useCustomizerStore((s) => s.selectedDecalId);
  const canUndo = useCustomizerStore((s) => s.past.length > 0);
  const canRedo = useCustomizerStore((s) => s.future.length > 0);
  const selected = decals.find((d) => d.id === selectedDecalId) ?? null;
  const editable = selected && !selected.locked;

  const centre = (
    <div className="cx-toolbar" role="toolbar" aria-label="Layer actions">
      <button
        type="button"
        className="cx-toolbar__btn"
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
        disabled={!canUndo}
        onClick={() => useCustomizerStore.getState().undo()}
      >
        <Undo2 size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="cx-toolbar__btn"
        title="Redo (Ctrl+Shift+Z)"
        aria-label="Redo"
        disabled={!canRedo}
        onClick={() => useCustomizerStore.getState().redo()}
      >
        <Redo2 size={15} aria-hidden="true" />
      </button>
      <span className="cx-toolbar__div" aria-hidden="true" />
      <button
        type="button"
        className="cx-toolbar__btn"
        title="Duplicate selected layer"
        aria-label="Duplicate"
        disabled={!editable}
        onClick={() => selected && useCustomizerStore.getState().duplicateDecal(selected.id)}
      >
        <Copy size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="cx-toolbar__btn"
        title="Centre selected layer on the vertical axis"
        aria-label="Align to centre axis"
        disabled={!editable}
        onClick={() =>
          selected &&
          useCustomizerStore.getState().updateDecal(selected.id, { positionU: 0.5 })
        }
      >
        <AlignCenter size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`cx-toolbar__btn${selected?.flipH ? " is-active" : ""}`}
        title="Flip selected layer horizontally"
        aria-label="Flip horizontal"
        aria-pressed={!!selected?.flipH}
        disabled={!editable}
        onClick={() =>
          selected &&
          useCustomizerStore.getState().updateDecal(selected.id, { flipH: !selected.flipH })
        }
      >
        <FlipHorizontal2 size={15} aria-hidden="true" />
      </button>
      <span className="cx-toolbar__div" aria-hidden="true" />
      <button
        type="button"
        className="cx-toolbar__btn cx-toolbar__btn--danger"
        title="Delete selected layer"
        aria-label="Delete"
        disabled={!editable}
        onClick={() => selected && useCustomizerStore.getState().removeDecal(selected.id)}
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <StudioChrome
      title="Layers & Precision Editor"
      center={centre}
      right={
        <span className="cx-chip cx-chip--mono">
          {decals.length} {decals.length === 1 ? "LAYER" : "LAYERS"}
        </span>
      }
    >
      <div className="cx-editor">
        <div className="cx-editor__main">
          <div className="cx-ruler" aria-hidden="true">
            <span>0 cm</span>
            <span className="cx-ruler__axis">CENTER AXIS (X: 0.0 cm)</span>
            <span>32 cm</span>
          </div>
          <div className="cx-editor__stage">
            <StudioViewport showGuide />
            <span className="cx-axisline" aria-hidden="true" />
          </div>
        </div>
        <StudioInspector />
      </div>
    </StudioChrome>
  );
}
