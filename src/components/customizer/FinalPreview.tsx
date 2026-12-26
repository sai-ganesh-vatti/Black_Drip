"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Layers, Maximize, RotateCcw, Save } from "lucide-react";
import { StudioChrome } from "./StudioChrome";
import { StudioViewport } from "./StudioViewport";
import { ExportPanel } from "./ExportPanel";
import { useCustomizerStore } from "@/store/customizerStore";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { colorLabel } from "@/lib/palette";
import { PRINT_W_CM, PRINT_H_CM } from "@/lib/printSpec";

/**
 * Final 3D Preview & Export — garment info and preview controls on the left,
 * the live garment in the middle, print export on the right.
 */
export function FinalPreview() {
  const projectName = useCustomizerStore((s) => s.projectName);
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const color = useCustomizerStore((s) => s.color);
  const facing = useCustomizerStore((s) => s.facing);
  const decalCount = useCustomizerStore((s) => s.decals.length);
  const requestView = useCustomizerStore((s) => s.requestView);
  const setSection = useCustomizerStore((s) => s.setSection);

  const [showGuide, setShowGuide] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  const preset = FABRIC_PRESETS[fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const center = (
    <span className="cx-chip cx-chip--mono cx-chip--project">
      {projectName || "Untitled"} · 300 DPI READY
    </span>
  );

  const right = (
    <>
      <button
        type="button"
        className="cx-topbtn"
        onClick={() => requestView("reset")}
      >
        <RotateCcw size={15} aria-hidden="true" />
        Reset Camera
      </button>
      <button type="button" className="cx-topbtn" onClick={toggleFullscreen}>
        <Maximize size={15} aria-hidden="true" />
        Fullscreen
      </button>
    </>
  );

  return (
    <StudioChrome title="Final 3D Preview & Export" center={center} right={right}>
      <div className="cx-final" aria-label="Final 3D Preview and Export">
        <aside className="cx-final__info" aria-label="Garment information and preview controls">
          <div className="cx-final__infocard">
            <div className="cx-final__cardhead">
              <span>Garment Information</span>
              <span className="cx-badge">{preset.label}</span>
            </div>
            <dl className="cx-specs">
              <div>
                <dt>Design Name</dt>
                <dd>{projectName || "Untitled"}</dd>
              </div>
              <div>
                <dt>Garment Type</dt>
                <dd>{GARMENT_LABELS[garment] ?? "Oversized Tee"}</dd>
              </div>
              <div>
                <dt>Fabric</dt>
                <dd>{preset.label}</dd>
              </div>
              <div>
                <dt>Colour</dt>
                <dd className="cx-specs__color">
                  <i style={{ backgroundColor: color }} aria-hidden="true" />
                  {colorLabel(color)}
                </dd>
              </div>
              <div>
                <dt>Print Area</dt>
                <dd>
                  {PRINT_W_CM} × {PRINT_H_CM} cm
                </dd>
              </div>
              <div>
                <dt>Layers</dt>
                <dd>{decalCount}</dd>
              </div>
            </dl>
          </div>

          <div className="cx-final__infocard">
            <div className="cx-final__cardhead">
              <span>Preview Controls</span>
            </div>
            <div className="cx-final__ctrl">
              <span className="cx-final__ctrl-label">Camera Angle</span>
              <div className="cx-segmented" role="group" aria-label="Camera angle">
                {(
                  [
                    ["front", "Front"],
                    ["back", "Back"],
                    ["side", "Side"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`cx-segbtn${facing === id ? " is-active" : ""}`}
                    aria-pressed={facing === id}
                    onClick={() => requestView(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="cx-final__ctrl">
              <span className="cx-final__ctrl-label">Zoom</span>
              <div className="cx-segmented" role="group" aria-label="Zoom">
                <button type="button" className="cx-segbtn" onClick={() => requestView("zoom-out")}>
                  −
                </button>
                <button type="button" className="cx-segbtn" onClick={() => requestView("zoom-in")}>
                  +
                </button>
              </div>
            </div>
            <label className="cx-check">
              <input
                type="checkbox"
                checked={showGuide}
                onChange={(e) => setShowGuide(e.target.checked)}
              />
              <span>Show Print Area Guide</span>
            </label>
          </div>
        </aside>

        <div className="cx-final__stage" ref={stageRef}>
          <StudioViewport showGuide={showGuide} />
        </div>

        <aside className="cx-final__panel" aria-label="Export">
          <ExportPanel />
        </aside>
      </div>

      <footer className="cx-finalbar" aria-label="Preview actions">
        <button type="button" className="cx-linkbtn" onClick={() => setSection("studio")}>
          <ArrowLeft size={14} aria-hidden="true" />
          Back to Editor
        </button>
        <button type="button" className="cx-linkbtn" onClick={() => setSection("layers")}>
          <Layers size={14} aria-hidden="true" />
          Layers
        </button>
        <span className="cx-finalbar__status">
          {decalCount} {decalCount === 1 ? "layer" : "layers"} · 300 DPI ready
        </span>
        <button
          type="button"
          className="cx-topbtn"
          onClick={() => useCustomizerStore.getState().saveDesign()}
        >
          <Save size={15} aria-hidden="true" />
          Save Design
        </button>
        <button
          type="button"
          className="cx-topbtn cx-topbtn--primary"
          onClick={() => useCustomizerStore.getState().triggerExport()}
        >
          Export Files
        </button>
      </footer>
    </StudioChrome>
  );
}
