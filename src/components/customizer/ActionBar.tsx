"use client";

import { useRef, useState } from "react";
import { Download, Eye, Save } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import { saveDesignToStorage } from "@/lib/savedDesign";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";

/**
 * Bottom action bar: Save Design, Preview Design and Generate Print File.
 */
export function ActionBar() {
  const garment = useCustomizerStore((s) => s.activeGarment);
  const fabric = useCustomizerStore((s) => s.activeFabric);
  const lastSavedAt = useCustomizerStore((s) => s.lastSavedAt);
  const [pulse, setPulse] = useState(false);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preset = FABRIC_PRESETS[fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];

  const handleSave = () => {
    const st = useCustomizerStore.getState();
    const saved = st.snapshotDesign();
    const ok = saveDesignToStorage(saved);
    if (!ok) {
      st.notify("Could not save — browser storage is full or blocked.");
      return;
    }
    useCustomizerStore.setState({ lastSavedAt: saved.savedAt });
    st.notify("Design saved to this device.");
    setPulse(true);
    if (pulseTimer.current) clearTimeout(pulseTimer.current);
    pulseTimer.current = setTimeout(() => setPulse(false), 2000);
  };

  const handlePreview = () => {
    useCustomizerStore.getState().setShowcase(true);
  };

  const handlePrint = () => {
    useCustomizerStore.getState().triggerExport();
  };

  const savedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <footer className="cx-actionbar" aria-label="Design actions">
      <div className="cx-actionbar__meta">
        <span className="cx-actionbar__brand">Black Drip</span>
        <span className="cx-actionbar__div" aria-hidden="true" />
        <span className="cx-actionbar__desc">
          {GARMENT_LABELS[garment] ?? "Oversized Tee"} — {preset.label}
        </span>
        {savedTime && <span className="cx-actionbar__saved">Saved {savedTime}</span>}
      </div>

      <div className="cx-actionbar__actions">
        <button type="button" className="cx-btn cx-btn--ghost" onClick={handleSave}>
          <Save size={15} aria-hidden="true" />
          <span className="cx-btn__long">{pulse ? "Saved" : "Save Design"}</span>
          <span className="cx-btn__short">{pulse ? "Saved" : "Save"}</span>
        </button>
        <button type="button" className="cx-btn cx-btn--ghost" onClick={handlePreview}>
          <Eye size={15} aria-hidden="true" />
          <span className="cx-btn__long">Preview Design</span>
          <span className="cx-btn__short">Preview</span>
        </button>
        <button type="button" className="cx-btn cx-btn--primary" onClick={handlePrint}>
          <Download size={15} aria-hidden="true" />
          <span className="cx-btn__long">Generate Print File</span>
          <span className="cx-btn__short">Print File</span>
        </button>
      </div>
    </footer>
  );
}
