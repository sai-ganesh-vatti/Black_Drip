"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Download, FileJson, FileImage } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { colorLabel } from "@/lib/palette";
import {
  PLACEMENTS,
  PLACEMENT_LABELS,
  PRINT_DPI,
  decalResolution,
  formatCm,
  zoneSize,
} from "@/lib/printSpec";
import type { Decal, DecalPlacement } from "@/types/customizer";
import {
  downloadPlacementFile,
  downloadPrintSpec,
  generatePrintFiles,
  placementPixelSize,
  visibleArtwork,
} from "@/lib/printExport";

/**
 * Export tab — print placement specification and print-ready downloads.
 * Shows what will be exported per placement (front, back, sleeves), the
 * output size, DPI and low-resolution warnings before anything is downloaded.
 */
export function ExportPanel() {
  const decals = useCustomizerStore((s) => s.decals);
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const color = useCustomizerStore((s) => s.color);

  const [busy, setBusy] = useState<string | null>(null);
  const preset = FABRIC_PRESETS[fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];
  const visible = useMemo(() => visibleArtwork(decals), [decals]);

  const byPlacement = useMemo(() => {
    const map = {} as Record<DecalPlacement, Decal[]>;
    for (const p of PLACEMENTS) map[p] = visible.filter((d) => d.placement === p);
    return map;
  }, [visible]);

  const lowRes = useMemo(
    () => visible.filter((d) => decalResolution(d).low),
    [visible]
  );

  const handleAll = async () => {
    if (busy) return;
    setBusy("all");
    const st = useCustomizerStore.getState();
    try {
      const results = await generatePrintFiles(decals);
      if (results.length === 0) {
        st.notify("Add visible artwork before generating print files.");
      } else {
        const low = results.flatMap((r) => r.lowResolution);
        st.notify(
          low.length > 0
            ? `Print files ready (PNG + SVG + spec). Low resolution: ${low.join(", ")}.`
            : `Print files ready — ${results.length} placement${results.length === 1 ? "" : "s"} as PNG + SVG, plus the placement spec.`
        );
      }
    } catch (err) {
      st.notify(err instanceof Error ? err.message : "Could not generate the print files.");
    } finally {
      setBusy(null);
    }
  };

  const handleOne = async (placement: DecalPlacement, format: "png" | "svg") => {
    if (busy) return;
    const key = `${placement}:${format}`;
    setBusy(key);
    const st = useCustomizerStore.getState();
    try {
      const file = await downloadPlacementFile(decals, placement, format);
      if (file) st.notify(`Saved ${file}`);
      else st.notify("Nothing to export on that placement.");
    } catch (err) {
      st.notify(err instanceof Error ? err.message : "Could not export that file.");
    } finally {
      setBusy(null);
    }
  };

  const handleSpec = () => {
    const st = useCustomizerStore.getState();
    const file = downloadPrintSpec(decals);
    st.notify(file ? `Saved ${file}` : "Add visible artwork before exporting a placement spec.");
  };

  return (
    <div className="cx-export">
      <section className="cx-sect">
        <h3 className="cx-sect__title">Design summary</h3>
        <div className="cx-info">
          <div className="cx-info__cell">
            <span className="cx-info__k">Garment</span>
            <span className="cx-info__v">{GARMENT_LABELS[garment] ?? "Oversized Tee"}</span>
          </div>
          <div className="cx-info__cell">
            <span className="cx-info__k">Colour</span>
            <span className="cx-info__v cx-info__v--swatch">
              <i style={{ backgroundColor: color }} aria-hidden="true" />
              {colorLabel(color)}
            </span>
          </div>
          <div className="cx-info__cell">
            <span className="cx-info__k">Fabric</span>
            <span className="cx-info__v">{preset.label}</span>
          </div>
          <div className="cx-info__cell">
            <span className="cx-info__k">Layers</span>
            <span className="cx-info__v">
              {visible.length} visible <em>{decals.length - visible.length} hidden</em>
            </span>
          </div>
        </div>
      </section>

      {lowRes.length > 0 && (
        <div className="cx-warn" role="alert">
          <AlertTriangle size={15} aria-hidden="true" />
          <div>
            <strong>Low resolution artwork</strong>
            <ul>
              {lowRes.map((d) => {
                const r = decalResolution(d);
                return (
                  <li key={d.id}>
                    {d.name}: {r.dpi} DPI at print size ({d.pixelWidth} px wide, {r.requiredPx} px
                    needed for {PRINT_DPI} DPI).
                  </li>
                );
              })}
            </ul>
            <span>Use a larger file or a vector (SVG) for sharp print results.</span>
          </div>
        </div>
      )}

      <section className="cx-sect">
        <div className="cx-sect__head">
          <h3 className="cx-sect__title">Print placements</h3>
          <span className="cx-sect__meta">PNG · SVG · {PRINT_DPI} DPI</span>
        </div>

        {visible.length === 0 ? (
          <p className="cx-empty">
            No visible artwork yet. Add graphics or text, then export one print file per
            placement (front, back, left sleeve, right sleeve).
          </p>
        ) : (
          <ul className="cx-print-list">
            {PLACEMENTS.map((placement) => {
              const items = byPlacement[placement];
              if (items.length === 0) return null;
              const z = zoneSize(placement);
              const px = placementPixelSize(placement);
              const low = items.filter((d) => decalResolution(d).low);
              return (
                <li key={placement} className="cx-print-row">
                  <div className="cx-print-row__head">
                    <span className="cx-print-row__name">{PLACEMENT_LABELS[placement]}</span>
                    <span className="cx-print-row__meta">
                      {formatCm(z.w)} × {formatCm(z.h)} · {px.w} × {px.h} px ·{" "}
                      {Math.round((px.w / (z.w / 2.54)))} DPI
                    </span>
                  </div>
                  <div className="cx-print-row__items">
                    {items.map((d) => (
                      <span key={d.id} className="cx-print-row__item">
                        {d.name}
                        {decalResolution(d).low ? " ⚠" : ""}
                      </span>
                    ))}
                  </div>
                  {low.length > 0 && (
                    <span className="cx-print-row__warn">
                      Low resolution: {low.map((d) => d.name).join(", ")}
                    </span>
                  )}
                  <div className="cx-print-row__actions">
                    <button
                      type="button"
                      className="cx-btn cx-btn--ghost cx-btn--sm"
                      disabled={busy !== null}
                      onClick={() => void handleOne(placement, "png")}
                    >
                      <FileImage size={13} aria-hidden="true" />
                      {busy === `${placement}:png` ? "Saving…" : "PNG"}
                    </button>
                    <button
                      type="button"
                      className="cx-btn cx-btn--ghost cx-btn--sm"
                      disabled={busy !== null}
                      onClick={() => void handleOne(placement, "svg")}
                    >
                      <FileImage size={13} aria-hidden="true" />
                      {busy === `${placement}:svg` ? "Saving…" : "SVG"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="cx-export__actions">
          <button
            type="button"
            className="cx-btn cx-btn--primary cx-btn--block"
            disabled={visible.length === 0 || busy !== null}
            onClick={() => void handleAll()}
          >
            <Download size={15} aria-hidden="true" />
            {busy === "all" ? "Preparing files…" : "Download all print files"}
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--block"
            disabled={visible.length === 0 || busy !== null}
            onClick={handleSpec}
          >
            <FileJson size={15} aria-hidden="true" />
            Placement spec (JSON)
          </button>
        </div>
        <p className="cx-hint">
          Every PNG is transparent and scaled to its placement in centimetres. SVG files keep the
          same real-world dimensions, and the JSON spec lists every file, size and item position
          for the printer. Hidden layers are left out.
        </p>
      </section>
    </div>
  );
}
