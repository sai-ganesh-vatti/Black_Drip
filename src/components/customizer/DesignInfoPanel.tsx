"use client";

import { useCustomizerStore } from "@/store/customizerStore";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { colorLabel } from "@/lib/palette";
import { PRINT_H_CM, PRINT_W_CM, designBoundsCm } from "@/lib/printSpec";

function num(v: number): string {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/**
 * Compact design summary: garment, colour, fabric, live artwork dimensions for
 * the side in view, and the print area on each face.
 */
export function DesignInfoPanel() {
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const color = useCustomizerStore((s) => s.color);
  const decals = useCustomizerStore((s) => s.decals);
  const facing = useCustomizerStore((s) => s.facing);

  const preset = FABRIC_PRESETS[fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];
  const side = facing === "back" ? "back" : "front";
  const bounds = designBoundsCm(decals, side);

  return (
    <section className="cx-info" aria-label="Design information">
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
        <span className="cx-info__k">Design · {side}</span>
        {bounds ? (
          <span className="cx-info__v">
            {num(bounds.w)} × {num(bounds.h)} cm
            <em>
              {bounds.count} {bounds.count === 1 ? "artwork" : "artworks"}
            </em>
          </span>
        ) : (
          <span className="cx-info__v cx-info__v--dim">No artwork</span>
        )}
      </div>

      <div className="cx-info__cell cx-info__cell--wide">
        <span className="cx-info__k">Print area · front &amp; back</span>
        <span className="cx-info__v">
          {PRINT_W_CM} × {PRINT_H_CM} cm
          <em>300 DPI output · transparent PNG</em>
        </span>
      </div>
    </section>
  );
}
