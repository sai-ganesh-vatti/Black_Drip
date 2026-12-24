"use client";

import { useRef } from "react";
import {
  ArrowLeftRight,
  ImageUp,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import { clampDecalScale, decalSizeCm } from "@/lib/printSpec";
import { replaceDecalArtwork } from "@/lib/decalActions";
import { isSupportedArtworkFile } from "@/lib/artwork";
import type { Decal, DecalSide } from "@/types/customizer";

function normalizeAngle(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

/**
 * Floating controls for the selected artwork: size, rotation, side, replace
 * and delete. Appears only while an artwork item is selected.
 */
export function SelectionBar() {
  const decal = useCustomizerStore(
    (s) => s.decals.find((d) => d.id === s.selectedDecalId) ?? null
  );
  const fileRef = useRef<HTMLInputElement>(null);

  if (!decal) return null;

  const update = (patch: Partial<Omit<Decal, "id">>) => {
    useCustomizerStore.getState().updateDecal(decal.id, patch);
  };

  const { w } = decalSizeCm(decal.scale, decal.aspect);
  const otherSide: DecalSide = decal.side === "front" ? "back" : "front";

  const handleReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isSupportedArtworkFile(file)) {
      useCustomizerStore.getState().notify("Use a PNG, JPG or SVG file.");
      return;
    }
    await replaceDecalArtwork(decal.id, file);
  };

  const moveToOtherSide = () => {
    update({ side: otherSide });
    const st = useCustomizerStore.getState();
    if (st.facing !== otherSide) st.requestView(otherSide);
  };

  return (
    <div className="cx-selbar" role="toolbar" aria-label="Selected artwork controls">
      <span className="cx-selbar__dot" aria-hidden="true" />
      <span className="cx-selbar__name" title={decal.name}>
        {decal.name}
      </span>
      <span className="cx-selbar__chip">{decal.side === "front" ? "Front" : "Back"}</span>

      <span className="cx-selbar__sep" aria-hidden="true" />

      <div className="cx-selbar__group">
        <button
          type="button"
          className="cx-selbar__btn"
          aria-label="Make artwork smaller"
          onClick={() => update({ scale: clampDecalScale(decal.scale / 1.12, decal.aspect) })}
        >
          <Minus size={15} />
        </button>
        <span className="cx-selbar__val" title="Artwork width">
          {Math.round(w)} cm
        </span>
        <button
          type="button"
          className="cx-selbar__btn"
          aria-label="Make artwork larger"
          onClick={() => update({ scale: clampDecalScale(decal.scale * 1.12, decal.aspect) })}
        >
          <Plus size={15} />
        </button>
      </div>

      <span className="cx-selbar__sep" aria-hidden="true" />

      <div className="cx-selbar__group">
        <button
          type="button"
          className="cx-selbar__btn"
          aria-label="Rotate artwork left"
          onClick={() => update({ rotation: normalizeAngle(decal.rotation + 15) })}
        >
          <RotateCcw size={15} />
        </button>
        <span className="cx-selbar__val" title="Rotation">
          {Math.round(decal.rotation)}°
        </span>
        <button
          type="button"
          className="cx-selbar__btn"
          aria-label="Rotate artwork right"
          onClick={() => update({ rotation: normalizeAngle(decal.rotation - 15) })}
        >
          <RotateCw size={15} />
        </button>
      </div>

      <span className="cx-selbar__sep" aria-hidden="true" />

      <button
        type="button"
        className="cx-selbar__btn"
        title={`Move to ${otherSide}`}
        aria-label={`Move artwork to the ${otherSide}`}
        onClick={moveToOtherSide}
      >
        <ArrowLeftRight size={15} />
      </button>
      <button
        type="button"
        className="cx-selbar__btn"
        aria-label="Replace artwork"
        onClick={() => fileRef.current?.click()}
      >
        <ImageUp size={15} />
      </button>
      <button
        type="button"
        className="cx-selbar__btn cx-selbar__btn--danger"
        aria-label="Delete artwork"
        onClick={() => useCustomizerStore.getState().removeDecal(decal.id)}
      >
        <Trash2 size={15} />
      </button>

      <input
        ref={fileRef}
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        className="cx-visually-hidden"
        tabIndex={-1}
        onChange={(e) => void handleReplace(e)}
      />
    </div>
  );
}
