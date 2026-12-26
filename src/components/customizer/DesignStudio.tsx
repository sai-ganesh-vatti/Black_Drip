"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  ChevronLeft,
  Copy,
  CopyPlus,
  Download,
  Eraser,
  Eye,
  FlipHorizontal2,
  FolderOpen,
  LayoutGrid,
  LayoutTemplate,
  Palette,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import type { StudioTool } from "@/types/customizer";
import { StudioChrome } from "./StudioChrome";
import { PRINT_W_CM, PRINT_H_CM } from "@/lib/printSpec";
import { StudioViewport } from "./StudioViewport";
import { StudioInspector } from "./StudioInspector";
import { FabricPicker } from "./FabricPicker";
import { ColorEditor } from "./ColorEditor";
import { DesignsPanel } from "./DesignsPanel";
import {
  activePlacement,
  addArtworkFromFiles,
  addGraphicDecal,
  addSvgOverlay,
  addTextDecal,
  applyTemplate,
} from "@/lib/decalActions";
import {
  DEFAULT_FONT_ID,
  TEXT_FONTS,
  isSupportedArtworkFile,
} from "@/lib/artwork";
import { DEFAULT_SEARCH_FILTERS, searchObjects } from "@/lib/objectSearch";
import { TEMPLATES } from "@/lib/templates";
import { PATTERNS, patternPreviewUrl, patternSvgForPlacement } from "@/lib/patterns";
import {
  ARTWORK_SWATCHES,
  GARMENT_PALETTE,
  defaultInkFor,
} from "@/lib/palette";
import { GARMENT_FIT_NOTE, GARMENT_LABELS } from "@/lib/garmentMeta";

const TOOLS: { id: StudioTool; label: string; icon: React.ReactNode }[] = [
  { id: "uploads", label: "Uploads", icon: <Upload size={20} aria-hidden="true" /> },
  { id: "graphics", label: "Graphics", icon: <Sparkles size={20} aria-hidden="true" /> },
  { id: "text", label: "Text", icon: <Type size={20} aria-hidden="true" /> },
  { id: "elements", label: "Elements", icon: <Shapes size={20} aria-hidden="true" /> },
  { id: "templates", label: "Templates", icon: <LayoutGrid size={20} aria-hidden="true" /> },
  { id: "patterns", label: "Patterns", icon: <LayoutTemplate size={20} aria-hidden="true" /> },
  { id: "colours", label: "Colours", icon: <Palette size={20} aria-hidden="true" /> },
  { id: "designs", label: "My Designs", icon: <FolderOpen size={20} aria-hidden="true" /> },
];

/** Small row of ink swatches for new artwork. */
function InkRow({ ink, setInk }: { ink: string; setInk: (hex: string) => void }) {
  return (
    <div className="cx-inks" role="group" aria-label="Artwork colour for new items">
      {ARTWORK_SWATCHES.slice(0, 6).map((c) => (
        <button
          key={c.hex}
          type="button"
          className={`cx-ink${ink.toLowerCase() === c.hex.toLowerCase() ? " is-active" : ""}`}
          style={{ backgroundColor: c.hex }}
          title={c.label}
          aria-label={c.label}
          aria-pressed={ink.toLowerCase() === c.hex.toLowerCase()}
          onClick={() => setInk(c.hex)}
        />
      ))}
      <label className="cx-ink cx-ink--custom" title="Custom artwork colour">
        <input
          type="color"
          value={ink}
          aria-label="Custom artwork colour"
          onChange={(e) => setInk(e.target.value.toUpperCase())}
        />
      </label>
    </div>
  );
}

// ── Drawer contents (one per tool) ────────────────────────────────────────────

function UploadsDrawer() {
  const fileRef = useRef<HTMLInputElement>(null);
  const garmentColor = useCustomizerStore((s) => s.color);
  const [busy, setBusy] = useState(false);
  const [ink, setInk] = useState<string | null>(null);
  const activeInk = ink ?? defaultInkFor(garmentColor);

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

  return (
    <div className="cx-drawer__body">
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
          <small>PNG · JPG · SVG. Or drop files on the garment.</small>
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
      <div>
        <p className="cx-drawer__label">New artwork colour</p>
        <InkRow ink={activeInk} setInk={setInk} />
      </div>
      <p className="cx-hint">Uploaded files become editable layers on the side you are viewing.</p>
    </div>
  );
}

function GraphicsDrawer() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const [ink, setInk] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const activeInk = ink ?? defaultInkFor(garmentColor);
  const items = useMemo(
    () => searchObjects(query, DEFAULT_SEARCH_FILTERS),
    [query]
  );

  const handleAdd = async (id: string) => {
    if (adding) return;
    setAdding(id);
    await addGraphicDecal({ graphicId: id, color: activeInk, placement: undefined });
    setAdding(null);
  };

  return (
    <div className="cx-drawer__body">
      <label className="cx-drawer__search">
        <Search size={14} aria-hidden="true" />
        <input
          type="search"
          value={query}
          placeholder="Search anything to add to your design..."
          aria-label="Search objects to add to your design"
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p className="cx-drawer__label" aria-live="polite">
        {query.trim() !== ""
          ? `${items.length} ${items.length === 1 ? "result" : "results"}`
          : "Popular objects"}
      </p>
      {items.length === 0 ? (
        <p className="cx-drawer__note">
          No objects match your search. Open the Graphics Library to use
          filters.
        </p>
      ) : (
        <div className="cx-drawer__grid">
          {items.map((g) => (
            <button
              key={g.id}
              type="button"
              className="cx-asset"
              title={`Add ${g.name}`}
              aria-label={`Add ${g.name}`}
              disabled={adding !== null}
              onClick={() => void handleAdd(g.id)}
            >
              <span className="cx-asset__img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={patternPreviewUrl(g.svg, activeInk)}
                  alt=""
                  draggable={false}
                />
              </span>
              <span className="cx-asset__name">
                {adding === g.id ? "Adding…" : g.name}
              </span>
            </button>
          ))}
        </div>
      )}
      <div>
        <p className="cx-drawer__label">Artwork colour</p>
        <InkRow ink={activeInk} setInk={setInk} />
      </div>
      <button
        type="button"
        className="cx-link cx-drawer__link"
        onClick={() => useCustomizerStore.getState().setSection("graphics")}
      >
        Open Graphics Library →
      </button>
      <p className="cx-drawer__note">
        <strong>Print spec</strong>
        300 DPI · vector SVG &amp; transparent PNG recommended for DTG.
      </p>
    </div>
  );
}

function TextDrawer() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const [text, setText] = useState("");
  const [fontId, setFontId] = useState(DEFAULT_FONT_ID);
  const [ink, setInk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const activeInk = ink ?? defaultInkFor(garmentColor);
  const font = TEXT_FONTS.find((f) => f.id === fontId) ?? TEXT_FONTS[0];

  const handleAdd = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const ok = await addTextDecal({ text, fontId, color: activeInk });
    setBusy(false);
    if (ok) setText("");
  };

  return (
    <div className="cx-drawer__body">
      <textarea
        className="cx-input cx-textarea"
        value={text}
        rows={3}
        maxLength={120}
        placeholder={"e.g. BLACK DRIP\nnew line for stacked text"}
        aria-label="Custom text"
        onChange={(e) => setText(e.target.value)}
      />
      <div
        className="cx-text-preview"
        style={{ fontFamily: font.family, fontWeight: font.weight }}
        aria-hidden="true"
      >
        {text.trim() ? text : "PREVIEW"}
      </div>
      <label className="cx-field">
        <span className="cx-drawer__label">Font</span>
        <select
          className="cx-select"
          value={fontId}
          aria-label="Font"
          onChange={(e) => setFontId(e.target.value)}
        >
          {TEXT_FONTS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="cx-drawer__label">Text colour</p>
        <InkRow ink={activeInk} setInk={setInk} />
      </div>
      <button
        type="button"
        className="cx-btn cx-btn--primary cx-btn--block"
        disabled={!text.trim() || busy}
        onClick={() => void handleAdd()}
      >
        {busy ? "Adding…" : "Add text"}
      </button>
      <button
        type="button"
        className="cx-link cx-drawer__link"
        onClick={() => useCustomizerStore.getState().setSection("typography")}
      >
        Open Typography Studio →
      </button>
    </div>
  );
}

function ElementsDrawer() {
  const garment = useCustomizerStore((s) => s.activeGarment);
  return (
    <div className="cx-drawer__body">
      <div className="cx-garment-card">
        <span className="cx-garment-card__name">
          {GARMENT_LABELS[garment] ?? "Oversized Tee"}
        </span>
        <span className="cx-garment-card__meta">{GARMENT_FIT_NOTE}</span>
        <span className="cx-garment-card__meta">
          Tee only for now — hoodies and bombers are coming.
        </span>
      </div>
      <FabricPicker />
    </div>
  );
}

function TemplatesDrawer() {
  const [busy, setBusy] = useState<string | null>(null);
  const handleApply = async (id: string) => {
    if (busy) return;
    setBusy(id);
    await applyTemplate(id);
    setBusy(null);
  };
  return (
    <div className="cx-drawer__body">
      <ul className="cx-tpl-compact">
        {TEMPLATES.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className="cx-tpl-compact__btn"
              disabled={busy !== null}
              onClick={() => void handleApply(t.id)}
              title={t.description}
            >
              <span className="cx-tpl__swatches" aria-hidden="true">
                {t.palette.map((hex) => (
                  <i key={hex} style={{ backgroundColor: hex }} />
                ))}
              </span>
              <span className="cx-tpl-compact__name">
                {busy === t.id ? "Applying…" : t.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="cx-link cx-drawer__link"
        onClick={() => useCustomizerStore.getState().setSection("templates")}
      >
        Open Templates Gallery →
      </button>
    </div>
  );
}

function PatternsDrawer() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const [ink, setInk] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const activeInk = ink ?? defaultInkFor(garmentColor);

  const handleAdd = async (id: string) => {
    if (busy) return;
    const p = PATTERNS.find((x) => x.id === id);
    if (!p) return;
    setBusy(id);
    await addSvgOverlay({
      svg: patternSvgForPlacement(p, activePlacement()),
      name: p.name,
      color: activeInk,
      fill: true,
    });
    setBusy(null);
  };

  return (
    <div className="cx-drawer__body">
      <div className="cx-drawer__grid">
        {PATTERNS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="cx-asset"
            title={p.description}
            aria-label={`Add ${p.name} pattern`}
            disabled={busy !== null}
            onClick={() => void handleAdd(p.id)}
          >
            <span className="cx-asset__img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={patternPreviewUrl(p.svg, activeInk)} alt="" draggable={false} />
            </span>
            <span className="cx-asset__name">{busy === p.id ? "Adding…" : p.name}</span>
          </button>
        ))}
      </div>
      <div>
        <p className="cx-drawer__label">Pattern ink</p>
        <InkRow ink={activeInk} setInk={setInk} />
      </div>
      <button
        type="button"
        className="cx-link cx-drawer__link"
        onClick={() => useCustomizerStore.getState().setSection("patterns")}
      >
        Open Patterns Studio →
      </button>
    </div>
  );
}

function ColoursDrawer() {
  const color = useCustomizerStore((s) => s.color);
  const setColor = useCustomizerStore((s) => s.setColor);
  const customColors = useCustomizerStore((s) => s.customColors);
  const addCustomColor = useCustomizerStore((s) => s.addCustomColor);
  return (
    <div className="cx-drawer__body">
      <ColorEditor
        label="Garment colour"
        value={color}
        onChange={setColor}
        onCommit={addCustomColor}
        presets={GARMENT_PALETTE}
        recent={customColors}
      />
    </div>
  );
}

function DesignsDrawer() {
  const decalCount = useCustomizerStore((s) => s.decals.length);
  const handleReset = () => {
    const st = useCustomizerStore.getState();
    st.resetDesign();
    st.notify("Design reset — Undo brings it back.");
  };
  const handleClear = () => {
    const st = useCustomizerStore.getState();
    if (st.decals.length === 0) return;
    st.clearArtwork();
    st.notify("All artwork cleared — Undo brings it back.");
  };
  return (
    <div className="cx-drawer__body">
      <div className="cx-drawer__actions">
        <button type="button" className="cx-btn cx-btn--ghost cx-btn--sm" onClick={handleReset}>
          <RotateCcw size={13} aria-hidden="true" /> Reset design
        </button>
        <button
          type="button"
          className="cx-btn cx-btn--ghost cx-btn--sm"
          disabled={decalCount === 0}
          onClick={handleClear}
        >
          <Eraser size={13} aria-hidden="true" /> Clear artwork
        </button>
        <button
          type="button"
          className="cx-btn cx-btn--ghost cx-btn--sm"
          onClick={() => useCustomizerStore.getState().duplicateDesign()}
        >
          <CopyPlus size={13} aria-hidden="true" /> Duplicate design
        </button>
      </div>
      <DesignsPanel />
    </div>
  );
}

const DRAWER_TITLES: Record<StudioTool, string> = {
  uploads: "Uploads",
  graphics: "Graphics",
  text: "Text",
  elements: "Elements",
  templates: "Templates",
  patterns: "Patterns",
  colours: "Colours",
  designs: "My Designs",
};

/**
 * 3D Studio section — left tool rail with the context asset drawer, the live
 * 3D viewport and the Inspector. Layout follows the Black Drip studio design.
 */
export function DesignStudio() {
  const tool = useCustomizerStore((s) => s.tool);
  const setTool = useCustomizerStore((s) => s.setTool);
  const [drawerOpen, setDrawerOpen] = useState(true);

  const drawer = useMemo(() => {
    switch (tool) {
      case "uploads":
        return <UploadsDrawer />;
      case "graphics":
        return <GraphicsDrawer />;
      case "text":
        return <TextDrawer />;
      case "elements":
        return <ElementsDrawer />;
      case "templates":
        return <TemplatesDrawer />;
      case "patterns":
        return <PatternsDrawer />;
      case "colours":
        return <ColoursDrawer />;
      case "designs":
        return <DesignsDrawer />;
    }
  }, [tool]);

  const canUndo = useCustomizerStore((s) => s.past.length > 0);
  const canRedo = useCustomizerStore((s) => s.future.length > 0);
  const decals = useCustomizerStore((s) => s.decals);
  const selectedDecalId = useCustomizerStore((s) => s.selectedDecalId);
  const selected = decals.find((d) => d.id === selectedDecalId) ?? null;
  const editable = selected && !selected.locked;
  const facing = useCustomizerStore((s) => s.facing);
  const color = useCustomizerStore((s) => s.color);

  const chrome = (
    <StudioChrome
      project
      center={
        <div className="cx-top__history" role="group" aria-label="History">
          <button
            type="button"
            className="cx-top__icon"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={() => useCustomizerStore.getState().undo()}
          >
            <Undo2 size={18} aria-hidden="true" />
          </button>
          <span aria-hidden="true" />
          <button
            type="button"
            className="cx-top__icon"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            disabled={!canRedo}
            onClick={() => useCustomizerStore.getState().redo()}
          >
            <Redo2 size={18} aria-hidden="true" />
          </button>
        </div>
      }
      right={
        <>
          <button
            type="button"
            className="cx-topbtn"
            onClick={() => useCustomizerStore.getState().setShowcase(true)}
          >
            <Eye size={15} aria-hidden="true" />
            Preview
          </button>
          <button
            type="button"
            className="cx-topbtn cx-topbtn--save"
            onClick={() => useCustomizerStore.getState().saveDesign()}
          >
            <Save size={15} aria-hidden="true" />
            Save Design
          </button>
          <button
            type="button"
            className="cx-topbtn cx-topbtn--primary"
            onClick={() => useCustomizerStore.getState().setSection("export")}
          >
            <Download size={15} aria-hidden="true" />
            Export
          </button>
        </>
      }
    >
    <div className="cx-studio">
      <aside className="cx-toolrail" aria-label="Studio tools">
        <nav className="cx-toolrail__nav" aria-label="Studio tools">
          {TOOLS.map((t) => {
            const active = tool === t.id && drawerOpen;
            return (
              <button
                key={t.id}
                type="button"
                className={`cx-toolbtn${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => {
                  if (tool === t.id) setDrawerOpen((v) => !v);
                  else {
                    setTool(t.id);
                    setDrawerOpen(true);
                  }
                }}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {drawerOpen && (
        <div className="cx-drawer" aria-label={`${DRAWER_TITLES[tool]} drawer`}>
          <div className="cx-drawer__head">
            <h2>{DRAWER_TITLES[tool]}</h2>
            <button
              type="button"
              className="cx-iconbtn cx-iconbtn--sm"
              aria-label="Collapse tool drawer"
              title="Collapse tool drawer"
              onClick={() => setDrawerOpen(false)}
            >
              <ChevronLeft size={16} />
            </button>
          </div>
          {drawer}
        </div>
      )}

      <div className="cx-studio__main">
        <div className="cx-stage">
          <StudioViewport showGuide />

          <div className="cx-floatbar" role="toolbar" aria-label="Selected layer actions">
            <button
              type="button"
              title="Centre horizontally"
              aria-label="Centre horizontally"
              disabled={!editable}
              onClick={() =>
                selected &&
                useCustomizerStore.getState().updateDecal(selected.id, { positionU: 0.5 })
              }
            >
              <AlignCenter size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Flip horizontally"
              aria-label="Flip horizontally"
              aria-pressed={!!selected?.flipH}
              className={selected?.flipH ? "is-active" : undefined}
              disabled={!editable}
              onClick={() =>
                selected &&
                useCustomizerStore.getState().updateDecal(selected.id, { flipH: !selected.flipH })
              }
            >
              <FlipHorizontal2 size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Duplicate layer"
              aria-label="Duplicate layer"
              disabled={!editable}
              onClick={() => selected && useCustomizerStore.getState().duplicateDecal(selected.id)}
            >
              <Copy size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Reset rotation"
              aria-label="Reset rotation"
              disabled={!editable || selected?.rotation === 0}
              onClick={() =>
                selected && useCustomizerStore.getState().updateDecal(selected.id, { rotation: 0 })
              }
            >
              <RotateCcw size={16} aria-hidden="true" />
            </button>
            <span aria-hidden="true" />
            <button
              type="button"
              title="Delete layer"
              aria-label="Delete layer"
              className="is-danger"
              disabled={!editable}
              onClick={() => selected && useCustomizerStore.getState().removeDecal(selected.id)}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <footer className="cx-bottombar" aria-label="Garment controls">
          <div className="cx-bottombar__group" role="group" aria-label="Garment type">
            <span className="cx-garment-chip is-active">Oversized T-Shirt</span>
            <span className="cx-garment-chip is-disabled" title="Tee only for now — more fits are coming.">
              Hoodie
            </span>
            <span className="cx-garment-chip is-disabled" title="Tee only for now — more fits are coming.">
              Sweatshirt
            </span>
          </div>

          <div className="cx-bottombar__group" role="group" aria-label="Fabric colour">
            <span className="cx-bottombar__label">Fabric colour</span>
            {GARMENT_PALETTE.map((c) => {
              const active = c.hex.toLowerCase() === color.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  className={`cx-colordot${active ? " is-active" : ""}`}
                  style={{ backgroundColor: c.hex }}
                  title={c.label}
                  aria-label={c.label}
                  aria-pressed={active}
                  onClick={() => useCustomizerStore.getState().setColor(c.hex)}
                />
              );
            })}
          </div>

          <div className="cx-bottombar__group cx-bottombar__group--views" role="group" aria-label="Garment side">
            <button
              type="button"
              className={`cx-segbtn${facing !== "back" ? " is-active" : ""}`}
              aria-pressed={facing !== "back"}
              onClick={() => useCustomizerStore.getState().setFacing("front")}
            >
              Front
            </button>
            <button
              type="button"
              className={`cx-segbtn${facing === "back" ? " is-active" : ""}`}
              aria-pressed={facing === "back"}
              onClick={() => useCustomizerStore.getState().setFacing("back")}
            >
              Back
            </button>
          </div>

          <span className="cx-bottombar__size">
            {PRINT_W_CM.toFixed(1)} × {PRINT_H_CM.toFixed(1)} cm
          </span>
        </footer>
      </div>

      <StudioInspector />
    </div>
    </StudioChrome>
  );

  return chrome;
}
