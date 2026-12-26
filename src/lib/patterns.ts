/**
 * Built-in pattern overlays — repeating vector prints that cover the print
 * zone. Every pattern uses `currentColor`, so the chosen ink tints it.
 * The 300 × 400 viewBox matches the front / back print zone aspect.
 */

export type PatternCategory =
  | "stripes"
  | "checkerboard"
  | "halftone"
  | "geometric"
  | "camouflage"
  | "flames"
  | "abstract";

export interface PatternDef {
  id: string;
  name: string;
  category: PatternCategory;
  description: string;
  svg: string;
}

export const PATTERN_CATEGORIES: { id: PatternCategory; label: string }[] = [
  { id: "stripes", label: "Stripes" },
  { id: "checkerboard", label: "Checkerboard" },
  { id: "halftone", label: "Halftone" },
  { id: "geometric", label: "Geometric" },
  { id: "camouflage", label: "Camouflage" },
  { id: "flames", label: "Flames" },
  { id: "abstract", label: "Abstract" },
];

const wrap = (defs: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" fill="none">${defs}${body}</svg>`;

const tile = (id: string, size: number, inner: string) =>
  `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${inner}</pattern>`;

export const PATTERNS: PatternDef[] = [
  // ── Stripes ────────────────────────────────────────────────────────────────
  {
    id: "diagonal-stripes",
    name: "Diagonal Stripes",
    category: "stripes",
    description: "Bold 45° street stripes.",
    svg: wrap(
      tile(
        "p-stripes",
        32,
        `<rect width="32" height="32" fill="none"/><path d="M-8 8L8 -8M0 32L32 0M24 40L40 24" stroke="currentColor" stroke-width="10"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-stripes)"/>`
    ),
  },
  {
    id: "thin-stripes",
    name: "Fine Stripes",
    category: "stripes",
    description: "Closely spaced pinstripes.",
    svg: wrap(
      tile("p-pinstripe", 16, `<path d="M0 0V16M8 0V16" stroke="currentColor" stroke-width="2"/>`),
      `<rect width="300" height="400" fill="url(#p-pinstripe)"/>`
    ),
  },
  {
    id: "horizon-stripes",
    name: "Horizon Bands",
    category: "stripes",
    description: "Wide horizontal bands.",
    svg: wrap(
      tile("p-bands", 44, `<rect y="0" width="44" height="22" fill="currentColor"/>`),
      `<rect width="300" height="400" fill="url(#p-bands)"/>`
    ),
  },
  // ── Checkerboard ───────────────────────────────────────────────────────────
  {
    id: "checker",
    name: "Checkerboard",
    category: "checkerboard",
    description: "Classic two-tone checker grid.",
    svg: wrap(
      tile(
        "p-checker",
        40,
        `<rect width="40" height="40" fill="none"/><rect width="20" height="20" fill="currentColor"/><rect x="20" y="20" width="20" height="20" fill="currentColor"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-checker)"/>`
    ),
  },
  {
    id: "mini-checker",
    name: "Micro Checker",
    category: "checkerboard",
    description: "Tight checker for a technical grid look.",
    svg: wrap(
      tile(
        "p-checker-sm",
        18,
        `<rect width="18" height="18" fill="none"/><rect width="9" height="9" fill="currentColor"/><rect x="9" y="9" width="9" height="9" fill="currentColor"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-checker-sm)"/>`
    ),
  },
  {
    id: "diamond-checker",
    name: "Harlequin",
    category: "checkerboard",
    description: "Rotated diamond checks.",
    svg: wrap(
      tile(
        "p-harlequin",
        40,
        `<path d="M20 0L40 20L20 40L0 20Z" fill="none"/><path d="M20 0L40 20L20 40L0 20Z" fill="currentColor" transform="translate(20 20) scale(0.5) translate(-20 -20)"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-harlequin)"/>`
    ),
  },
  // ── Halftone ───────────────────────────────────────────────────────────────
  {
    id: "halftone",
    name: "Halftone Dots",
    category: "halftone",
    description: "Even dot screen for soft texture.",
    svg: wrap(
      tile("p-dots", 20, `<circle cx="5" cy="5" r="4" fill="currentColor"/><circle cx="15" cy="15" r="4" fill="currentColor"/>`),
      `<rect width="300" height="400" fill="url(#p-dots)"/>`
    ),
  },
  {
    id: "halftone-grad",
    name: "Fading Halftone",
    category: "halftone",
    description: "Dots that grow across the print.",
    svg: wrap(
      `<pattern id="p-dots-grad" width="300" height="400" patternUnits="userSpaceOnUse">${Array.from({ length: 15 }, (_, r) =>
        Array.from({ length: 11 }, (_, c) => {
          const k = (r * 11 + c) / 164;
          const rad = (1.2 + k * 6.4).toFixed(1);
          return `<circle cx="${8 + (c * 28 + (r % 2) * 14)}" cy="${14 + r * 27}" r="${rad}" fill="currentColor"/>`;
        }).join("")
      ).join("")}</pattern>`,
      `<rect width="300" height="400" fill="url(#p-dots-grad)"/>`
    ),
  },
  {
    id: "halftone-grid",
    name: "Square Screen",
    category: "halftone",
    description: "Square halftone cells.",
    svg: wrap(
      tile("p-dots-sq", 26, `<rect x="5" y="5" width="8" height="8" fill="currentColor"/><rect x="17" y="17" width="4" height="4" fill="currentColor"/>`),
      `<rect width="300" height="400" fill="url(#p-dots-sq)"/>`
    ),
  },
  // ── Geometric ──────────────────────────────────────────────────────────────
  {
    id: "grid",
    name: "Fine Grid",
    category: "geometric",
    description: "Thin technical grid lines.",
    svg: wrap(
      tile("p-grid", 24, `<path d="M0 0H24M0 0V24" stroke="currentColor" stroke-width="1.5"/>`),
      `<rect width="300" height="400" fill="url(#p-grid)"/>`
    ),
  },
  {
    id: "chevron",
    name: "Chevron",
    category: "geometric",
    description: "Zig-zag lines with upward energy.",
    svg: wrap(
      tile("p-chevron", 32, `<path d="M0 24L16 8L32 24" stroke="currentColor" stroke-width="6" stroke-linecap="square"/>`),
      `<rect width="300" height="400" fill="url(#p-chevron)"/>`
    ),
  },
  {
    id: "crosses",
    name: "Plus Grid",
    category: "geometric",
    description: "Small plus signs on a repeat.",
    svg: wrap(
      tile("p-cross", 28, `<path d="M14 6V22M6 14H22" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>`),
      `<rect width="300" height="400" fill="url(#p-cross)"/>`
    ),
  },
  {
    id: "rings",
    name: "Rings",
    category: "geometric",
    description: "Repeating outlined circles.",
    svg: wrap(
      tile("p-rings", 44, `<circle cx="22" cy="22" r="16" stroke="currentColor" stroke-width="5"/><circle cx="22" cy="22" r="4" fill="currentColor"/>`),
      `<rect width="300" height="400" fill="url(#p-rings)"/>`
    ),
  },
  // ── Camouflage ─────────────────────────────────────────────────────────────
  {
    id: "camo-obsidian",
    name: "Camo · Obsidian",
    category: "camouflage",
    description: "Organic camo blobs in a repeat.",
    svg: wrap(
      `<pattern id="p-camo" width="120" height="120" patternUnits="userSpaceOnUse">` +
        `<path d="M8 22C20 4 46 8 50 24C54 38 38 46 24 42C12 38 2 34 8 22Z" fill="currentColor"/>` +
        `<path d="M66 10C82 2 104 12 108 30C110 46 92 52 78 44C64 36 54 18 66 10Z" fill="currentColor" opacity="0.55"/>` +
        `<path d="M22 72C38 60 62 66 66 84C68 100 48 112 32 106C16 100 10 84 22 72Z" fill="currentColor" opacity="0.7"/>` +
        `<path d="M84 70C98 62 118 70 114 88C110 104 92 106 84 96C76 86 74 76 84 70Z" fill="currentColor" opacity="0.4"/>` +
        `</pattern>`,
      `<rect width="300" height="400" fill="url(#p-camo)"/>`
    ),
  },
  {
    id: "camo-dots",
    name: "Camo · Stipple",
    category: "camouflage",
    description: "Irregular camo spots with stipple rings.",
    svg: wrap(
      `<pattern id="p-camo-dots" width="90" height="110" patternUnits="userSpaceOnUse">` +
        `<path d="M14 18C26 8 44 14 44 28C44 42 26 48 14 40C4 32 4 26 14 18Z" fill="currentColor"/>` +
        `<path d="M58 52C72 42 86 52 82 68C78 82 62 84 56 72C50 62 50 58 58 52Z" fill="currentColor" opacity="0.6"/>` +
        `<path d="M20 78C32 72 42 82 38 94C34 104 20 102 16 92C12 84 14 80 20 78Z" fill="currentColor" opacity="0.45"/>` +
        `</pattern>`,
      `<rect width="300" height="400" fill="url(#p-camo-dots)"/>`
    ),
  },
  {
    id: "camo-digital",
    name: "Digital Camo",
    category: "camouflage",
    description: "Blocky pixel camo patches.",
    svg: wrap(
      `<pattern id="p-camo-digital" width="80" height="80" patternUnits="userSpaceOnUse">` +
        `<rect x="0" y="0" width="24" height="18" fill="currentColor"/>` +
        `<rect x="34" y="6" width="18" height="24" fill="currentColor" opacity="0.55"/>` +
        `<rect x="60" y="0" width="14" height="14" fill="currentColor" opacity="0.75"/>` +
        `<rect x="12" y="34" width="20" height="16" fill="currentColor" opacity="0.45"/>` +
        `<rect x="44" y="44" width="26" height="18" fill="currentColor" opacity="0.8"/>` +
        `<rect x="0" y="62" width="18" height="14" fill="currentColor" opacity="0.65"/>` +
        `<rect x="66" y="64" width="12" height="12" fill="currentColor" opacity="0.4"/>` +
        `</pattern>`,
      `<rect width="300" height="400" fill="url(#p-camo-digital)"/>`
    ),
  },
  // ── Flames ─────────────────────────────────────────────────────────────────
  {
    id: "flame-tongues",
    name: "Flame Tongues",
    category: "flames",
    description: "Rising flame shapes in rows.",
    svg: wrap(
      tile(
        "p-flame",
        48,
        `<path d="M24 2C30 12 38 16 36 28C34 38 28 44 24 46C20 44 14 38 12 28C10 16 18 12 24 2Z" fill="currentColor"/>` +
          `<path d="M24 18C27 24 30 28 28 34C27 39 25 42 24 43C23 42 21 39 20 34C18 28 21 24 24 18Z" fill="#0E0E10" opacity="0.5"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-flame)"/>`
    ),
  },
  {
    id: "flame-scale",
    name: "Flame Scale",
    category: "flames",
    description: "Overlapping flame arcs.",
    svg: wrap(
      tile(
        "p-flame-scale",
        40,
        `<path d="M0 36C8 22 14 10 20 0C26 10 32 22 40 36C30 31 26 28 20 20C14 28 10 31 0 36Z" fill="currentColor"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-flame-scale)"/>`
    ),
  },
  {
    id: "flame-lines",
    name: "Ember Lines",
    category: "flames",
    description: "Curved rising ember strokes.",
    svg: wrap(
      tile(
        "p-ember",
        36,
        `<path d="M6 36C12 24 8 14 18 0M22 36C28 22 22 12 30 0" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-ember)"/>`
    ),
  },
  // ── Abstract ───────────────────────────────────────────────────────────────
  {
    id: "stars",
    name: "Star Field",
    category: "abstract",
    description: "Scattered stars all over the print.",
    svg: wrap(
      tile(
        "p-stars",
        56,
        `<path d="M14 6L16.9 12.4L24 13.1L18.7 17.9L20.2 24.8L14 21.2L7.8 24.8L9.3 17.9L4 13.1L11.1 12.4Z" fill="currentColor"/><path d="M40 30L42 34.2L46.5 34.6L43 37.8L44 42L40 39.6L36 42L37 37.8L33.5 34.6L38 34.2Z" fill="currentColor"/>`
      ),
      `<rect width="300" height="400" fill="url(#p-stars)"/>`
    ),
  },
  {
    id: "waves",
    name: "Liquid Waves",
    category: "abstract",
    description: "Flowing parallel wave lines.",
    svg: wrap(
      tile("p-waves", 48, `<path d="M0 12C12 0 12 24 24 12C36 0 36 24 48 12M0 36C12 24 12 48 24 36C36 24 36 48 48 36" stroke="currentColor" stroke-width="4"/>`),
      `<rect width="300" height="400" fill="url(#p-waves)"/>`
    ),
  },
  {
    id: "orbital",
    name: "Orbital Rings",
    category: "abstract",
    description: "Off-centre orbit lines and crosses.",
    svg: wrap(
      tile("p-orbital", 64, `<circle cx="32" cy="32" r="24" stroke="currentColor" stroke-width="2"/><ellipse cx="32" cy="32" rx="30" ry="12" stroke="currentColor" stroke-width="2" transform="rotate(30 32 32)"/><path d="M32 2V8M32 56V62M2 32H8M56 32H62" stroke="currentColor" stroke-width="2"/>`),
      `<rect width="300" height="400" fill="url(#p-orbital)"/>`
    ),
  },
];

export function patternById(id: string): PatternDef | null {
  return PATTERNS.find((p) => p.id === id) ?? null;
}

/** View-box size used when a pattern covers the whole shirt panel (10 units = 1 cm). */
const PATTERN_AREA_UNITS = {
  torso: { w: 800, h: 665 },
  sleeve: { w: 270, h: 500 },
};

/**
 * Rebuild a pattern SVG for the whole shirt panel. The tile definitions keep
 * their size, so the pattern repeats more times instead of getting stretched.
 */
export function patternSvgForPlacement(
  pattern: PatternDef,
  placement: "front" | "back" | "left-sleeve" | "right-sleeve" = "front"
): string {
  const sleeve = placement === "left-sleeve" || placement === "right-sleeve";
  const { w, h } = sleeve ? PATTERN_AREA_UNITS.sleeve : PATTERN_AREA_UNITS.torso;
  return pattern.svg
    .replace('viewBox="0 0 300 400"', `viewBox="0 0 ${w} ${h}"`)
    .replace(
      /<rect width="300" height="400" fill="(url\(#[^)]+\))"\/>(?=<\/svg>$)/,
      `<rect width="${w}" height="${h}" fill="$1"/>`
    );
}

/** Inline data URL for a pattern preview swatch. */
export function patternPreviewUrl(svg: string, ink: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    svg.replace(/currentColor/gi, ink)
  )}`;
}
