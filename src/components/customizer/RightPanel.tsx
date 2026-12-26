"use client";

import { PropertiesPanel } from "./PropertiesPanel";
import { LayersPanel } from "./LayersPanel";

/**
 * Right panel — selected element properties (Inspector) on top, the layer
 * stack below, both in one scroll area.
 */
export function RightPanel() {
  return (
    <aside className="cx-right" aria-label="Inspector and layers">
      <header className="cx-side-head cx-side-head--right">
        <span className="label-xs">Inspector</span>
        <span className="cx-side-head__sub">Edit the selected layer · manage layers</span>
      </header>
      <div className="cx-side__scroll">
        <PropertiesPanel />
        <LayersPanel />
      </div>
    </aside>
  );
}
