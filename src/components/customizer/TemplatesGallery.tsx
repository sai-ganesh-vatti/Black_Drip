"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { StudioChrome } from "./StudioChrome";
import { useCustomizerStore } from "@/store/customizerStore";
import { applyTemplate } from "@/lib/decalActions";
import { TEMPLATES, type TemplateDef, type TemplateItem } from "@/lib/templates";
import { graphicById } from "@/lib/graphics";
import { fontById } from "@/lib/artwork";

function itemLabel(item: TemplateItem): string {
  if (item.kind === "text") return item.text.text;
  return item.name ?? graphicById(item.graphicId)?.name ?? "Graphic";
}

function itemPlacement(item: TemplateItem): "front" | "back" {
  return item.placement === "back" ? "back" : "front";
}

function TemplatePreview({ tpl, small = false }: { tpl: TemplateDef; small?: boolean }) {
  const ink = tpl.palette[1] ?? "#ECBE8E";
  return (
    <div
      className={`cx-tplprev${small ? " cx-tplprev--sm" : ""}`}
      style={{
        backgroundColor: tpl.garmentColor,
        color: ink,
      }}
      aria-hidden="true"
    >
      <span className="cx-tplprev__garment" />
      <span className="cx-tplprev__label" style={{ color: ink }}>
        {tpl.name}
      </span>
    </div>
  );
}

/**
 * Templates Gallery — filterable card grid with a detail panel that applies
 * the template to the live design.
 */
export function TemplatesGallery() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [order, setOrder] = useState<"featured" | "trending">("featured");
  const [selectedId, setSelectedId] = useState(TEMPLATES[0]?.id ?? "");
  const [busy, setBusy] = useState(false);

  const categories = useMemo(() => {
    const names = Array.from(new Set(TEMPLATES.map((t) => t.name)));
    return ["all", ...names];
  }, []);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = TEMPLATES.filter((t) => {
      const catLabel = cat === "all" ? "" : cat;
      return (
        (catLabel === "" || t.name === catLabel) &&
        (q === "" ||
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q))
      );
    });
    return order === "trending" ? [...list].reverse() : list;
  }, [query, cat, order]);

  const selected = TEMPLATES.find((t) => t.id === selectedId) ?? items[0] ?? TEMPLATES[0];

  const handleCustomize = async (id: string) => {
    if (busy) return;
    setBusy(true);
    const ok = await applyTemplate(id);
    setBusy(false);
    if (ok) useCustomizerStore.getState().setSection("studio");
  };

  const frontItems = selected.items.filter((i) => itemPlacement(i) === "front");
  const backItems = selected.items.filter((i) => itemPlacement(i) === "back");
  const graphicItems = selected.items.filter((i) => i.kind === "graphic");
  const textItems = selected.items.filter((i) => i.kind === "text");

  return (
    <StudioChrome
      title="Explore Design Templates"
      center={
        <label className="cx-topsearch">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="Search templates…"
            aria-label="Search templates"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      }
      right={
        <div className="cx-tabs" role="group" aria-label="Template order">
          <button
            type="button"
            className={`cx-tabs__btn${order === "featured" ? " is-active" : ""}`}
            aria-pressed={order === "featured"}
            onClick={() => setOrder("featured")}
          >
            Featured Templates
          </button>
          <button
            type="button"
            className={`cx-tabs__btn${order === "trending" ? " is-active" : ""}`}
            aria-pressed={order === "trending"}
            onClick={() => setOrder("trending")}
          >
            Trending Designs
          </button>
        </div>
      }
    >
      <div className="cx-page" aria-label="Templates Gallery">
        <section className="cx-page__main cx-page__main--tpl" aria-label="Templates">
          <div className="cx-chiprow" role="group" aria-label="Template categories">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={`cx-chip${cat === c ? " is-active" : ""}`}
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
              >
                {c === "all" ? "All Templates" : c}
              </button>
            ))}
          </div>

          <div className="cx-page__toolbar">
            <span className="cx-page__eyebrow">
              {order === "featured" ? "Featured Templates" : "Trending Designs"}
            </span>
            <span className="cx-page__meta">
              <strong>{items.length}</strong> {items.length === 1 ? "drop" : "drops"}
            </span>
          </div>

          {items.length === 0 ? (
            <p className="cx-empty">No templates match this filter.</p>
          ) : (
            <div className="cx-cardgrid cx-cardgrid--tpl" role="list">
              {items.map((t) => (
                <div
                  key={t.id}
                  role="listitem"
                  className={`cx-gcard cx-tcard${selected.id === t.id ? " is-selected" : ""}`}
                >
                  <button
                    type="button"
                    className="cx-gcard__view cx-gcard__view--tpl"
                    aria-label={`View ${t.name}`}
                    onClick={() => setSelectedId(t.id)}
                  >
                    <TemplatePreview tpl={t} />
                  </button>
                  <div className="cx-gcard__body">
                    <span className="cx-gcard__name">{t.name}</span>
                    <span className="cx-gcard__cat">
                      {t.palette.length} colours · {t.items.length} elements
                    </span>
                    <button
                      type="button"
                      className="cx-gcard__add"
                      onClick={() => setSelectedId(t.id)}
                    >
                      Customize
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="cx-page__preview" aria-label="Template detail">
          <div className="cx-page__previewhead">
            <span>Template Detail</span>
            <span className="cx-badge">{selected.name}</span>
          </div>
          <div className="cx-page__previewbody">
            <div className="cx-tpldetail__sides">
              <div className="cx-tpldetail__side">
                <TemplatePreview tpl={selected} small />
                <span>Front</span>
              </div>
              <div className="cx-tpldetail__side">
                <TemplatePreview tpl={selected} small />
                <span>Back</span>
              </div>
            </div>

            <h3 className="cx-page__title">{selected.name}</h3>
            <p className="cx-page__sub">{selected.description}</p>

            <div className="cx-infocard">
              <span className="cx-infocard__label">Colour Combinations</span>
              <div className="cx-swatches">
                {selected.palette.map((hex) => (
                  <span key={hex} className="cx-swatch">
                    <i style={{ backgroundColor: hex }} />
                    <code>{hex}</code>
                  </span>
                ))}
              </div>
            </div>

            <div className="cx-infocard">
              <span className="cx-infocard__label">Included Graphic Elements</span>
              {graphicItems.length === 0 && <p className="cx-infocard__note">Type only.</p>}
              <ul className="cx-infolist">
                {graphicItems.map((g, i) => (
                  <li key={`${itemLabel(g)}-${i}`}>
                    {itemLabel(g)}
                    <span>{itemPlacement(g)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="cx-infocard">
              <span className="cx-infocard__label">Typography Details</span>
              {textItems.length === 0 && <p className="cx-infocard__note">No text layers.</p>}
              <ul className="cx-infolist">
                {textItems.map((t, i) => (
                  <li key={`${itemLabel(t)}-${i}`}>
                    {itemLabel(t)}
                    <span>
                      {t.kind === "text" && t.text.fontId
                        ? fontById(t.text.fontId).label
                        : "Font"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="cx-infocard__note">
                {frontItems.length} front · {backItems.length} back elements
              </p>
            </div>

            <button
              type="button"
              className="cx-btn cx-btn--primary cx-btn--block"
              disabled={busy}
              onClick={() => void handleCustomize(selected.id)}
            >
              {busy ? "Applying…" : "Customize This Design"}
            </button>
            <p className="cx-hint">Replaces the canvas with this template as editable layers.</p>
          </div>
        </aside>
      </div>
    </StudioChrome>
  );
}
