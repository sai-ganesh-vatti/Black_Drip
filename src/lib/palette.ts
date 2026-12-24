/** Brand-aligned garment colour swatches, shared by the picker and info panel. */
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

export function colorLabel(hex: string): string {
  const match = GARMENT_PALETTE.find(
    (c) => c.hex.toLowerCase() === hex.toLowerCase()
  );
  return match ? match.label : hex.toUpperCase();
}
