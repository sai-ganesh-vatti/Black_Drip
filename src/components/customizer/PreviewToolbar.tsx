"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Rotate3d,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import type { ActiveView, ViewCommand } from "@/types/customizer";

const VIEWS: { id: ActiveView; label: string; command: ViewCommand; hot: string }[] = [
  { id: "front", label: "Front", command: "front", hot: "Front view" },
  { id: "back", label: "Back", command: "back", hot: "Back view" },
  { id: "side", label: "Side", command: "side", hot: "Side view — 90°" },
  { id: "360", label: "360°", command: "360", hot: "360° turntable" },
];

/**
 * Floating preview controls in the Stitch layout:
 *  - bottom-left pill: front / back / side / 360° and reset camera
 *  - bottom-right pill: zoom out, zoom in, fullscreen
 */
export function PreviewToolbar() {
  const requestView = useCustomizerStore((s) => s.requestView);
  const activeView = useCustomizerStore((s) => s.activeView);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = document.getElementById("cx-viewport");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (el) await el.requestFullscreen();
    } catch {
      useCustomizerStore
        .getState()
        .notify("Fullscreen is not available in this browser.");
    }
  }, []);

  return (
    <>
      <div className="cx-views" role="group" aria-label="Camera views">
        {VIEWS.map((v) => {
          const active = activeView === v.id;
          return (
            <button
              key={v.id}
              type="button"
              className={`cx-views__btn${active ? " is-active" : ""}`}
              onClick={() => requestView(v.command)}
              aria-pressed={active}
              title={v.hot}
            >
              {v.id === "360" && <Rotate3d size={13} aria-hidden="true" />}
              {v.label}
            </button>
          );
        })}
        <span className="cx-views__sep" aria-hidden="true" />
        <button
          type="button"
          className="cx-views__btn cx-views__btn--icon"
          aria-label="Reset camera"
          title="Reset camera"
          onClick={() => requestView("reset")}
        >
          <RotateCcw size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="cx-rail" role="toolbar" aria-label="Preview controls">
        <button
          type="button"
          className="cx-rail__btn"
          onClick={() => requestView("zoom-out")}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut size={16} />
        </button>
        <button
          type="button"
          className="cx-rail__btn"
          onClick={() => requestView("zoom-in")}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn size={16} />
        </button>
        <span className="cx-rail__sep" aria-hidden="true" />
        <button
          type="button"
          className="cx-rail__btn"
          onClick={() => void toggleFullscreen()}
          aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          aria-pressed={isFullscreen}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </div>
    </>
  );
}
