"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Heart,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { StudioChrome } from "./StudioChrome";
import { useCustomizerStore } from "@/store/customizerStore";
import { patternPreviewUrl } from "@/lib/patterns";
import { ARTWORK_SWATCHES, defaultInkFor } from "@/lib/palette";
import { addArtworkFromFiles, addGraphicDecal } from "@/lib/decalActions";
import { isSupportedArtworkFile } from "@/lib/artwork";
import {
  ALL_OBJECTS,
  DEFAULT_SEARCH_FILTERS,
  OBJECT_SUBJECTS,
  OBJECT_TYPES,
  SUBJECT_LABELS,
  TYPE_LABELS,
  searchObjects,
  subjectCounts,
  type ObjectSearchFilters,
} from "@/lib/objectSearch";
import type { LibraryObject, ObjectType } from "@/lib/objectLibrary";

const FAV_KEY = "black-drip-favourites-v1";

/** Favourites stored on this device, so they survive a reload. */
function useFavourites() {
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAV_KEY);
      const arr: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) {
        setIds(new Set(arr.filter((x): x is string => typeof x === "string")));
      }
    } catch {
      // ignore unreadable storage
    }
  }, []);

  const toggle = (id: string) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(FAV_KEY, JSON.stringify([...next]));
      } catch {
        // storage full or blocked — favourites still work for this session
      }
      return next;
    });
  };

  return { ids, toggle };
}

const SUGGESTIONS = [
  "skull",
  "dragon",
  "butterfly",
  "rose",
  "guitar",
  "anime",
  "gothic",
  "basketball",
];

const SKELETON_COUNT = 8;

/**
 * Graphics Library — searchable object library with a prominent search bar,
 * type and style filters, subject categories, favourites, and a preview
 * panel. "Add to Design" places the object on the active garment area.
 */
export function GraphicsLibrary() {
  const garmentColor = useCustomizerStore((s) => s.color);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ObjectSearchFilters>(DEFAULT_SEARCH_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ink, setInk] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [results, setResults] = useState<LibraryObject[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const { ids: favIds, toggle: toggleFav } = useFavourites();
  const activeInk = ink ?? defaultInkFor(garmentColor);
  const counts = useMemo(() => subjectCounts(), []);

  // Debounced, guarded search. Shows a loading state while it runs.
  useEffect(() => {
    setStatus("loading");
    setError(null);
    const timer = window.setTimeout(() => {
      try {
        setResults(searchObjects(query, filters, favIds));
        setStatus("ready");
      } catch (err) {
        setError(err instanceof Error ? err.message : "The library search failed.");
        setStatus("error");
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query, filters, favIds, attempt]);

  const selected =
    results.find((o) => o.id === selectedId) ?? results[0] ?? null;

  const filtered =
    query.trim() !== "" ||
    filters.subject !== "all" ||
    filters.type !== "all" ||
    filters.style !== null ||
    filters.detail !== null ||
    filters.sort !== null ||
    filters.onlyFavourites;

  const clearAll = () => {
    setQuery("");
    setFilters(DEFAULT_SEARCH_FILTERS);
  };

  const setType = (type: ObjectType | "all") =>
    setFilters((f) => ({ ...f, type }));

  const setSubject = (subject: ObjectSearchFilters["subject"]) =>
    setFilters((f) => ({ ...f, subject }));

  const toggleStyle = (style: "monochrome" | "coloured") =>
    setFilters((f) => ({ ...f, style: f.style === style ? null : style }));

  const toggleDetail = (detail: "minimal" | "detailed") =>
    setFilters((f) => ({ ...f, detail: f.detail === detail ? null : detail }));

  const toggleSort = (sort: "popular" | "recent") =>
    setFilters((f) => ({ ...f, sort: f.sort === sort ? null : sort }));

  const handleAdd = async (id: string) => {
    if (adding) return;
    setAdding(id);
    await addGraphicDecal({ graphicId: id, color: activeInk });
    setAdding(null);
  };

  const handleUpload = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    const ok = files.filter(isSupportedArtworkFile);
    if (ok.length === 0) {
      useCustomizerStore.getState().notify("Use a PNG, JPG or SVG file.");
      return;
    }
    await addArtworkFromFiles(ok);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <StudioChrome
      title="Graphics Library"
      right={
        <>
          <button
            type="button"
            className="cx-topbtn cx-topbtn--primary"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={15} aria-hidden="true" />
            Upload Artwork
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
            multiple
            className="cx-visually-hidden"
            tabIndex={-1}
            onChange={(e) => void handleUpload(e.target.files)}
          />
        </>
      }
    >
      <div className="cx-page" aria-label="Graphics Library">
        <aside className="cx-page__side" aria-label="Categories">
          <h2 className="cx-page__heading cx-page__heading--split">
            <span>Categories</span>
            <span>{ALL_OBJECTS.length}</span>
          </h2>
          <ul className="cx-catlist cx-catlist--subjects">
            <li>
              <button
                type="button"
                className={`cx-catlist__btn${filters.subject === "all" ? " is-active" : ""}`}
                aria-pressed={filters.subject === "all"}
                onClick={() => setSubject("all")}
              >
                <span>All objects</span>
                <span className="cx-catlist__count">{counts.all ?? 0}</span>
              </button>
            </li>
            {OBJECT_SUBJECTS.map((s) => {
              const active = filters.subject === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`cx-catlist__btn${active ? " is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setSubject(s.id)}
                  >
                    <span>{s.label}</span>
                    <span className="cx-catlist__count">{counts[s.id] ?? 0}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <h2 className="cx-page__heading cx-page__heading--gap">Artwork colour</h2>
          <div className="cx-inks" role="group" aria-label="Colour for new graphics">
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
            <label className="cx-ink cx-ink--custom" title="Custom artwork colour">
              <input
                type="color"
                value={activeInk}
                aria-label="Custom artwork colour"
                onChange={(e) => setInk(e.target.value.toUpperCase())}
              />
            </label>
          </div>
          <p className="cx-sidehint">
            Single-colour objects use this ink. Coloured objects keep their own
            colours.
          </p>
        </aside>

        <section className="cx-page__main" aria-label="Objects and graphics">
          <div className="cx-objtop">
            <label className="cx-objsearch">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                value={query}
                placeholder="Search anything to add to your design..."
                aria-label="Search objects to add to your design"
                onChange={(e) => setQuery(e.target.value)}
              />
              {query !== "" && (
                <button
                  type="button"
                  className="cx-objsearch__clear"
                  aria-label="Clear search"
                  title="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </label>
            <div className="cx-objtry" aria-label="Suggested searches">
              <span className="cx-objtry__label">Try</span>
              {SUGGESTIONS.map((word) => (
                <button
                  key={word}
                  type="button"
                  className={`cx-objtry__btn${query.toLowerCase() === word ? " is-active" : ""}`}
                  onClick={() => setQuery(word)}
                >
                  {word}
                </button>
              ))}
            </div>
          </div>

          <div className="cx-objfilters" role="group" aria-label="Filter objects">
            <div className="cx-objfilters__row">
              {OBJECT_TYPES.map((t) => {
                const active = filters.type === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`cx-filterchip${active ? " is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setType(t.id)}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="cx-objfilters__row">
              <button
                type="button"
                className={`cx-filterchip${filters.style === "monochrome" ? " is-active" : ""}`}
                aria-pressed={filters.style === "monochrome"}
                onClick={() => toggleStyle("monochrome")}
              >
                Monochrome
              </button>
              <button
                type="button"
                className={`cx-filterchip${filters.style === "coloured" ? " is-active" : ""}`}
                aria-pressed={filters.style === "coloured"}
                onClick={() => toggleStyle("coloured")}
              >
                Coloured
              </button>
              <span className="cx-objfilters__sep" aria-hidden="true" />
              <button
                type="button"
                className={`cx-filterchip${filters.detail === "minimal" ? " is-active" : ""}`}
                aria-pressed={filters.detail === "minimal"}
                onClick={() => toggleDetail("minimal")}
              >
                Minimal
              </button>
              <button
                type="button"
                className={`cx-filterchip${filters.detail === "detailed" ? " is-active" : ""}`}
                aria-pressed={filters.detail === "detailed"}
                onClick={() => toggleDetail("detailed")}
              >
                Detailed
              </button>
              <span className="cx-objfilters__sep" aria-hidden="true" />
              <button
                type="button"
                className={`cx-filterchip${filters.sort === "recent" ? " is-active" : ""}`}
                aria-pressed={filters.sort === "recent"}
                onClick={() => toggleSort("recent")}
              >
                Recently added
              </button>
              <button
                type="button"
                className={`cx-filterchip${filters.sort === "popular" ? " is-active" : ""}`}
                aria-pressed={filters.sort === "popular"}
                onClick={() => toggleSort("popular")}
              >
                Popular
              </button>
              <span className="cx-objfilters__sep" aria-hidden="true" />
              <button
                type="button"
                className={`cx-filterchip cx-filterchip--fav${filters.onlyFavourites ? " is-active" : ""}`}
                aria-pressed={filters.onlyFavourites}
                onClick={() =>
                  setFilters((f) => ({ ...f, onlyFavourites: !f.onlyFavourites }))
                }
              >
                <Heart
                  size={12}
                  aria-hidden="true"
                  fill={filters.onlyFavourites ? "currentColor" : "none"}
                />
                Favourites
                <span className="cx-filterchip__count">{favIds.size}</span>
              </button>
            </div>
          </div>

          <div className="cx-page__toolbar">
            <span className="cx-page__eyebrow">
              {query.trim() !== ""
                ? `Results for “${query.trim()}”`
                : filters.subject !== "all"
                  ? SUBJECT_LABELS[filters.subject]
                  : "Black Drip Library"}
            </span>
            <span className="cx-page__meta" aria-live="polite">
              <strong>{status === "ready" ? results.length : "…"}</strong>{" "}
              {results.length === 1 ? "object" : "objects"}
            </span>
          </div>

          {status === "loading" && (
            <div className="cx-objstate cx-objstate--loading" role="status" aria-live="polite">
              <span className="cx-objstate__title">
                <RefreshCw size={15} aria-hidden="true" className="cx-spin" />
                Searching the library…
              </span>
              <div className="cx-cardgrid cx-cardgrid--obj" aria-hidden="true">
                {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                  <div key={i} className="cx-gcard cx-gcard--skeleton">
                    <div className="cx-gcard__view" />
                    <div className="cx-gcard__body">
                      <span className="cx-skline" />
                      <span className="cx-skline cx-skline--short" />
                      <span className="cx-skline cx-skline--btn" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="cx-objstate cx-objstate--error" role="alert">
              <AlertTriangle size={26} aria-hidden="true" />
              <h3 className="cx-objstate__title">The library could not be searched</h3>
              <p className="cx-objstate__text">{error ?? "Please try again."}</p>
              <button
                type="button"
                className="cx-btn cx-btn--primary cx-btn--sm"
                onClick={() => setAttempt((n) => n + 1)}
              >
                <RefreshCw size={13} aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {status === "ready" && results.length === 0 && (
            <div className="cx-objstate cx-objstate--empty">
              <Sparkles size={26} aria-hidden="true" />
              <h3 className="cx-objstate__title">No objects match your search</h3>
              <p className="cx-objstate__text">
                {filters.onlyFavourites
                  ? "You have not marked any favourite yet. Tap the heart on an object to save it here."
                  : "Try a different word, or remove a filter to see more objects."}
              </p>
              {filtered && (
                <button
                  type="button"
                  className="cx-btn cx-btn--primary cx-btn--sm"
                  onClick={clearAll}
                >
                  Clear search &amp; filters
                </button>
              )}
            </div>
          )}

          {status === "ready" && results.length > 0 && (
            <div className="cx-cardgrid cx-cardgrid--obj" role="list">
              {results.map((o) => {
                const isFav = favIds.has(o.id);
                const isSel = selected?.id === o.id;
                return (
                  <div
                    key={o.id}
                    role="listitem"
                    className={`cx-gcard cx-gcard--obj${isSel ? " is-selected" : ""}`}
                  >
                    <button
                      type="button"
                      className={`cx-gcard__fav${isFav ? " is-active" : ""}`}
                      aria-label={
                        isFav
                          ? `Remove ${o.name} from favourites`
                          : `Add ${o.name} to favourites`
                      }
                      aria-pressed={isFav}
                      title={isFav ? "Remove from favourites" : "Add to favourites"}
                      onClick={() => toggleFav(o.id)}
                    >
                      <Heart size={15} aria-hidden="true" fill={isFav ? "currentColor" : "none"} />
                    </button>
                    <button
                      type="button"
                      className="cx-gcard__view"
                      title={`Preview ${o.name}`}
                      aria-label={`Preview ${o.name}`}
                      onClick={() => setSelectedId(o.id)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={patternPreviewUrl(o.svg, activeInk)}
                        alt=""
                        loading="lazy"
                        draggable={false}
                      />
                    </button>
                    <div className="cx-gcard__body">
                      <span className="cx-gcard__name" title={o.name}>
                        {o.name}
                      </span>
                      <span className="cx-gcard__cat">
                        {SUBJECT_LABELS[o.subject]} · {TYPE_LABELS[o.type]}
                      </span>
                      <button
                        type="button"
                        className="cx-gcard__add"
                        disabled={adding !== null}
                        onClick={() => void handleAdd(o.id)}
                      >
                        <Plus size={14} aria-hidden="true" />
                        {adding === o.id ? "Adding…" : "Add to Design"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className="cx-page__preview" aria-label="Object preview">
          <div className="cx-page__previewhead">
            <span>Object Preview</span>
            <span className="cx-badge">Vector</span>
          </div>
          {selected ? (
            <>
              <div className="cx-page__previewimg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={patternPreviewUrl(selected.svg, activeInk)}
                  alt={`${selected.name} preview`}
                />
                <button
                  type="button"
                  className={`cx-gcard__fav cx-previewfav${favIds.has(selected.id) ? " is-active" : ""}`}
                  aria-label={
                    favIds.has(selected.id)
                      ? `Remove ${selected.name} from favourites`
                      : `Add ${selected.name} to favourites`
                  }
                  aria-pressed={favIds.has(selected.id)}
                  title={
                    favIds.has(selected.id)
                      ? "Remove from favourites"
                      : "Add to favourites"
                  }
                  onClick={() => toggleFav(selected.id)}
                >
                  <Heart
                    size={16}
                    aria-hidden="true"
                    fill={favIds.has(selected.id) ? "currentColor" : "none"}
                  />
                </button>
              </div>
              <div className="cx-page__previewbody">
                <h3 className="cx-page__title">{selected.name}</h3>
                <p className="cx-page__sub">
                  {SUBJECT_LABELS[selected.subject]} · {TYPE_LABELS[selected.type]}
                  {" · "}
                  {selected.style === "monochrome" ? "monochrome" : "coloured"}
                  {" · "}
                  {selected.detail}
                </p>

                <div className="cx-infocard">
                  <span className="cx-infocard__label">Colour Information</span>
                  {selected.style === "monochrome" ? (
                    <>
                      <div className="cx-infocard__row">
                        <i style={{ backgroundColor: activeInk }} aria-hidden="true" />
                        <span>Spot ink</span>
                        <code>{activeInk}</code>
                      </div>
                      <p className="cx-infocard__note">
                        Single-colour print. Change the colour on the left.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="cx-infocard__row">
                        <i style={{ backgroundColor: "#E8731B" }} aria-hidden="true" />
                        <i style={{ backgroundColor: "#161616" }} aria-hidden="true" />
                        <span>Fixed colours</span>
                      </div>
                      <p className="cx-infocard__note">
                        Multi-colour print. This object keeps its own colours.
                      </p>
                    </>
                  )}
                </div>

                <div className="cx-page__previewfoot">
                  <button
                    type="button"
                    className="cx-btn cx-btn--primary cx-btn--block"
                    disabled={adding !== null}
                    onClick={() => void handleAdd(selected.id)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    {adding === selected.id ? "Adding…" : "Add to Design"}
                  </button>
                  <p className="cx-hint">
                    Places it in the centre of the active print area. Resize,
                    rotate, flip and filter it in the studio.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="cx-page__previewbody">
              <p className="cx-hint">Pick an object to see its preview.</p>
            </div>
          )}
        </aside>
      </div>
    </StudioChrome>
  );
}
