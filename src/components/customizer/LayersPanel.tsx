"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import {
  PLACEMENT_LABELS,
  decalResolution,
  decalSizeCm,
  formatCm,
} from "@/lib/printSpec";
import type { Decal } from "@/types/customizer";

function dimLabel(d: Decal): string {
  const { w, h } = decalSizeCm(d.scale, d.aspect);
  return `${formatCm(w)} × ${formatCm(h)}`;
}

function selectLayer(d: Decal): void {
  const st = useCustomizerStore.getState();
  st.selectDecal(d.id);
  if (d.placement === "front" || d.placement === "back") {
    if (st.facing !== d.placement) st.requestView(d.placement);
  } else if (st.facing !== "side") {
    st.requestView(d.placement === "left-sleeve" ? "left" : "side");
  }
}

/**
 * Layers panel — one row per artwork, text or graphic. Top of the list is the
 * top layer. Rename, select, reorder, hide / show, lock / unlock and delete.
 */
export function LayersPanel() {
  const decals = useCustomizerStore((s) => s.decals);
  const selectedId = useCustomizerStore((s) => s.selectedDecalId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const st = useCustomizerStore.getState();

  const commitRename = (d: Decal) => {
    const next = draft.trim();
    if (next && next !== d.name) {
      st.updateDecal(d.id, { name: next }, { history: `rename:${d.id}:${Date.now()}` });
    }
    setEditingId(null);
  };

  // Top layer first: the last item in the array renders on top.
  const ordered = decals.map((d, i) => ({ d, i })).reverse();

  return (
    <section className="cx-layers" aria-label="Layers">
      <div className="cx-layers__head">
        <h3 className="cx-sect__title">Layers</h3>
        <span className="cx-layers__count" aria-label={`${decals.length} layers`}>
          {decals.length}
        </span>
      </div>

      {decals.length === 0 ? (
        <p className="cx-empty">
          No layers yet. Upload artwork, add text or pick a graphic — each one becomes a layer
          here.
        </p>
      ) : (
        <ul className="cx-layers__list">
          {ordered.map(({ d, i }) => {
            const selected = d.id === selectedId;
            const low = decalResolution(d).low;
            const editing = editingId === d.id;
            return (
              <li
                key={d.id}
                className={`cx-layer${selected ? " is-selected" : ""}${d.visible ? "" : " is-hidden"}${
                  d.locked ? " is-locked" : ""
                }`}
              >
                {editing ? (
                  <div className="cx-layer__main">
                    <span className="cx-layer__thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d.imageDataUrl} alt="" draggable={false} />
                    </span>
                    <span className="cx-layer__text">
                      <input
                        className="cx-input cx-input--layer"
                        value={draft}
                        autoFocus
                        maxLength={34}
                        aria-label={`Rename ${d.name}`}
                        onChange={(e) => setDraft(e.target.value)}
                        onBlur={() => commitRename(d)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitRename(d);
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            setEditingId(null);
                          }
                        }}
                      />
                      <span className="cx-layer__meta">
                        {PLACEMENT_LABELS[d.placement]} · {dimLabel(d)}
                      </span>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cx-layer__main"
                    onClick={() => selectLayer(d)}
                    aria-pressed={selected}
                    title="Select layer"
                  >
                    <span className="cx-layer__thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d.imageDataUrl} alt="" draggable={false} />
                    </span>
                    <span className="cx-layer__text">
                      <span className="cx-layer__name" title={d.name}>
                        {d.name}
                      </span>
                      <span className="cx-layer__meta">
                        {PLACEMENT_LABELS[d.placement]} · {dimLabel(d)}
                        {d.locked ? " · Locked" : ""}
                        {!d.visible ? " · Hidden" : ""}
                        {low ? " · Low res" : ""}
                      </span>
                    </span>
                  </button>
                )}

                <div className="cx-layer__tools">
                  {!editing && (
                    <button
                      type="button"
                      className="cx-iconbtn cx-iconbtn--sm cx-tip"
                      data-tip="Rename"
                      aria-label={`Rename ${d.name}`}
                      onClick={() => {
                        setEditingId(d.id);
                        setDraft(d.name);
                      }}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                  {editing && (
                    <button
                      type="button"
                      className="cx-iconbtn cx-iconbtn--sm cx-tip"
                      data-tip="Cancel rename"
                      aria-label="Cancel rename"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setEditingId(null)}
                    >
                      <X size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="cx-iconbtn cx-iconbtn--sm cx-tip"
                    data-tip={d.visible ? "Hide layer" : "Show layer"}
                    aria-label={d.visible ? `Hide ${d.name}` : `Show ${d.name}`}
                    aria-pressed={!d.visible}
                    onClick={() => st.toggleVisible(d.id)}
                  >
                    {d.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    className={`cx-iconbtn cx-iconbtn--sm cx-tip${d.locked ? " is-on" : ""}`}
                    data-tip={d.locked ? "Unlock layer" : "Lock layer"}
                    aria-label={d.locked ? `Unlock ${d.name}` : `Lock ${d.name}`}
                    aria-pressed={d.locked}
                    onClick={() => st.toggleLock(d.id)}
                  >
                    {d.locked ? <Lock size={14} /> : <LockOpen size={14} />}
                  </button>
                  <button
                    type="button"
                    className="cx-iconbtn cx-iconbtn--sm cx-tip"
                    data-tip="Bring forward"
                    aria-label={`Bring ${d.name} forward`}
                    disabled={i >= decals.length - 1}
                    onClick={() => st.moveLayer(d.id, "up")}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="cx-iconbtn cx-iconbtn--sm cx-tip"
                    data-tip="Send backward"
                    aria-label={`Send ${d.name} backward`}
                    disabled={i <= 0}
                    onClick={() => st.moveLayer(d.id, "down")}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="cx-iconbtn cx-iconbtn--sm cx-iconbtn--danger cx-tip"
                    data-tip="Delete layer"
                    aria-label={`Delete ${d.name}`}
                    onClick={() => st.removeDecal(d.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
