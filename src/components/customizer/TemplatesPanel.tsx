"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { TEMPLATES } from "@/lib/templates";
import { applyTemplate } from "@/lib/decalActions";
import { useCustomizerStore } from "@/store/customizerStore";

/**
 * Templates tab — ten streetwear aesthetics. Applying a template replaces the
 * garment colour and artwork with editable layers (undo restores the old design).
 */
export function TemplatesPanel() {
  const [busy, setBusy] = useState<string | null>(null);
  const decalCount = useCustomizerStore((s) => s.decals.length);

  const handleApply = async (id: string) => {
    if (busy) return;
    setBusy(id);
    await applyTemplate(id);
    setBusy(null);
  };

  return (
    <div className="cx-templates">
      <p className="cx-hint">
        {decalCount > 0
          ? "Applying a template replaces the current garment colour and artwork. Use Undo to bring your design back."
          : "Pick a starting point. Every text and graphic stays editable after applying."}
      </p>
      <ul className="cx-tpl-list">
        {TEMPLATES.map((t) => {
          const active = busy === t.id;
          return (
            <li key={t.id} className="cx-tpl">
              <div className="cx-tpl__swatches" aria-hidden="true">
                {t.palette.map((hex) => (
                  <i key={hex} style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div className="cx-tpl__text">
                <span className="cx-tpl__name">{t.name}</span>
                <span className="cx-tpl__desc">{t.description}</span>
              </div>
              <button
                type="button"
                className="cx-btn cx-btn--bronze cx-btn--sm"
                disabled={busy !== null}
                onClick={() => void handleApply(t.id)}
                aria-label={`Apply ${t.name} template`}
              >
                {active ? "Applying…" : "Apply"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
