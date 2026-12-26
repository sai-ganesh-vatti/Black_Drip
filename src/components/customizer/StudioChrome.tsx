"use client";

import { Box, Download, Layers, LayoutGrid, LayoutTemplate, Pencil, Sparkles, Type } from "lucide-react";
import { useCustomizerStore } from "@/store/customizerStore";
import type { StudioSection } from "@/types/customizer";

const SECTIONS: { id: StudioSection; label: string; icon: React.ReactNode }[] = [
  { id: "studio", label: "3D Studio", icon: <Box size={15} aria-hidden="true" /> },
  { id: "graphics", label: "Graphics", icon: <Sparkles size={15} aria-hidden="true" /> },
  { id: "typography", label: "Typography", icon: <Type size={15} aria-hidden="true" /> },
  { id: "templates", label: "Templates", icon: <LayoutTemplate size={15} aria-hidden="true" /> },
  { id: "patterns", label: "Patterns", icon: <LayoutGrid size={15} aria-hidden="true" /> },
  { id: "layers", label: "Layers", icon: <Layers size={15} aria-hidden="true" /> },
  { id: "export", label: "Preview & Export", icon: <Download size={15} aria-hidden="true" /> },
];

function BrandMark() {
  return (
    <a href="/" className="cx-brandmark" aria-label="Black Drip home">
      <span className="cx-brandmark__badge" aria-hidden="true">
        <svg width="14" height="16" viewBox="0 0 14 16" fill="none">
          <path
            d="M7 1L12.5 8.5C13.8 10.3 12.8 14.5 7 14.5C1.2 14.5 0.2 10.3 1.5 8.5L7 1Z"
            stroke="#ECBE8E"
            strokeWidth="1.4"
          />
          <path d="M7 5.5V11" stroke="#C8C6C8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </span>
      <span className="cx-brandmark__name">BLACK DRIP</span>
    </a>
  );
}

interface StudioChromeProps {
  /** Screen title shown next to the brand (all screens except 3D Studio). */
  title?: string;
  /** 3D Studio shows the editable project name and the autosave chip. */
  project?: boolean;
  center?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared Black Drip studio chrome: 56px top bar, 40px section navigation and
 * the workspace. Every section renders its own top-bar content, as in the
 * Stitch screens.
 */
export function StudioChrome({ title, project = false, center, right, children }: StudioChromeProps) {
  const section = useCustomizerStore((s) => s.section);
  const setSection = useCustomizerStore((s) => s.setSection);
  const projectName = useCustomizerStore((s) => s.projectName);
  const setProjectName = useCustomizerStore((s) => s.setProjectName);
  const lastSavedAt = useCustomizerStore((s) => s.lastSavedAt);

  const savedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <main className={`cx-shell${section === "studio" ? " is-studio" : ""}`}>
      <header className="cx-top">
        <div className="cx-top__left">
          <BrandMark />
          <span className="cx-top__div" aria-hidden="true" />
          {project ? (
            <>
              <label className="cx-project" title="Project name">
                <input
                  type="text"
                  value={projectName}
                  maxLength={48}
                  aria-label="Project name"
                  spellCheck={false}
                  onChange={(e) => setProjectName(e.target.value)}
                />
                <Pencil size={13} aria-hidden="true" />
              </label>
              <span className="cx-autosave" title="Saved on this device">
                <i aria-hidden="true" />
                {savedTime ? `Saved ${savedTime}` : "Autosaved"}
              </span>
            </>
          ) : (
            <h1 className="cx-top__title">{title}</h1>
          )}
        </div>

        {center && <div className="cx-top__center">{center}</div>}

        {right && <div className="cx-top__right">{right}</div>}
      </header>

      <nav className="cx-sections" aria-label="BLACK DRIP studio sections">
        <div className="cx-sections__tabs">
          {SECTIONS.map((s) => {
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                className={`cx-section-tab${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setSection(s.id)}
              >
                {s.icon}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
        <div className="cx-sections__project" aria-hidden="true">
          <span>PROJECT:</span>
          <strong>{projectName || "Untitled"}</strong>
        </div>
      </nav>

      <div className="cx-workspace">{children}</div>
    </main>
  );
}
