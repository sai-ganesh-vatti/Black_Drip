"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, Search, Upload } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import { addArtworkFromFiles, addGraphicDecal, addTextDecal } from "@/lib/decalActions";
import {
  DEFAULT_FONT_ID,
  FONT_CATEGORIES,
  TEXT_FONTS,
  isSupportedArtworkFile,
  type FontCategory,
} from "@/lib/artwork";
import { GRAPHICS, GRAPHIC_CATEGORIES, type GraphicCategory } from "@/lib/graphics";
import { ARTWORK_SWATCHES, defaultInkFor } from "@/lib/palette";

/**
 * Add tab — the three ways to put something on the garment:
 * upload files, compose text, or pick from the built-in graphics library.
 */
export function AddPanel() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const facing = useCustomizerStore((s) => s.facing);

  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [addingText, setAddingText] = useState(false);
  const [addingGraphic, setAddingGraphic] = useState<string | null>(null);

  const [text, setText] = useState("");
  const [fontId, setFontId] = useState(DEFAULT_FONT_ID);
  const [fontCat, setFontCat] = useState<FontCategory | "all">("all");
  /** null = auto: ink that reads on the current garment colour. */
  const [ink, setInk] = useState<string | null>(null);
  const [graphicCat, setGraphicCat] = useState<GraphicCategory | "all">("all");
  const [query, setQuery] = useState("");

  const activeInk = ink ?? defaultInkFor(garmentColor);
  const targetLabel =
    facing === "back" ? "Back" : facing === "side" ? "Right sleeve" : "Front";

  const fonts = useMemo(
    () => (fontCat === "all" ? TEXT_FONTS : TEXT_FONTS.filter((f) => f.category === fontCat)),
    [fontCat]
  );

  const graphics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GRAPHICS.filter(
      (g) =>
        (graphicCat === "all" || g.category === graphicCat) &&
        (q === "" || g.name.toLowerCase().includes(q))
    );
  }, [graphicCat, query]);

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    const ok = files.filter(isSupportedArtworkFile);
    if (ok.length === 0) {
      useCustomizerStore.getState().notify("Use a PNG, JPG or SVG file.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setBusy(true);
    await addArtworkFromFiles(ok);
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

  const handleAddGraphic = async (id: string) => {
    if (addingGraphic) return;
    setAddingGraphic(id);
    await addGraphicDecal({ graphicId: id, color: activeInk });
    setAddingGraphic(null);
  };

  return (
    <div className="cx-add">
      {/* ── Upload ─────────────────────────────────────────────────────────── */}
      <section className="cx-sect">
        <h3 className="cx-sect__title">Upload artwork</h3>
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
            <strong>{busy ? "Preparing artwork…" : "Choose files"}</strong>
            <small>PNG · JPG · SVG — transparent PNG supported. Or drop files on the garment.</small>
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
      </section>

      {/* ── Artwork colour for new text / graphics ─────────────────────────── */}
      <section className="cx-sect">
        <div className="cx-sect__head">
          <h3 className="cx-sect__title">Artwork colour</h3>
          <span className="cx-sect__meta">New text &amp; graphics</span>
        </div>
        <div className="cx-inks" role="group" aria-label="Artwork colour for new items">
          {ARTWORK_SWATCHES.slice(0, 6).map((c) => (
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
          <label className="cx-ink cx-ink--custom" title="Custom artwork colour">
            <input
              type="color"
              value={activeInk}
              aria-label="Custom artwork colour"
              onChange={(e) => setInk(e.target.value.toUpperCase())}
            />
          </label>
          <span className="cx-inks__hex">{activeInk.toUpperCase()}</span>
        </div>
      </section>

      {/* ── Custom text ────────────────────────────────────────────────────── */}
      <section className="cx-sect cx-texttool">
        <h3 className="cx-sect__title">Add text</h3>
        <label className="cx-field">
          <span className="cx-visually-hidden">Custom text</span>
          <textarea
            className="cx-input cx-textarea"
            value={text}
            rows={2}
            maxLength={120}
            placeholder={"e.g. BLACK DRIP\nnew line for stacked text"}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleAddText();
              }
            }}
          />
        </label>

        <div className="cx-chips" role="group" aria-label="Font style">
          {FONT_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`cx-chip${fontCat === c.id ? " is-active" : ""}`}
              aria-pressed={fontCat === c.id}
              onClick={() => setFontCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="cx-fonts" role="radiogroup" aria-label="Text font">
          {fonts.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={fontId === f.id}
              className={`cx-font${fontId === f.id ? " is-active" : ""}`}
              style={{ fontFamily: f.family, fontWeight: f.weight }}
              title={`${f.label} — ${f.category}`}
              onClick={() => setFontId(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="cx-btn cx-btn--bronze cx-btn--block"
          disabled={!text.trim() || addingText}
          onClick={() => void handleAddText()}
        >
          <Plus size={14} aria-hidden="true" />
          {addingText ? "Adding…" : "Add text"}
        </button>
        <p className="cx-hint">
          Every text layer opens in the Inspector with font, size, spacing, alignment, outline,
          shadow and curve controls.
        </p>
      </section>

      {/* ── Graphics library ───────────────────────────────────────────────── */}
      <section className="cx-sect">
        <div className="cx-sect__head">
          <h3 className="cx-sect__title">Graphics library</h3>
          <span className="cx-sect__meta">{graphics.length} items</span>
        </div>

        <div className="cx-search">
          <Search size={13} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="Search graphics"
            aria-label="Search graphics"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="cx-chips" role="group" aria-label="Graphic category">
          {GRAPHIC_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`cx-chip${graphicCat === c.id ? " is-active" : ""}`}
              aria-pressed={graphicCat === c.id}
              onClick={() => setGraphicCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {graphics.length === 0 ? (
          <p className="cx-empty">No graphics match that search.</p>
        ) : (
          <div className="cx-graphics">
            {graphics.map((g) => {
              const preview = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                g.svg.replace(/currentColor/gi, activeInk)
              )}`;
              const active = addingGraphic === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  className="cx-graphic"
                  title={`Add ${g.name} — ${g.category}`}
                  aria-label={`Add ${g.name}`}
                  disabled={addingGraphic !== null}
                  onClick={() => void handleAddGraphic(g.id)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="" draggable={false} />
                  <span>{active ? "Adding…" : g.name}</span>
                </button>
              );
            })}
          </div>
        )}
        <p className="cx-hint">Click a graphic to add it to the {targetLabel.toLowerCase()}.</p>
      </section>
    </div>
  );
}
