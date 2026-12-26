"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { StudioChrome } from "./StudioChrome";
import { StudioViewport } from "./StudioViewport";
import { useCustomizerStore } from "@/store/customizerStore";
import { activePlacement, addSvgOverlay } from "@/lib/decalActions";
import {
  PATTERNS,
  PATTERN_CATEGORIES,
  patternPreviewUrl,
  patternSvgForPlacement,
  type PatternCategory,
} from "@/lib/patterns";
import { ARTWORK_SWATCHES, defaultInkFor } from "@/lib/palette";

type PatternView = "split" | "garment" | "tile";

/**
 * Patterns & Textures Studio — category sidebar, seamless tile + live garment
 * preview, and variation / ink controls.
 */
export function PatternsStudio() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const [cat, setCat] = useState<PatternCategory>("stripes");
  const [patternId, setPatternId] = useState<string>(
    PATTERNS.find((p) => p.category === "stripes")?.id ?? PATTERNS[0].id
  );
  const [view, setView] = useState<PatternView>("split");
  const [ink, setInk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const activeInk = ink ?? defaultInkFor(garmentColor);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of PATTERNS) map[p.category] = (map[p.category] ?? 0) + 1;
    return map;
  }, []);

  const items = useMemo(() => PATTERNS.filter((p) => p.category === cat), [cat]);
  const selected = items.find((p) => p.id === patternId) ?? items[0] ?? PATTERNS[0];
  const variants = items;

  const pickCategory = (c: PatternCategory) => {
    setCat(c);
    const first = PATTERNS.find((p) => p.category === c);
    if (first) setPatternId(first.id);
  };

  const handleApply = async () => {
    if (busy) return;
    setBusy(true);
    // Build the tile for the whole shirt panel so it covers the full area.
    const svg = patternSvgForPlacement(selected, activePlacement());
    await addSvgOverlay({
      svg,
      name: `${selected.name} Pattern`,
      color: activeInk,
      fill: true,
    });
    setBusy(false);
  };

  const centre = (
    <div className="cx-tabs" role="group" aria-label="Pattern view">
      {(
        [
          ["split", "Split Studio"],
          ["garment", "Garment Only"],
          ["tile", "Seamless Tile"],
        ] as [PatternView, string][]
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={`cx-tabs__btn${view === id ? " is-active" : ""}`}
          aria-pressed={view === id}
          onClick={() => setView(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const right = (
    <button
      type="button"
      className="cx-topbtn cx-topbtn--primary"
      disabled={busy}
      onClick={() => void handleApply()}
    >
      <Check size={15} aria-hidden="true" />
      {busy ? "Applying…" : "Apply to Garment"}
    </button>
  );

  return (
    <StudioChrome title="Patterns & Textures Studio" center={centre} right={right}>
      <div className="cx-page cx-page--patterns" aria-label="Patterns and Textures Studio">
        <aside className="cx-page__side" aria-label="Pattern categories">
          <h2 className="cx-page__heading">Pattern Categories</h2>
          <ul className="cx-catlist">
            {PATTERN_CATEGORIES.map((c) => {
              const active = cat === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`cx-catlist__btn${active ? " is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => pickCategory(c.id)}
                  >
                    <span>{c.label}</span>
                    <span className="cx-catlist__count">{counts[c.id] ?? 0}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className={`cx-patterns__stage cx-patterns__stage--${view}`} aria-label="Pattern preview">
          {view !== "garment" && (
            <div className="cx-patterns__tilecard">
              <div className="cx-patterns__cardhead">
                <span>Seamless Tile</span>
                <span className="cx-badge">300 DPI</span>
              </div>
              <div className="cx-patterns__tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={patternPreviewUrl(selected.svg, activeInk)}
                  alt={`${selected.name} seamless tile`}
                />
              </div>
              <div className="cx-patterns__cardfoot">
                <strong>{selected.name}</strong>
                <small>{selected.description}</small>
              </div>
            </div>
          )}

          {view !== "tile" && (
            <div className="cx-patterns__garmentcard">
              <div className="cx-patterns__cardhead">
                <span>Textile on Garment</span>
                <span className="cx-badge">Live 3D</span>
              </div>
              <div className="cx-patterns__garment">
                <StudioViewport />
              </div>
            </div>
          )}
        </section>

        <aside className="cx-page__preview cx-page__preview--patterns" aria-label="Pattern controls">
          <div className="cx-page__previewhead">
            <span>Pattern Variations</span>
            <span className="cx-page__previewmeta">{selected.category}</span>
          </div>
          <div className="cx-page__previewbody">
            <div className="cx-variations" role="radiogroup" aria-label="Pattern variations">
              {variants.map((v, i) => {
                const active = v.id === selected.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    title={v.name}
                    aria-label={`Variation V${i + 1}: ${v.name}`}
                    className={`cx-variation${active ? " is-active" : ""}`}
                    onClick={() => setPatternId(v.id)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={patternPreviewUrl(v.svg, activeInk)} alt="" />
                    <span>V{i + 1}</span>
                  </button>
                );
              })}
            </div>

            <div className="cx-infocard">
              <span className="cx-infocard__label">Live Colour Palette</span>
              <div className="cx-infocard__row">
                <i style={{ backgroundColor: activeInk }} aria-hidden="true" />
                <span>Primary ink</span>
                <code>{activeInk}</code>
              </div>
              <div className="cx-inks" role="group" aria-label="Pattern ink colour">
                {ARTWORK_SWATCHES.slice(0, 8).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    className={`cx-ink${activeInk.toLowerCase() === c.hex.toLowerCase() ? " is-active" : ""}`}
                    style={{ backgroundColor: c.hex }}
                    title={c.label}
                    aria-label={c.label}
                    aria-pressed={activeInk.toLowerCase() === c.hex.toLowerCase()}
                    onClick={() => setInk(c.hex)}
                  />
                ))}
                <label className="cx-ink cx-ink--custom" title="Custom pattern colour">
                  <input
                    type="color"
                    value={activeInk}
                    aria-label="Custom pattern colour"
                    onChange={(e) => setInk(e.target.value.toUpperCase())}
                  />
                </label>
              </div>
              <p className="cx-infocard__note">Single-ink vector print.</p>
            </div>

            <button
              type="button"
              className="cx-btn cx-btn--primary cx-btn--block"
              disabled={busy}
              onClick={() => void handleApply()}
            >
              <Check size={14} aria-hidden="true" />
              {busy ? "Applying…" : "Apply to Garment"}
            </button>
            <p className="cx-hint">
              Covers the whole panel on the side you are viewing. Resize it with the W and H boxes
              in the Inspector.
            </p>
          </div>
        </aside>
      </div>
    </StudioChrome>
  );
}
