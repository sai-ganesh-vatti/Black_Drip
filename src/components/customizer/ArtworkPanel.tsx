"use client";

import { useRef, useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import { addArtworkFromFiles, addTextDecal } from "@/lib/decalActions";
import {
  DEFAULT_FONT_ID,
  DEFAULT_INK,
  TEXT_FONTS,
  TEXT_INKS,
  isSupportedArtworkFile,
} from "@/lib/artwork";
import { decalSizeCm } from "@/lib/printSpec";
import { isLightColor } from "@/lib/palette";
import type { Decal } from "@/types/customizer";

const INK_DARK = "#0D0D0D";

function dimLabel(d: Decal): string {
  const { w, h } = decalSizeCm(d.scale, d.aspect);
  const f = (v: number) => (Math.round(v * 10) / 10).toString();
  return `${f(w)} × ${f(h)} cm`;
}

/**
 * Artwork tab — upload, custom text composer and the layer list for every
 * design item on the garment.
 */
export function ArtworkPanel() {
  const decals = useCustomizerStore((s) => s.decals);
  const selectedId = useCustomizerStore((s) => s.selectedDecalId);
  const facing = useCustomizerStore((s) => s.facing);
  const garmentColor = useCustomizerStore((s) => s.color);

  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [fontId, setFontId] = useState(DEFAULT_FONT_ID);
  /** null = auto: bone on dark garments, ink on light garments. */
  const [ink, setInk] = useState<string | null>(null);
  const [addingText, setAddingText] = useState(false);

  const activeSide = facing === "back" ? "back" : "front";
  const activeInk = ink ?? (isLightColor(garmentColor) ? INK_DARK : DEFAULT_INK);

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list).filter(isSupportedArtworkFile);
    if (files.length === 0) {
      useCustomizerStore.getState().notify("Use a PNG, JPG or SVG file.");
      return;
    }
    setBusy(true);
    await addArtworkFromFiles(files);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleAddText = async () => {
    if (!text.trim() || addingText) return;
    setAddingText(true);
    const ok = await addTextDecal({ text, fontId, color: activeInk });
    setAddingText(false);
    if (ok) setText("");
  };

  const selectLayer = (d: Decal) => {
    const st = useCustomizerStore.getState();
    st.selectDecal(d.id);
    if (st.facing !== d.side) st.requestView(d.side);
  };

  return (
    <div className="cx-artwork">
      {/* ── Upload ─────────────────────────────────────────────────────────── */}
      <button
        type="button"
        className="cx-upload"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
      >
        <span className="cx-upload__icon" aria-hidden="true">
          <Upload size={17} />
        </span>
        <span className="cx-upload__text">
          <strong>{busy ? "Preparing artwork…" : "Upload artwork"}</strong>
          <small>PNG · JPG · SVG — or drop a file onto the garment</small>
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        multiple
        className="cx-visually-hidden"
        tabIndex={-1}
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {/* ── Custom text ────────────────────────────────────────────────────── */}
      <div className="cx-texttool">
        <label className="cx-field">
          <span className="label-xs">Custom text</span>
          <input
            className="cx-input"
            type="text"
            value={text}
            maxLength={28}
            placeholder="e.g. BLACK DRIP"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleAddText();
              }
            }}
          />
        </label>

        <div className="cx-fonts" role="radiogroup" aria-label="Text font">
          {TEXT_FONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={fontId === f.id}
              className={`cx-font${fontId === f.id ? " is-active" : ""}`}
              style={{ fontFamily: f.family, fontWeight: f.weight }}
              title={f.label}
              onClick={() => setFontId(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="cx-texttool__row">
          <div className="cx-inks" role="radiogroup" aria-label="Text colour">
            {TEXT_INKS.map((c) => (
              <button
                key={c.hex}
                type="button"
                role="radio"
                aria-checked={activeInk === c.hex}
                aria-label={c.label}
                title={c.label}
                className={`cx-ink${activeInk === c.hex ? " is-active" : ""}`}
                style={{ backgroundColor: c.hex }}
                onClick={() => setInk(c.hex)}
              />
            ))}
          </div>
          <button
            type="button"
            className="cx-btn cx-btn--bronze cx-btn--sm"
            disabled={!text.trim() || addingText}
            onClick={() => void handleAddText()}
          >
            <Plus size={14} aria-hidden="true" />
            {addingText ? "Adding…" : "Add text"}
          </button>
        </div>
      </div>

      {/* ── Layers ─────────────────────────────────────────────────────────── */}
      <div className="cx-layers">
        <div className="cx-layers__head">
          <span className="label-xs">On this garment</span>
          <span className="cx-layers__count" aria-label={`${decals.length} artworks`}>
            {decals.length}
          </span>
        </div>

        {decals.length === 0 ? (
          <p className="cx-empty">
            No artwork yet. Upload a file or add text above — new artwork lands on
            the {activeSide} of the garment.
          </p>
        ) : (
          <ul className="cx-layers__list">
            {decals.map((d) => {
              const selected = d.id === selectedId;
              return (
                <li key={d.id} className={`cx-layer${selected ? " is-selected" : ""}`}>
                  <button
                    type="button"
                    className="cx-layer__main"
                    onClick={() => selectLayer(d)}
                    aria-pressed={selected}
                    title="Select artwork"
                  >
                    <span className="cx-layer__thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d.imageDataUrl} alt="" draggable={false} />
                    </span>
                    <span className="cx-layer__text">
                      <span className="cx-layer__name">{d.name}</span>
                      <span className="cx-layer__meta">
                        {d.side === "front" ? "Front" : "Back"} · {dimLabel(d)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="cx-layer__del"
                    onClick={() => useCustomizerStore.getState().removeDecal(d.id)}
                    aria-label={`Delete ${d.name}`}
                    title="Delete artwork"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
