"use client";

import { useCustomizerStore } from "@/store/customizerStore";
import { FabricPicker } from "./FabricPicker";
import { ColorEditor } from "./ColorEditor";
import { GARMENT_FIT_NOTE, GARMENT_LABELS } from "@/lib/garmentMeta";
import { GARMENT_PALETTE, colorLabel } from "@/lib/palette";

/**
 * Garment tab — model, fabric and the full garment colour editor
 * (picker, HEX, RGB, presets, custom colours).
 */
export function GarmentPanel() {
  const garment = useCustomizerStore((s) => s.activeGarment);
  const color = useCustomizerStore((s) => s.color);
  const setColor = useCustomizerStore((s) => s.setColor);
  const customColors = useCustomizerStore((s) => s.customColors);
  const addCustomColor = useCustomizerStore((s) => s.addCustomColor);

  return (
    <div className="cx-garment-tab">
      <section className="cx-sect">
        <h3 className="cx-sect__title">Garment</h3>
        <div className="cx-garment-card">
          <span className="cx-garment-card__name">{GARMENT_LABELS[garment] ?? "Oversized Tee"}</span>
          <span className="cx-garment-card__meta">{GARMENT_FIT_NOTE}</span>
          <span className="cx-garment-card__meta">Tee only for now — hoodies and bombers are coming.</span>
        </div>
      </section>

      <section className="cx-sect">
        <FabricPicker />
      </section>

      <section className="cx-sect">
        <ColorEditor
          label="Garment colour"
          value={color}
          onChange={setColor}
          onCommit={addCustomColor}
          presets={GARMENT_PALETTE}
          recent={customColors}
        />
        <p className="cx-hint">
          Currently {colorLabel(color)} ({color.toUpperCase()}). Artwork keeps its own colour — change
          it per layer in the Inspector or in the Add tab.
        </p>
      </section>
    </div>
  );
}
