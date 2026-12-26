"use client";

import { useEffect } from "react";
import { FolderOpen, Trash2 } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";

/**
 * Designs tab — copies of the design saved on this device with "Duplicate
 * design". Open a copy to keep working on it, or delete it.
 */
export function DesignsPanel() {
  const savedDesigns = useCustomizerStore((s) => s.savedDesigns);
  const refreshSavedDesigns = useCustomizerStore((s) => s.refreshSavedDesigns);
  const openSavedDesign = useCustomizerStore((s) => s.openSavedDesign);
  const deleteSavedDesign = useCustomizerStore((s) => s.deleteSavedDesign);

  useEffect(() => {
    refreshSavedDesigns();
  }, [refreshSavedDesigns]);

  return (
    <div className="cx-designs">
      <p className="cx-hint">
        Use <strong>Save</strong> in the bottom bar to keep the current design on this device
        (it restores when you come back). Use <strong>Duplicate design</strong> to store a copy
        here.
      </p>

      {savedDesigns.length === 0 ? (
        <p className="cx-empty">No saved copies yet. Press “Duplicate design” in the bottom bar.</p>
      ) : (
        <ul className="cx-saved-list">
          {savedDesigns.map((d) => (
            <li key={d.savedAt} className="cx-saved">
              <span
                className="cx-saved__swatch"
                style={{ backgroundColor: d.color }}
                aria-hidden="true"
              />
              <span className="cx-saved__text">
                <span className="cx-saved__name">{d.name ?? "Design copy"}</span>
                <span className="cx-saved__meta">
                  {new Date(d.savedAt).toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  · {d.decals.length} {d.decals.length === 1 ? "layer" : "layers"}
                </span>
              </span>
              <button
                type="button"
                className="cx-iconbtn cx-tip"
                data-tip="Open copy"
                aria-label={`Open ${d.name ?? "design copy"}`}
                onClick={() => openSavedDesign(d.savedAt)}
              >
                <FolderOpen size={15} />
              </button>
              <button
                type="button"
                className="cx-iconbtn cx-iconbtn--danger cx-tip"
                data-tip="Delete copy"
                aria-label={`Delete ${d.name ?? "design copy"}`}
                onClick={() => deleteSavedDesign(d.savedAt)}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
