"use client";

import { Download, FolderOpen, LayoutTemplate, Plus, Shirt } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import type { LeftTab } from "@/types/customizer";
import { AddPanel } from "./AddPanel";
import { TemplatesPanel } from "./TemplatesPanel";
import { GarmentPanel } from "./GarmentPanel";
import { ExportPanel } from "./ExportPanel";
import { DesignsPanel } from "./DesignsPanel";

const TABS: { id: LeftTab; label: string; icon: React.ReactNode }[] = [
  { id: "add", label: "Add", icon: <Plus size={15} aria-hidden="true" /> },
  { id: "templates", label: "Templates", icon: <LayoutTemplate size={14} aria-hidden="true" /> },
  { id: "garment", label: "Garment", icon: <Shirt size={14} aria-hidden="true" /> },
  { id: "export", label: "Export", icon: <Download size={14} aria-hidden="true" /> },
  { id: "designs", label: "Designs", icon: <FolderOpen size={14} aria-hidden="true" /> },
];

/**
 * Left panel — design tools and the graphics library (Add), templates,
 * garment fabric + colour, print export and saved design copies.
 */
export function LeftPanel() {
  const leftTab = useCustomizerStore((s) => s.leftTab);
  const setLeftTab = useCustomizerStore((s) => s.setLeftTab);
  const decalCount = useCustomizerStore((s) => s.decals.length);

  return (
    <aside className="cx-left" aria-label="Design tools">
      <header className="cx-side-head">
        <span className="label-xs">Black Drip Studio</span>
        <h2 className="cx-side-head__title">Design Options</h2>
      </header>

      <div className="cx-ltabs" role="tablist" aria-label="Design options">
        {TABS.map((t) => {
          const active = leftTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`cx-ltab-${t.id}`}
              aria-selected={active}
              aria-controls="cx-ltabpanel"
              className={`cx-ltab${active ? " is-active" : ""}`}
              onClick={() => setLeftTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.id === "add" && decalCount > 0 && (
                <span className="cx-ltab__badge" aria-label={`${decalCount} layers`}>
                  {decalCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        className="cx-side__scroll"
        id="cx-ltabpanel"
        role="tabpanel"
        aria-labelledby={`cx-ltab-${leftTab}`}
      >
        {leftTab === "add" && <AddPanel />}
        {leftTab === "templates" && <TemplatesPanel />}
        {leftTab === "garment" && <GarmentPanel />}
        {leftTab === "export" && <ExportPanel />}
        {leftTab === "designs" && <DesignsPanel />}
      </div>
    </aside>
  );
}
