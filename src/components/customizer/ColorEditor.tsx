"use client";

import { useEffect, useId, useState } from "react";
import { hexToRgb, normalizeHex, rgbToHex } from "@/lib/palette";

/**
 * ColorEditor
 *
 * A complete colour control used for the garment and for artwork colours:
 *   - native colour picker (wheel)
 *   - HEX input
 *   - RGB sliders
 *   - preset swatches and recent custom colours
 * Every change calls `onChange` immediately, so the 3D preview updates live.
 */

interface ColorEditorProps {
  value: string;
  onChange: (hex: string) => void;
  /** Called when the user commits a custom colour (picker close / hex enter). */
  onCommit?: (hex: string) => void;
  presets: { hex: string; label: string }[];
  recent?: string[];
  label?: string;
  compact?: boolean;
}

export function ColorEditor({
  value,
  onChange,
  onCommit,
  presets,
  recent = [],
  label = "Colour",
  compact = false,
}: ColorEditorProps) {
  const inputId = useId();
  const cur = normalizeHex(value) ?? "#000000";
  const rgb = hexToRgb(cur);

  const [hexDraft, setHexDraft] = useState(cur);
  useEffect(() => {
    setHexDraft(cur);
  }, [cur]);

  const commitHex = (raw: string) => {
    const norm = normalizeHex(raw);
    if (!norm) {
      setHexDraft(cur);
      return;
    }
    if (norm !== cur) onChange(norm);
    onCommit?.(norm);
  };

  const setChannel = (channel: "r" | "g" | "b", next: number) => {
    const nextRgb = { ...rgb, [channel]: next };
    onChange(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b));
  };

  const recentExtra = recent.filter(
    (hex) => !presets.some((p) => p.hex.toLowerCase() === hex.toLowerCase())
  );

  return (
    <div className={`cx-color${compact ? " cx-color--compact" : ""}`}>
      {!compact && <span className="label-xs">{label}</span>}

      <div className="cx-color__row">
        <label
          htmlFor={inputId}
          className="cx-color__well"
          style={{ backgroundColor: cur }}
          title="Open colour picker"
        >
          <input
            id={inputId}
            type="color"
            value={cur}
            aria-label={`${label} picker`}
            onChange={(e) => onChange(normalizeHex(e.target.value) ?? cur)}
            onBlur={(e) => onCommit?.(normalizeHex(e.target.value) ?? cur)}
          />
        </label>
        <div className="cx-color__hex">
          <span className="cx-color__hash" aria-hidden="true">
            #
          </span>
          <input
            className="cx-input cx-input--hex"
            type="text"
            inputMode="text"
            spellCheck={false}
            maxLength={7}
            value={hexDraft.replace(/^#/, "")}
            aria-label={`${label} HEX value`}
            onChange={(e) => {
              const next = `#${e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6)}`;
              setHexDraft(next);
              const norm = normalizeHex(next);
              if (norm) onChange(norm);
            }}
            onBlur={(e) => commitHex(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitHex((e.target as HTMLInputElement).value);
                (e.target as HTMLInputElement).blur();
              }
            }}
          />
        </div>
        <span className="cx-color__rgbread" title="Red · Green · Blue">
          {rgb.r} · {rgb.g} · {rgb.b}
        </span>
      </div>

      {!compact && (
        <div className="cx-rgb" role="group" aria-label={`${label} RGB sliders`}>
          {(
            [
              ["r", "R", rgb.r, "#d9534f"],
              ["g", "G", rgb.g, "#4caf50"],
              ["b", "B", rgb.b, "#4a90e2"],
            ] as const
          ).map(([key, tag, v, tint]) => (
            <label key={key} className="cx-rgb__row">
              <span className="cx-rgb__tag" style={{ color: tint }}>
                {tag}
              </span>
              <input
                type="range"
                min={0}
                max={255}
                step={1}
                value={v}
                aria-label={`${label} ${tag}`}
                onChange={(e) => setChannel(key, Number(e.target.value))}
                onPointerUp={() => onCommit?.(cur)}
              />
              <span className="cx-rgb__val">{v}</span>
            </label>
          ))}
        </div>
      )}

      <div className="cx-swatches" role="group" aria-label={`${label} presets`}>
        {presets.map(({ hex, label: name }) => {
          const active = cur.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              className={`cx-swatch${active ? " is-active" : ""}`}
              style={{ backgroundColor: hex }}
              title={name}
              aria-label={name}
              aria-pressed={active}
              onClick={() => {
                onChange(hex);
                onCommit?.(hex);
              }}
            />
          );
        })}
        {recentExtra.map((hex) => {
          const active = cur.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={`recent-${hex}`}
              type="button"
              className={`cx-swatch cx-swatch--recent${active ? " is-active" : ""}`}
              style={{ backgroundColor: hex }}
              title={`Recent ${hex}`}
              aria-label={`Recent colour ${hex}`}
              aria-pressed={active}
              onClick={() => {
                onChange(hex);
                onCommit?.(hex);
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
