"use client";

import { useEffect, useState } from "react";
import { useCustomizerStore } from "@/store/customizerStore";
import { PropertiesPanel } from "./PropertiesPanel";
import { LayersPanel } from "./LayersPanel";
import { updateTextDecal } from "@/lib/decalActions";
import {
  PRINT_ZONES,
  clampDecalScale,
  clampDecalUV,
  decalSizeCm,
  decalWidthCm,
  fontSizeFromScale,
  formatCm,
  maxScaleForAspect,
} from "@/lib/printSpec";
import type { Decal } from "@/types/customizer";

/** The print zone is shown as a 300 × 400 px grid in the inspector. */
const ZONE_PX_W = 300;
const ZONE_PX_H = 400;
const PX_PER_CM = ZONE_PX_W / PRINT_ZONES.front.w;
const MIN_SCALE = 0.25;

function pxGeometry(d: Decal) {
  const { w, h } = decalSizeCm(d.scale, d.aspect);
  const W = Math.max(1, Math.round(w * PX_PER_CM));
  const H = Math.max(1, Math.round(h * PX_PER_CM));
  const X = Math.round(d.positionU * ZONE_PX_W - W / 2);
  const Y = Math.round((1 - d.positionV) * ZONE_PX_H - H / 2);
  return { X, Y, W, H };
}

const KIND_LABEL: Record<string, string> = {
  text: "Text",
  graphic: "Graphic",
  image: "Image",
};

/** Pattern layers (tiled SVG overlays) can stretch to the full shirt panel. */
function isPatternDecal(d: Decal): boolean {
  return !!d.svgMarkup && d.svgMarkup.includes("patternUnits");
}

function PxBox({
  label,
  value,
  disabled,
  onCommit,
}: {
  label: string;
  value: number;
  disabled?: boolean;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const n = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(n)) {
      setDraft(String(value));
      return;
    }
    if (n !== value) onCommit(n);
    else setDraft(String(value));
  };

  return (
    <label className="cx-pxbox">
      <span>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        value={draft}
        disabled={disabled}
        aria-label={`${label} in pixels`}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d-]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          } else if (e.key === "Escape") {
            setDraft(String(value));
          }
        }}
      />
      <i>px</i>
    </label>
  );
}

/**
 * Right inspector of the 3D Studio and the Layers editor, in the Stitch
 * layout: compact Properties card (position, size, rotation, opacity), the
 * Layers list, and a collapsed full properties panel for colours and text.
 * Every layer type — text, picture, graphic and pattern — can be resized here.
 */
export function StudioInspector() {
  const decals = useCustomizerStore((s) => s.decals);
  const selectedId = useCustomizerStore((s) => s.selectedDecalId);
  const selected = decals.find((d) => d.id === selectedId) ?? null;
  const editable = !!selected && !selected.locked;
  const geo = selected ? pxGeometry(selected) : null;

  const update = (patch: Partial<Omit<Decal, "id">>, history?: string) => {
    if (!selected) return;
    useCustomizerStore.getState().updateDecal(selected.id, patch, history ? { history } : undefined);
  };

  /** Resize any layer by scale. Text keeps its Font size value in sync. */
  const applyScale = (scaleTarget: number) => {
    if (!selected) return;
    const sc = clampDecalScale(scaleTarget, selected.aspect, selected.placement);
    if (selected.kind === "text" && selected.text) {
      void updateTextDecal(
        selected.id,
        { fontSize: Math.round(fontSizeFromScale(sc) * 100) / 100 },
        `size:${selected.id}`
      );
    } else {
      update({ scale: sc }, `size:${selected.id}`);
    }
  };

  const moveTo = (x: number, y: number) => {
    if (!selected) return;
    const u = (x + (geo?.W ?? 0) / 2) / ZONE_PX_W;
    const v = 1 - (y + (geo?.H ?? 0) / 2) / ZONE_PX_H;
    const c = clampDecalUV(u, v, selected.scale, selected.aspect, selected.placement);
    update({ positionU: c.u, positionV: c.v }, `pos:${selected.id}`);
  };

  const maxScale = selected
    ? Math.max(MIN_SCALE, maxScaleForAspect(selected.aspect, selected.placement))
    : 1;
  const sliderValue = selected ? Math.min(maxScale, Math.max(MIN_SCALE, selected.scale)) : 1;

  return (
    <aside className="cx-inspector cx-inspector--props" aria-label="Properties and layers">
      <div className="cx-inspector__scroll cx-inspector__scroll--layers">
        <section className="cx-sidecard" aria-label="Properties">
          <header className="cx-sidecard__head cx-sidecard__head--props">
            <span className="cx-sidecard__eyebrow">Properties</span>
            {selected && (
              <span className="cx-badge">{KIND_LABEL[selected.kind] ?? "Layer"}</span>
            )}
          </header>
          <div className="cx-sidecard__body">
            {selected && geo ? (
              <>
                <div className="cx-propsname" title={selected.name}>
                  {selected.name}
                </div>
                <div className="cx-pxgrid">
                  <PxBox
                    label="X"
                    value={geo.X}
                    disabled={!editable}
                    onCommit={(n) => moveTo(n, geo.Y)}
                  />
                  <PxBox
                    label="Y"
                    value={geo.Y}
                    disabled={!editable}
                    onCommit={(n) => moveTo(geo.X, n)}
                  />
                  <PxBox
                    label="W"
                    value={geo.W}
                    disabled={!editable}
                    onCommit={(n) => {
                      const wCm = n / PX_PER_CM;
                      if (isPatternDecal(selected)) {
                        // Patterns resize width and height on their own, so an
                        // existing pattern can stretch to the whole panel.
                        const hCm = geo.H / PX_PER_CM;
                        const aspect = Math.max(0.05, Math.min(10, hCm / wCm));
                        const scale = clampDecalScale(
                          wCm / decalWidthCm(1),
                          aspect,
                          selected.placement
                        );
                        update({ scale, aspect }, `size:${selected.id}`);
                        return;
                      }
                      applyScale(wCm / decalWidthCm(1));
                    }}
                  />
                  <PxBox
                    label="H"
                    value={geo.H}
                    disabled={!editable}
                    onCommit={(n) => {
                      const hCm = n / PX_PER_CM;
                      if (isPatternDecal(selected)) {
                        const wCm = geo.W / PX_PER_CM;
                        const aspect = Math.max(0.05, Math.min(10, hCm / wCm));
                        const scale = clampDecalScale(
                          wCm / decalWidthCm(1),
                          aspect,
                          selected.placement
                        );
                        update({ scale, aspect }, `size:${selected.id}`);
                        return;
                      }
                      // Keep the layer's own shape: width = height / aspect.
                      const wCm = hCm / Math.max(selected.aspect, 0.01);
                      applyScale(wCm / decalWidthCm(1));
                    }}
                  />
                </div>
                <label className="cx-sliderrow">
                  <span>Size</span>
                  <output>{formatCm(decalWidthCm(selected.scale))}</output>
                  <input
                    type="range"
                    min={MIN_SCALE}
                    max={maxScale}
                    step={0.01}
                    value={sliderValue}
                    disabled={!editable}
                    aria-label="Size"
                    onChange={(e) => applyScale(Number(e.target.value))}
                  />
                </label>
                <label className="cx-sliderrow">
                  <span>Rotation</span>
                  <output>{Math.round(selected.rotation)}°</output>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={Math.round(selected.rotation)}
                    disabled={!editable}
                    aria-label="Rotation"
                    onChange={(e) =>
                      update({ rotation: Number(e.target.value) }, `rot:${selected.id}`)
                    }
                  />
                </label>
                <label className="cx-sliderrow">
                  <span>Opacity</span>
                  <output>{Math.round((selected.opacity ?? 1) * 100)}%</output>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={1}
                    value={Math.round((selected.opacity ?? 1) * 100)}
                    disabled={!editable}
                    aria-label="Opacity"
                    onChange={(e) =>
                      update(
                        { opacity: Number(e.target.value) / 100 },
                        `opacity:${selected.id}`
                      )
                    }
                  />
                </label>
              </>
            ) : (
              <p className="cx-empty">
                Select a layer on the garment or in the list to edit its position, size,
                rotation and opacity.
              </p>
            )}
          </div>
        </section>

        <section className="cx-sidecard" aria-label="Layers">
          <header className="cx-sidecard__head">
            <span className="cx-sidecard__eyebrow">
              Layers ({decals.length})
            </span>
          </header>
          <div className="cx-sidecard__body cx-sidecard__body--flush">
            <LayersPanel />
          </div>
        </section>

        <details className="cx-advprops">
          <summary>More layer properties · colours, filters, text, placement</summary>
          <div className="cx-advprops__body">
            <PropertiesPanel />
          </div>
        </details>
      </div>
    </aside>
  );
}
