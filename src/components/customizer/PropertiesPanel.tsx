"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  ImageUp,
  Italic,
  Lock,
  LockOpen,
  Trash2,
  Underline,
} from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import {
  placeOnZone,
  removeDecalTint,
  replaceDecalArtwork,
  resetDecalFilters,
  setDecalColor,
  setDecalFilters,
  updateTextDecal,
} from "@/lib/decalActions";
import { FILTER_PRESETS, filtersOf, isFilterActive } from "@/lib/decalFilters";
import { TEXT_FONTS, FONT_CATEGORIES, isSupportedArtworkFile, type FontCategory } from "@/lib/artwork";
import {
  POSITION_PRESETS,
  PLACEMENT_LABELS,
  clampDecalScale,
  clampDecalUV,
  decalResolution,
  decalSizeCm,
  formatCm,
  moveBounds,
  fontSizeFromScale,
  maxScaleForAspect,
  TEXT_MAX_SIZE,
  TEXT_MIN_SIZE,
} from "@/lib/printSpec";
import { ARTWORK_SWATCHES, defaultInkFor } from "@/lib/palette";
import type {
  Decal,
  DecalFilters,
  DecalPlacement,
  TextAlign,
  TextProps,
} from "@/types/customizer";
import { ColorEditor } from "./ColorEditor";

/** Small labelled range control. */
function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className="cx-slider">
      <span className="cx-slider__head">
        <span>{label}</span>
        <span className="cx-slider__val">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Toggle({
  on,
  label,
  title,
  disabled,
  onClick,
  children,
}: {
  on: boolean;
  label: string;
  title?: string;
  disabled?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`cx-toggle${on ? " is-active" : ""}`}
      aria-pressed={on}
      aria-label={label}
      title={title ?? label}
      disabled={disabled}
      onClick={onClick}
    >
      {children ?? label}
    </button>
  );
}

/** Colour filter presets and tone sliders for any artwork layer. */
function FilterBlock({ decal, locked }: { decal: Decal; locked: boolean }) {
  const f = filtersOf(decal);
  const apply = (patch: Partial<DecalFilters>) => void setDecalFilters(decal.id, patch);
  return (
    <div className="cx-block">
      <div className="cx-block__head">
        <h4>Colour filters &amp; tone</h4>
        {isFilterActive(f) ? (
          <button
            type="button"
            className="cx-link"
            disabled={locked}
            onClick={() => void resetDecalFilters(decal.id)}
          >
            Reset
          </button>
        ) : (
          <span className="cx-block__meta">Brightness, contrast</span>
        )}
      </div>
      <div className="cx-btnrow cx-btnrow--4" role="group" aria-label="Colour filter">
        {FILTER_PRESETS.map((p) => (
          <Toggle
            key={p.id}
            on={f.preset === p.id}
            label={p.id === "none" ? "No colour filter" : p.label}
            title={p.id === "none" ? "No colour filter" : p.label}
            disabled={locked}
            onClick={() => apply({ preset: p.id })}
          >
            {p.label}
          </Toggle>
        ))}
      </div>
      <Slider
        label="Brightness"
        value={f.brightness}
        min={50}
        max={150}
        step={1}
        display={`${f.brightness}%`}
        disabled={locked}
        onChange={(v) => apply({ brightness: v })}
      />
      <Slider
        label="Contrast"
        value={f.contrast}
        min={50}
        max={150}
        step={1}
        display={`${f.contrast}%`}
        disabled={locked}
        onChange={(v) => apply({ contrast: v })}
      />
      <Slider
        label="Saturation"
        value={f.saturation}
        min={0}
        max={200}
        step={1}
        display={`${f.saturation}%`}
        disabled={locked}
        onChange={(v) => apply({ saturation: v })}
      />
      <p className="cx-hint">
        Filters render from the original vector or upload. The print stays
        sharp at any size.
      </p>
    </div>
  );
}

const KIND_LABEL: Record<Decal["kind"], string> = {
  image: "Image",
  text: "Text",
  graphic: "Graphic",
};

const ALIGNS: { id: TextAlign; label: string; icon: React.ReactNode }[] = [
  { id: "left", label: "Align left", icon: <AlignLeft size={14} /> },
  { id: "center", label: "Align centre", icon: <AlignCenter size={14} /> },
  { id: "right", label: "Align right", icon: <AlignRight size={14} /> },
];

function activeZoneId(d: Decal): string | null {
  const match = POSITION_PRESETS.find(
    (p) =>
      p.placement === d.placement &&
      Math.abs(p.u - d.positionU) < 0.035 &&
      Math.abs(p.v - d.positionV) < 0.035
  );
  return match?.id ?? null;
}

function movePreview(placement: DecalPlacement): void {
  const st = useCustomizerStore.getState();
  if (placement === "front" || placement === "back") {
    if (st.facing !== placement) st.requestView(placement);
  } else if (st.facing !== "side") {
    st.requestView(placement === "left-sleeve" ? "left" : "side");
  }
}

/**
 * Inspector — every property of the selected layer: placement, position, size,
 * rotation, flip, layer order, colour, and (for text) the full text editor.
 * Every control updates the 3D preview immediately.
 */
export function PropertiesPanel() {
  const decal = useCustomizerStore(
    (s) => s.decals.find((d) => d.id === s.selectedDecalId) ?? null
  );
  const customColors = useCustomizerStore((s) => s.customColors);
  const addCustomColor = useCustomizerStore((s) => s.addCustomColor);
  const garmentColor = useCustomizerStore((s) => s.color);
  const decals = useCustomizerStore((s) => s.decals);

  const replaceRef = useRef<HTMLInputElement>(null);
  const [nameDraft, setNameDraft] = useState("");
  useEffect(() => {
    setNameDraft(decal?.name ?? "");
  }, [decal?.id, decal?.name]);

  const placements = useMemo(
    () => (decal ? POSITION_PRESETS.map((p) => ({ ...p, active: p.id === activeZoneId(decal) })) : []),
    [decal]
  );

  if (!decal) {
    return (
      <section className="cx-props cx-props--empty" aria-label="Selected element properties">
        <h3 className="cx-sect__title">Selected element</h3>
        <p className="cx-empty">
          Nothing selected. Click an artwork or text on the garment, or pick a layer below, to
          edit its position, size, colour and text.
        </p>
        <ul className="cx-tips">
          <li>Drag on the garment to rotate it · scroll to zoom</li>
          <li>Drag artwork to move it · click to select</li>
          <li>Alt+click empty space or press Esc to deselect</li>
        </ul>
      </section>
    );
  }

  const locked = decal.locked;
  const { w, h } = decalSizeCm(decal.scale, decal.aspect);
  const maxScale = maxScaleForAspect(decal.aspect, decal.placement);
  const res = decalResolution(decal);
  const zoneId = activeZoneId(decal);
  const idx = decals.findIndex((d) => d.id === decal.id);
  const update = (patch: Partial<Omit<Decal, "id">>, key?: string) =>
    useCustomizerStore.getState().updateDecal(decal.id, patch, key ? { history: key } : undefined);
  const st = useCustomizerStore.getState();

  const handleReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isSupportedArtworkFile(file)) {
      st.notify("Use a PNG, JPG or SVG file.");
      return;
    }
    await replaceDecalArtwork(decal.id, file);
  };

  const text = decal.text;
  const patchText = (patch: Partial<TextProps>, key: string) => {
    void updateTextDecal(decal.id, patch, `${key}:${decal.id}`);
  };

  const textFontsByCat = FONT_CATEGORIES.filter((c) => c.id !== "all");

  return (
    <section className="cx-props" aria-label="Selected element properties">
      <div className="cx-props__head">
        <span className="cx-layer__thumb cx-props__thumb">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={decal.imageDataUrl} alt="" draggable={false} />
        </span>
        <div className="cx-props__id">
          <input
            className="cx-input cx-input--name"
            value={nameDraft}
            maxLength={34}
            aria-label="Layer name"
            onChange={(e) => {
              setNameDraft(e.target.value);
              const next = e.target.value.trim();
              if (next) update({ name: next }, `name:${decal.id}`);
            }}
            onBlur={() => {
              if (!nameDraft.trim()) setNameDraft(decal.name);
            }}
          />
          <span className="cx-props__meta">
            <span className="cx-badge">{KIND_LABEL[decal.kind]}</span>
            <span>{PLACEMENT_LABELS[decal.placement]}</span>
            <span>
              {formatCm(w)} × {formatCm(h)}
            </span>
          </span>
        </div>
        <button
          type="button"
          className={`cx-iconbtn cx-tip${locked ? " is-on" : ""}`}
          data-tip={locked ? "Unlock layer" : "Lock layer"}
          aria-label={locked ? "Unlock layer" : "Lock layer"}
          aria-pressed={locked}
          onClick={() => st.toggleLock(decal.id)}
        >
          {locked ? <Lock size={15} /> : <LockOpen size={15} />}
        </button>
      </div>

      {locked && (
        <p className="cx-notice">This layer is locked. Unlock it to move, resize or edit it.</p>
      )}
      {!decal.visible && (
        <p className="cx-notice">
          This layer is hidden — it is not shown on the garment or exported.{" "}
          <button
            type="button"
            className="cx-link"
            onClick={() => st.toggleVisible(decal.id)}
          >
            Show it
          </button>
        </p>
      )}
      {res.low && (
        <p className="cx-notice cx-notice--warn">
          Low resolution: {res.dpi} DPI at print size ({decal.pixelWidth} px wide, {res.requiredPx} px
          needed). Use a larger file or an SVG for sharp prints.
        </p>
      )}

      {/* ── Print position ─────────────────────────────────────────────────── */}
      <div className="cx-block">
        <div className="cx-block__head">
          <h4>Print position</h4>
          <span className="cx-block__meta">{zoneId ? "Preset" : "Free position"}</span>
        </div>
        <div className="cx-zones" role="group" aria-label="Print positions">
          {placements.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`cx-zone${p.active ? " is-active" : ""}`}
              aria-pressed={p.active}
              disabled={locked}
              title={`Move to ${p.label.toLowerCase()}`}
              onClick={() => placeOnZone(decal.id, p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Slider
          label="Horizontal · free"
          value={Math.min(
            moveBounds(decal.placement).maxU,
            Math.max(moveBounds(decal.placement).minU, decal.positionU)
          )}
          min={moveBounds(decal.placement).minU}
          max={moveBounds(decal.placement).maxU}
          step={0.005}
          display={`${Math.round(decal.positionU * 100)}%`}
          disabled={locked}
          onChange={(v) =>
            update(
              {
                positionU: clampDecalUV(
                  v,
                  decal.positionV,
                  decal.scale,
                  decal.aspect,
                  decal.placement
                ).u,
              },
              `posu:${decal.id}`
            )
          }
        />
        <Slider
          label="Vertical · free"
          value={Math.min(
            moveBounds(decal.placement).maxV,
            Math.max(moveBounds(decal.placement).minV, decal.positionV)
          )}
          min={moveBounds(decal.placement).minV}
          max={moveBounds(decal.placement).maxV}
          step={0.005}
          display={`${Math.round(decal.positionV * 100)}%`}
          disabled={locked}
          onChange={(v) =>
            update(
              {
                positionV: clampDecalUV(
                  decal.positionU,
                  v,
                  decal.scale,
                  decal.aspect,
                  decal.placement
                ).v,
              },
              `posv:${decal.id}`
            )
          }
        />
        <div className="cx-inline">
          <span>Placement</span>
          <select
            className="cx-select"
            value={decal.placement}
            disabled={locked}
            aria-label="Placement"
            onChange={(e) => {
              update({ placement: e.target.value as DecalPlacement }, `place:${decal.id}:${Date.now()}`);
              movePreview(e.target.value as DecalPlacement);
            }}
          >
            {(Object.keys(PLACEMENT_LABELS) as DecalPlacement[]).map((p) => (
              <option key={p} value={p}>
                {PLACEMENT_LABELS[p]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Transform ──────────────────────────────────────────────────────── */}
      <div className="cx-block">
        <div className="cx-block__head">
          <h4>Size &amp; rotation</h4>
          <span className="cx-block__meta">
            {formatCm(w)} × {formatCm(h)}
          </span>
        </div>
        <Slider
          label="Size"
          value={decal.scale}
          min={0.25}
          max={Math.max(0.25, maxScale)}
          step={0.01}
          display={`${formatCm(w)} wide`}
          disabled={locked}
          onChange={(v) => {
            const next = clampDecalScale(v, decal.aspect, decal.placement);
            if (text) {
              patchText({ fontSize: Math.round(fontSizeFromScale(next) * 100) / 100 }, "size");
            } else {
              update({ scale: next }, `scale:${decal.id}`);
            }
          }}
        />
        <Slider
          label="Rotation"
          value={decal.rotation}
          min={-180}
          max={180}
          step={1}
          display={`${Math.round(decal.rotation)}°`}
          disabled={locked}
          onChange={(v) => update({ rotation: v }, `rot:${decal.id}`)}
        />
        <div className="cx-btnrow">
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--sm"
            disabled={locked}
            onClick={() => update({ rotation: decal.rotation - 15 }, `rot:${decal.id}`)}
          >
            −15°
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--sm"
            disabled={locked}
            onClick={() => update({ rotation: 0 }, `rot:${decal.id}`)}
          >
            Reset 0°
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--sm"
            disabled={locked}
            onClick={() => update({ rotation: decal.rotation + 15 }, `rot:${decal.id}`)}
          >
            +15°
          </button>
        </div>
        <div className="cx-btnrow cx-btnrow--4">
          <Toggle
            on={decal.flipH}
            label="Flip horizontal"
            disabled={locked}
            onClick={() => update({ flipH: !decal.flipH }, `fliph:${decal.id}`)}
          >
            Flip H
          </Toggle>
          <Toggle
            on={decal.flipV}
            label="Flip vertical"
            disabled={locked}
            onClick={() => update({ flipV: !decal.flipV }, `flipv:${decal.id}`)}
          >
            Flip V
          </Toggle>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--sm"
            disabled={idx >= decals.length - 1}
            title="Bring forward"
            onClick={() => st.moveLayer(decal.id, "up")}
          >
            <ArrowUp size={13} aria-hidden="true" /> Forward
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--sm"
            disabled={idx <= 0}
            title="Send backward"
            onClick={() => st.moveLayer(decal.id, "down")}
          >
            <ArrowDown size={13} aria-hidden="true" /> Backward
          </button>
        </div>
        <div className="cx-btnrow cx-btnrow--2">
          <button
            type="button"
            className="cx-btn cx-btn--bronze cx-btn--sm"
            onClick={() => st.duplicateDecal(decal.id)}
          >
            <Copy size={13} aria-hidden="true" /> Duplicate
          </button>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--sm cx-btn--danger"
            onClick={() => st.removeDecal(decal.id)}
          >
            <Trash2 size={13} aria-hidden="true" /> Delete
          </button>
        </div>
      </div>

      {/* ── Text editor ────────────────────────────────────────────────────── */}
      {text && (
        <div className="cx-block">
          <div className="cx-block__head">
            <h4>Text</h4>
            <span className="cx-block__meta">Editable</span>
          </div>
          <label className="cx-field">
            <span className="label-xs">Content</span>
            <textarea
              className="cx-input cx-textarea"
              rows={2}
              maxLength={120}
              value={text.text}
              disabled={locked}
              aria-label="Text content"
              onChange={(e) => patchText({ text: e.target.value }, "textval")}
            />
          </label>
          <label className="cx-field">
            <span className="label-xs">Font</span>
            <select
              className="cx-select"
              value={text.fontId}
              disabled={locked}
              aria-label="Font family"
              onChange={(e) => patchText({ fontId: e.target.value }, "font")}
            >
              {textFontsByCat.map((cat) => (
                <optgroup key={cat.id} label={cat.label}>
                  {TEXT_FONTS.filter((f) => f.category === (cat.id as FontCategory)).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <Slider
            label="Font size"
            value={text.fontSize}
            min={TEXT_MIN_SIZE}
            max={TEXT_MAX_SIZE}
            step={1}
            display={`${Math.round(text.fontSize)}`}
            disabled={locked}
            onChange={(v) => patchText({ fontSize: v }, "fontsize")}
          />

          <div className="cx-btnrow cx-btnrow--wide">
            <Toggle
              on={text.bold}
              label="Bold"
              title="Bold"
              disabled={locked}
              onClick={() => patchText({ bold: !text.bold }, "bold")}
            >
              <Bold size={14} />
            </Toggle>
            <Toggle
              on={text.italic}
              label="Italic"
              title="Italic"
              disabled={locked}
              onClick={() => patchText({ italic: !text.italic }, "italic")}
            >
              <Italic size={14} />
            </Toggle>
            <Toggle
              on={text.underline}
              label="Underline"
              title="Underline"
              disabled={locked}
              onClick={() => patchText({ underline: !text.underline }, "underline")}
            >
              <Underline size={14} />
            </Toggle>
            <span className="cx-btnrow__sep" aria-hidden="true" />
            {ALIGNS.map((a) => (
              <Toggle
                key={a.id}
                on={text.align === a.id}
                label={a.label}
                title={a.label}
                disabled={locked}
                onClick={() => patchText({ align: a.id }, "align")}
              >
                {a.icon}
              </Toggle>
            ))}
          </div>

          <Slider
            label="Letter spacing"
            value={text.letterSpacing}
            min={0}
            max={40}
            step={0.5}
            display={`${text.letterSpacing}`}
            disabled={locked}
            onChange={(v) => patchText({ letterSpacing: v }, "spacing")}
          />
          <Slider
            label="Curve"
            value={text.curve}
            min={-100}
            max={100}
            step={1}
            display={text.curve === 0 ? "Straight" : text.curve > 0 ? `Arch ${text.curve}` : `Valley ${Math.abs(text.curve)}`}
            disabled={locked}
            onChange={(v) => patchText({ curve: v }, "curve")}
          />
          <p className="cx-hint">Curved text follows an arc — works best on a single line.</p>

          <div className="cx-sublock">
            <ColorEditor
              label="Text colour"
              value={text.color}
              presets={ARTWORK_SWATCHES}
              recent={customColors}
              onChange={(hex) => patchText({ color: hex }, "tcolor")}
              onCommit={addCustomColor}
            />
          </div>

          <div className="cx-sublock">
            <div className="cx-block__head">
              <h5>Outline</h5>
              <Toggle
                on={text.outline}
                label="Toggle text outline"
                disabled={locked}
                onClick={() => patchText({ outline: !text.outline }, "outline")}
              >
                {text.outline ? "On" : "Off"}
              </Toggle>
            </div>
            {text.outline && (
              <>
                <ColorEditor
                  label="Outline colour"
                  compact
                  value={text.outlineColor}
                  presets={ARTWORK_SWATCHES}
                  onChange={(hex) => patchText({ outlineColor: hex }, "ocolor")}
                />
                <Slider
                  label="Outline width"
                  value={text.outlineWidth}
                  min={0.5}
                  max={12}
                  step={0.5}
                  display={`${text.outlineWidth}`}
                  disabled={locked}
                  onChange={(v) => patchText({ outlineWidth: v }, "owidth")}
                />
              </>
            )}
          </div>

          <div className="cx-sublock">
            <div className="cx-block__head">
              <h5>Shadow</h5>
              <Toggle
                on={text.shadow}
                label="Toggle text shadow"
                disabled={locked}
                onClick={() => patchText({ shadow: !text.shadow }, "shadow")}
              >
                {text.shadow ? "On" : "Off"}
              </Toggle>
            </div>
            {text.shadow && (
              <>
                <ColorEditor
                  label="Shadow colour"
                  compact
                  value={text.shadowColor}
                  presets={[
                    { hex: "#000000", label: "Black" },
                    { hex: "#3A3A3A", label: "Charcoal" },
                    { hex: "#C5A059", label: "Bronze" },
                    { hex: "#B3202A", label: "Crimson" },
                    { hex: "#F5F1E8", label: "Bone" },
                  ]}
                  onChange={(hex) => patchText({ shadowColor: hex }, "scolor")}
                />
                <Slider
                  label="Shadow blur"
                  value={text.shadowBlur}
                  min={0}
                  max={30}
                  step={1}
                  display={`${text.shadowBlur}`}
                  disabled={locked}
                  onChange={(v) => patchText({ shadowBlur: v }, "sblur")}
                />
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Colour filters & tone ──────────────────────────────────────────── */}
      <FilterBlock decal={decal} locked={locked} />

      {/* ── Artwork colour / tint ──────────────────────────────────────────── */}
      {decal.kind === "graphic" && (
        <div className="cx-block">
          <div className="cx-block__head">
            <h4>Artwork colour</h4>
            <span className="cx-block__meta">Tints the graphic</span>
          </div>
          <ColorEditor
            label="Graphic colour"
            compact
            value={decal.color ?? defaultInkFor(garmentColor)}
            presets={ARTWORK_SWATCHES}
            recent={customColors}
            onChange={(hex) => void setDecalColor(decal.id, hex)}
            onCommit={addCustomColor}
          />
        </div>
      )}

      {decal.kind === "image" && (
        <div className="cx-block">
          <div className="cx-block__head">
            <h4>Artwork</h4>
            <span className="cx-block__meta">PNG · JPG · SVG</span>
          </div>
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--block cx-btn--sm"
            disabled={locked}
            onClick={() => replaceRef.current?.click()}
          >
            <ImageUp size={14} aria-hidden="true" /> Replace artwork…
          </button>
          <input
            ref={replaceRef}
            type="file"
            accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
            className="cx-visually-hidden"
            tabIndex={-1}
            onChange={(e) => void handleReplace(e)}
          />
          <div className="cx-sublock">
            <div className="cx-block__head">
              <h5>Recolour (silhouette tint)</h5>
              {decal.color && (
                <button
                  type="button"
                  className="cx-link"
                  onClick={() => void removeDecalTint(decal.id)}
                >
                  Remove tint
                </button>
              )}
            </div>
            <ColorEditor
              label="Tint colour"
              compact
              value={decal.color ?? defaultInkFor(garmentColor)}
              presets={ARTWORK_SWATCHES}
              recent={customColors}
              onChange={(hex) => void setDecalColor(decal.id, hex)}
              onCommit={addCustomColor}
            />
            <p className="cx-hint">Tint turns a logo or photo into a single-colour print.</p>
          </div>
        </div>
      )}

      {decal.kind === "graphic" && (
        <div className="cx-block">
          <button
            type="button"
            className="cx-btn cx-btn--ghost cx-btn--block cx-btn--sm"
            disabled={locked || decal.svgMarkup === undefined}
            onClick={() => replaceRef.current?.click()}
          >
            <ImageUp size={14} aria-hidden="true" /> Replace graphic with a file…
          </button>
          <input
            ref={replaceRef}
            type="file"
            accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
            className="cx-visually-hidden"
            tabIndex={-1}
            onChange={(e) => void handleReplace(e)}
          />
        </div>
      )}
    </section>
  );
}
