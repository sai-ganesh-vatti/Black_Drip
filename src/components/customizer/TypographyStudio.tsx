"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { StudioChrome } from "./StudioChrome";
import { StudioViewport } from "./StudioViewport";
import { PropertiesPanel } from "./PropertiesPanel";
import { useCustomizerStore } from "@/store/customizerStore";
import { addTextDecal, updateTextDecal } from "@/lib/decalActions";
import {
  DEFAULT_FONT_ID,
  FONT_CATEGORIES,
  TEXT_FONTS,
  type FontCategory,
} from "@/lib/artwork";
import { defaultInkFor } from "@/lib/palette";

interface TextTool {
  id: string;
  label: string;
  hint: string;
  text: string;
  fontId: string;
  sample: string;
  scale: number;
  curve?: number;
  rotation?: number;
}

const TEXT_TOOLS: TextTool[] = [
  { id: "heading", label: "Add Heading", hint: "Large display line", text: "HEADLINE", fontId: "anton", sample: "Aa", scale: 1.05 },
  { id: "subheading", label: "Add Subheading", hint: "Medium support line", text: "Subheading", fontId: "jakarta", sample: "Aa", scale: 0.7 },
  { id: "body", label: "Add Body Text", hint: "Small copy block", text: "Body copy", fontId: "grotesk", sample: "Aa", scale: 0.5 },
  { id: "curved", label: "Add Curved Text", hint: "Arc lettering", text: "CURVED TEXT", fontId: "archivo", sample: "⌒", scale: 0.85, curve: 45 },
  { id: "vertical", label: "Add Vertical Text", hint: "Rotated 90°", text: "VERTICAL", fontId: "bebas", sample: "↕", scale: 0.8, rotation: 90 },
];

interface TextPreset {
  id: string;
  name: string;
  sub: string;
  text: string;
  fontId: string;
  color: string;
  bold?: boolean;
  letterSpacing?: number;
  scale: number;
  italic?: boolean;
}

const TEXT_PRESETS: TextPreset[] = [
  { id: "nocturne", name: "NOCTURNE", sub: "Anton · tracked", text: "NOCTURNE", fontId: "anton", color: "#F5F1E8", letterSpacing: 8, scale: 1.05 },
  { id: "black-drip", name: "Black Drip", sub: "Cormorant · italic", text: "Black Drip", fontId: "cormorant", color: "#ECBE8E", italic: true, scale: 1.0 },
  { id: "sector", name: "SECTOR // 026", sub: "Space Grotesk · mono", text: "SECTOR // 026", fontId: "grotesk", color: "#F5F1E8", letterSpacing: 6, scale: 0.8 },
  { id: "heavyweight", name: "HEAVYWEIGHT", sub: "Archivo Black", text: "HEAVYWEIGHT", fontId: "archivo", color: "#F5F1E8", scale: 1.1 },
];

const RECENT_FONTS = ["anton", "archivo", "grotesk", "playfair", "marker", "bebas"];

function fontOf(id: string) {
  return TEXT_FONTS.find((f) => f.id === id) ?? TEXT_FONTS[0];
}

/**
 * Typography Studio — left text tools and presets, the live garment canvas,
 * and the right column with the font library and text customisation.
 */
export function TypographyStudio() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const decals = useCustomizerStore((s) => s.decals);
  const selectedDecalId = useCustomizerStore((s) => s.selectedDecalId);
  const [fontCat, setFontCat] = useState<FontCategory | "all">("all");
  const [defaultFont, setDefaultFont] = useState(DEFAULT_FONT_ID);
  const [busy, setBusy] = useState<string | null>(null);

  const activeInk = defaultInkFor(garmentColor);
  const fonts = useMemo(
    () => (fontCat === "all" ? TEXT_FONTS : TEXT_FONTS.filter((f) => f.category === fontCat)),
    [fontCat]
  );
  const selectedDecal = decals.find((d) => d.id === selectedDecalId) ?? null;
  const selectedText = selectedDecal?.kind === "text" ? selectedDecal : null;
  const selectedFontId = selectedText?.text?.fontId ?? defaultFont;

  const addTool = async (tool: TextTool) => {
    if (busy) return;
    setBusy(tool.id);
    await addTextDecal({
      text: tool.text,
      fontId: tool.fontId === DEFAULT_FONT_ID ? defaultFont : tool.fontId,
      color: activeInk,
      scale: tool.scale,
      rotation: tool.rotation,
      overrides: tool.curve ? { curve: tool.curve } : undefined,
      silent: true,
    });
    useCustomizerStore.getState().notify(`${tool.label.replace("Add ", "")} added — edit it on the right.`);
    setBusy(null);
  };

  const addPreset = async (preset: TextPreset) => {
    if (busy) return;
    setBusy(preset.id);
    await addTextDecal({
      text: preset.text,
      fontId: preset.fontId,
      color: preset.color,
      scale: preset.scale,
      silent: true,
      overrides: {
        bold: preset.bold,
        italic: preset.italic,
        letterSpacing: preset.letterSpacing,
      },
    });
    useCustomizerStore.getState().notify(`${preset.name} preset added as a text layer.`);
    setBusy(null);
  };

  const pickFont = (id: string) => {
    setDefaultFont(id);
    if (selectedText) void updateTextDecal(selectedText.id, { fontId: id });
  };

  const right = (
    <button
      type="button"
      className="cx-topbtn cx-topbtn--primary"
      onClick={() => useCustomizerStore.getState().setSection("studio")}
    >
      <Check size={15} aria-hidden="true" />
      Apply to Design
    </button>
  );

  return (
    <StudioChrome title="Typography Studio" right={right}>
      <div className="cx-page cx-page--typo" aria-label="Typography Studio">
        <aside className="cx-page__side" aria-label="Text tools">
          <h2 className="cx-page__heading">Text Tools</h2>
          <ul className="cx-toollist">
            {TEXT_TOOLS.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="cx-toollist__btn"
                  disabled={busy !== null}
                  onClick={() => void addTool(t)}
                >
                  <span className="cx-toollist__sample" style={{ fontFamily: fontOf(t.fontId).family }} aria-hidden="true">
                    {t.sample}
                  </span>
                  <span className="cx-toollist__text">
                    <strong>{busy === t.id ? "Adding…" : t.label}</strong>
                    <small>{t.hint}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <h2 className="cx-page__heading cx-page__heading--gap">Text Presets</h2>
          <ul className="cx-presetlist">
            {TEXT_PRESETS.map((p) => {
              const f = fontOf(p.fontId);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="cx-presetcard"
                    disabled={busy !== null}
                    onClick={() => void addPreset(p)}
                  >
                    <span
                      className="cx-presetcard__sample"
                      style={{
                        fontFamily: f.family,
                        fontWeight: f.weight,
                        fontStyle: p.italic ? "italic" : undefined,
                        color: p.color === "#F5F1E8" || p.color === "#ECBE8E" ? p.color : undefined,
                        letterSpacing: p.letterSpacing ? `${p.letterSpacing / 10}px` : undefined,
                      }}
                    >
                      {p.name}
                    </span>
                    <small>{busy === p.id ? "Adding…" : p.sub}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="cx-page__stage" aria-label="Garment typography preview">
          <StudioViewport />
          <div className="cx-hintpill">Click typography on the garment to edit live</div>
        </section>

        <aside className="cx-page__preview cx-page__preview--typo" aria-label="Fonts and text customisation">
          <div className="cx-page__previewhead">
            <span>Font Library</span>
            <span className="cx-page__previewmeta">{fontOf(selectedFontId).label}</span>
          </div>
          <div className="cx-page__previewbody">
            <div className="cx-chips" role="group" aria-label="Font category">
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
            <div className="cx-fontlist" role="radiogroup" aria-label="Font family">
              {fonts.map((f) => {
                const active = selectedFontId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`cx-fontrow${active ? " is-active" : ""}`}
                    onClick={() => pickFont(f.id)}
                  >
                    <span className="cx-fontrow__sample" style={{ fontFamily: f.family, fontWeight: f.weight }}>
                      Ag
                    </span>
                    <span className="cx-fontrow__meta">
                      <strong>{f.label}</strong>
                      <small>{f.category}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="cx-sidecard cx-sidecard--flush" aria-label="Text customisation">
            <header className="cx-sidecard__head">
              <span className="cx-sidecard__eyebrow">Text Customization</span>
              <span className="cx-sidecard__meta">
                {selectedText ? selectedText.name : "No text layer selected"}
              </span>
            </header>
            <div className="cx-sidecard__body">
              <PropertiesPanel />
            </div>
          </div>
        </aside>
      </div>
    </StudioChrome>
  );
}

export { RECENT_FONTS };
