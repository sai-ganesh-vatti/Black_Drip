"use client";

import { useEffect, useRef } from "react";
import { Toast } from "@/components/customizer/Toast";
import { DesignStudio } from "@/components/customizer/DesignStudio";
import { GraphicsLibrary } from "@/components/customizer/GraphicsLibrary";
import { TypographyStudio } from "@/components/customizer/TypographyStudio";
import { TemplatesGallery } from "@/components/customizer/TemplatesGallery";
import { PatternsStudio } from "@/components/customizer/PatternsStudio";
import { LayersEditor } from "@/components/customizer/LayersEditor";
import { FinalPreview } from "@/components/customizer/FinalPreview";
import { StudioViewport } from "@/components/customizer/StudioViewport";
import { useCustomizerStore } from "@/store/customizerStore";
import { loadDesignFromStorage } from "@/lib/savedDesign";
import { getProductById } from "@/lib/products";
import { generatePrintFiles } from "@/lib/printExport";

/**
 * Design Preview route. Each studio section renders the shared chrome
 * (top bar + section navigation) with its own controls, as in the Stitch
 * designs. This view owns the app-wide effects only.
 */
export function CustomizerPageView() {
  const showcase = useCustomizerStore((s) => s.showcase);
  const section = useCustomizerStore((s) => s.section);
  const exportTriggered = useCustomizerStore((s) => s.exportTriggered);

  const exportRunning = useRef(false);

  // Lock body scroll and hide marketing chrome only while /customizer is actively shown.
  // Cleanup runs on unmount and when Next.js <Activity> hides the cached route.
  useEffect(() => {
    document.body.classList.add("is-customizer");
    return () => {
      document.body.classList.remove("is-customizer");
    };
  }, []);

  // Restore the last saved design once, on mount, then apply any ?product=<id> selection.
  useEffect(() => {
    const st = useCustomizerStore.getState();
    const saved = loadDesignFromStorage();
    if (saved) st.restoreDesign(saved);
    st.refreshSavedDesigns();

    const params = new URLSearchParams(window.location.search);
    const product = getProductById(params.get("product"));
    if (product?.available) {
      st.setActiveGarment(product.garment);
      st.setActiveFabric(product.fabric);
      st.setColor(product.color);
      st.notify(`Loaded ${product.name}`);
      params.delete("product");
      const next = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${next ? `?${next}` : ""}`
      );
    }
  }, []);

  // Keyboard shortcuts: Esc (preview/selection), Ctrl/Cmd+Z undo, Shift+Z redo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useCustomizerStore.getState();
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        if (st.showcase) st.setShowcase(false);
        else if (st.selectedDecalId) st.selectDecal(null);
        return;
      }
      if (typing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        st.redo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        const sel = st.decals.find((d) => d.id === st.selectedDecalId);
        if (sel && !sel.locked) {
          e.preventDefault();
          st.removeDecal(sel.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Generate print-ready files whenever the store export flag is triggered.
  useEffect(() => {
    if (!exportTriggered || exportRunning.current) return;
    exportRunning.current = true;
    useCustomizerStore.getState().resetExport();

    const run = async () => {
      const st = useCustomizerStore.getState();
      try {
        const results = await generatePrintFiles(st.decals);
        if (results.length === 0) {
          st.notify("Add visible artwork before generating a print file.");
        } else {
          const low = results.flatMap((r) => r.lowResolution);
          const names = results.map((r) => r.placement.replace("-sleeve", " sleeve")).join(", ");
          st.notify(
            low.length > 0
              ? `Print files ready (${names}). Low resolution artwork: ${low.join(", ")}.`
              : `Print files ready — ${names} (PNG + SVG + placement spec).`
          );
        }
      } catch (err) {
        st.notify(
          err instanceof Error ? err.message : "Could not generate the print file."
        );
      } finally {
        exportRunning.current = false;
      }
    };
    void run();
  }, [exportTriggered]);

  if (showcase) {
    return (
      <main className="cx-shell is-showcase">
        <div className="cx-showcase-screen">
          <StudioViewport />
        </div>
        <Toast />
      </main>
    );
  }

  return (
    <>
      {section === "studio" && <DesignStudio />}
      {section === "graphics" && <GraphicsLibrary />}
      {section === "typography" && <TypographyStudio />}
      {section === "templates" && <TemplatesGallery />}
      {section === "patterns" && <PatternsStudio />}
      {section === "layers" && <LayersEditor />}
      {section === "export" && <FinalPreview />}
      <Toast />
    </>
  );
}
