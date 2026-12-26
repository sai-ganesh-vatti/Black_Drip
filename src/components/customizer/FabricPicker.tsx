"use client";

import { FABRIC_PRESETS } from "@/lib/fabrics";
import { useCustomizerStore } from "@/store/customizerStore";

/**
 * FabricPicker — fabric presets. Selecting a card switches the weave and
 * resets the garment colour to the fabric default in one undo step.
 */
export function FabricPicker() {
  const activeFabric = useCustomizerStore((s) => s.activeFabric);
  const applyFabric = useCustomizerStore((s) => s.applyFabric);

  return (
    <div className="fabric-picker">
      <p className="label-xs" style={{ marginBottom: "0.75rem" }}>
        Fabric
      </p>
      <div className="fabric-picker__grid">
        {Object.values(FABRIC_PRESETS).map((preset) => {
          const active = activeFabric === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyFabric(preset.id)}
              className={`fabric-card${active ? " fabric-card--active" : ""}`}
              aria-pressed={active}
              title={preset.description}
            >
              <span
                className="fabric-card__swatch"
                style={{ backgroundColor: preset.defaultColor }}
              />
              <span className="fabric-card__label">{preset.label}</span>
              <span className="fabric-card__meta">{preset.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
