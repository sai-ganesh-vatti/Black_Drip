"use client";

import { useId, useCallback } from "react";
import { useCustomizerStore } from "@/store/customizerStore";
import { GARMENT_PALETTE } from "@/lib/palette";

/**
 * ColorPicker
 *
 * Two modes:
 * 1. Quick palette — single-click swatches
 * 2. Free hex input — <input type="color"> native picker
 *
 * Both paths call setColor(hex) → Zustand → the 3D garment updates at once.
 */
export function ColorPicker() {
  const colorInputId = useId();
  const color = useCustomizerStore((s) => s.color);
  const setColor = useCustomizerStore((s) => s.setColor);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setColor(e.target.value),
    [setColor]
  );

  return (
    <div className="color-picker">
      <p className="label-xs" style={{ marginBottom: "1rem" }}>
        Colour
      </p>

      {/* Palette swatches */}
      <div className="color-picker__swatches">
        {GARMENT_PALETTE.map(({ hex, label }) => (
          <button
            key={hex}
            type="button"
            onClick={() => setColor(hex)}
            className={`color-swatch${color.toLowerCase() === hex.toLowerCase() ? " color-swatch--active" : ""}`}
            style={{ backgroundColor: hex }}
            title={label}
            aria-label={label}
            aria-pressed={color.toLowerCase() === hex.toLowerCase()}
          />
        ))}

        {/* Native color wheel — appended after swatches */}
        <label
          htmlFor={colorInputId}
          className="color-swatch color-swatch--wheel"
          title="Custom colour"
          aria-label="Open colour wheel"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a10 10 0 0 1 0 20" />
            <path d="M2 12h10" />
          </svg>
          <input
            id={colorInputId}
            type="color"
            value={color}
            onChange={handleInput}
            className="color-picker__native-input"
            aria-label="Custom colour picker"
          />
        </label>
      </div>

      {/* Hex readout */}
      <p className="color-picker__readout">
        <span className="label-xs">HEX</span>
        <span style={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
          {color.toUpperCase()}
        </span>
      </p>
    </div>
  );
}
