/** Brand-aligned garment colour swatches, shared by the editor and info panels. */
export const GARMENT_PALETTE: { hex: string; label: string }[] = [
  { hex: "#0D0D0D", label: "Obsidian" },
  { hex: "#1A1A1A", label: "Charcoal" },
  { hex: "#F5F5F7", label: "Off White" },
  { hex: "#C5A059", label: "Bronze" },
  { hex: "#1E2B4A", label: "Indigo" },
  { hex: "#3D2C1E", label: "Tobacco" },
  { hex: "#2E2E2E", label: "Graphite" },
  { hex: "#4A1C1C", label: "Crimson" },
];

/** Ink / artwork swatches offered for text and graphics. */
export const ARTWORK_SWATCHES: { hex: string; label: string }[] = [
  { hex: "#F5F1E8", label: "Bone" },
  { hex: "#0D0D0D", label: "Ink" },
  { hex: "#C5A059", label: "Bronze" },
  { hex: "#E2BD76", label: "Gold" },
  { hex: "#B3202A", label: "Crimson" },
  { hex: "#E8E8EC", label: "Silver" },
  { hex: "#3E6AE1", label: "Cobalt" },
  { hex: "#2F8F5B", label: "Forest" },
  { hex: "#8B5CF6", label: "Violet" },
  { hex: "#F97316", label: "Ember" },
];

export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex) ?? "#000000";
  const n = parseInt(norm.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** True for light garment colours, where dark ink reads better than bone. */
export function isLightColor(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.6;
}

/** Best readable default ink for a garment colour. */
export function defaultInkFor(hex: string): string {
  return isLightColor(hex) ? "#0D0D0D" : "#F5F1E8";
}

export function colorLabel(hex: string): string {
  const match = GARMENT_PALETTE.find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  return match ? match.label : hex.toUpperCase();
}
