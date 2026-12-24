"use client";

import { useCustomizerStore } from "@/store/customizerStore";

/** Minimal, self-dismissing status pill. */
export function Toast() {
  const toast = useCustomizerStore((s) => s.toast);
  if (!toast) return null;
  return (
    <div key={toast.id} className="cx-toast" role="status" aria-live="polite">
      <span className="cx-toast__dot" aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  );
}
