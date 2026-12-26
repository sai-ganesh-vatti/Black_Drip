/**
 * Built-in graphics library — stickers, illustrations and symbols as compact
 * vector SVGs. Every graphic uses `currentColor`, so the artwork colour picked
 * in the editor tints it when it is rasterised onto the garment.
 */

import { OBJECTS } from "./objectLibrary";

export type GraphicCategory = "stickers" | "illustrations" | "symbols";

export interface GraphicDef {
  id: string;
  name: string;
  category: GraphicCategory;
  svg: string;
}

export const GRAPHIC_CATEGORIES: { id: GraphicCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "stickers", label: "Stickers" },
  { id: "illustrations", label: "Illustrations" },
  { id: "symbols", label: "Symbols" },
];

const wrap = (inner: string, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" ${extra}>${inner}</svg>`;

const sunRays = Array.from(
  { length: 16 },
  (_, i) =>
    `<line x1="50" y1="2" x2="50" y2="24" stroke="currentColor" stroke-width="6" stroke-linecap="round" transform="rotate(${i * 22.5} 50 50)"/>`
).join("");

const checker = (() => {
  const cells: string[] = [];
  const n = 4;
  const s = 100 / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if ((r + c) % 2 === 0) {
        cells.push(`<rect x="${c * s}" y="${r * s}" width="${s}" height="${s}" fill="currentColor"/>`);
      }
    }
  }
  return cells.join("");
})();

const halftone = (() => {
  const dots: string[] = [];
  const n = 5;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const k = 1 - (r + c) / (2 * n - 2);
      const radius = 1.6 + k * 7.4;
      dots.push(`<circle cx="${10 + c * 20}" cy="${10 + r * 20}" r="${radius.toFixed(1)}" fill="currentColor"/>`);
    }
  }
  return dots.join("");
})();

export const GRAPHICS: GraphicDef[] = [
  // ── Stickers ───────────────────────────────────────────────────────────────
  {
    id: "star",
    name: "Star",
    category: "stickers",
    svg: wrap(
      `<polygon fill="currentColor" points="50,4 61.8,36.8 96.5,37.3 68.7,58.5 79.1,91.7 50,72 20.9,91.7 31.3,58.5 3.5,37.3 38.2,36.8"/>`
    ),
  },
  {
    id: "sparkle",
    name: "Sparkle",
    category: "stickers",
    svg: wrap(
      `<path fill="currentColor" d="M50 2C55.5 35 65 44.5 98 50C65 55.5 55.5 65 50 98C44.5 65 35 55.5 2 50C35 44.5 44.5 35 50 2Z"/>`
    ),
  },
  {
    id: "bolt",
    name: "Lightning",
    category: "stickers",
    svg: wrap(`<polygon fill="currentColor" points="60,2 18,56 45,56 36,98 82,40 55,40"/>`),
  },
  {
    id: "heart",
    name: "Heart",
    category: "stickers",
    svg: wrap(
      `<path fill="currentColor" d="M50 90C18 68 4 49 4 32C4 17 16 6 30 6C39 6 46 11 50 20C54 11 61 6 70 6C84 6 96 17 96 32C96 49 82 68 50 90Z"/>`
    ),
  },
  {
    id: "smiley",
    name: "Smiley",
    category: "stickers",
    svg: wrap(
      `<circle cx="50" cy="50" r="43" stroke="currentColor" stroke-width="7"/><circle cx="35" cy="40" r="5.5" fill="currentColor"/><circle cx="65" cy="40" r="5.5" fill="currentColor"/><path d="M28 60C34 74 66 74 72 60" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`
    ),
  },
  {
    id: "crown",
    name: "Crown",
    category: "stickers",
    svg: wrap(`<polygon fill="currentColor" points="8,82 4,24 30,46 50,10 70,46 96,24 92,82"/>`),
  },
  {
    id: "arrow",
    name: "Arrow",
    category: "stickers",
    svg: wrap(
      `<path d="M12 88L82 18M82 18H44M82 18V56" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
  },
  {
    id: "diamond",
    name: "Diamond",
    category: "stickers",
    svg: wrap(
      `<polygon fill="currentColor" points="50,6 92,42 50,96 8,42"/><polygon fill="#000000" fill-opacity="0.2" points="50,18 76,42 50,80 24,42"/>`
    ),
  },
  {
    id: "skull",
    name: "Skull",
    category: "stickers",
    svg: wrap(
      `<path fill="currentColor" d="M50 6C25 6 10 23 10 44C10 56 16 65 24 70V82C24 88 29 92 35 92H65C71 92 76 88 76 82V70C84 65 90 56 90 44C90 23 75 6 50 6Z"/><circle cx="36" cy="46" r="9" fill="#000000" fill-opacity="0.5"/><circle cx="64" cy="46" r="9" fill="#000000" fill-opacity="0.5"/><path d="M50 58L43 70H57Z" fill="#000000" fill-opacity="0.5"/><path d="M38 82V92M50 82V92M62 82V92" stroke="#000000" stroke-opacity="0.4" stroke-width="4"/>`
    ),
  },

  // ── Illustrations ──────────────────────────────────────────────────────────
  {
    id: "flame",
    name: "Flame",
    category: "illustrations",
    svg: wrap(
      `<path fill="currentColor" d="M52 2C60 20 80 30 78 58C77 80 63 96 50 98C35 96 22 82 23 62C24 48 34 42 36 28C40 34 44 38 45 44C49 32 54 20 52 2Z"/><path fill="#000000" fill-opacity="0.25" d="M50 58C58 66 62 74 60 84C58 92 53 96 50 97C45 95 39 90 38 82C37 72 44 66 50 58Z"/>`
    ),
  },
  {
    id: "sunburst",
    name: "Sunburst",
    category: "illustrations",
    svg: wrap(`${sunRays}<circle cx="50" cy="50" r="21" fill="currentColor"/>`),
  },
  {
    id: "moon",
    name: "Crescent",
    category: "illustrations",
    svg: wrap(`<path fill="currentColor" d="M62 4A46 46 0 1 0 96 66A38 38 0 1 1 62 4Z"/>`),
  },
  {
    id: "rose",
    name: "Rose",
    category: "illustrations",
    svg: wrap(
      `<path stroke="currentColor" stroke-width="6" stroke-linecap="round" d="M50 34C58 30 66 36 64 46C62 56 50 60 40 54C28 46 28 30 40 20C54 8 74 14 78 32C82 52 68 68 48 70C32 72 22 64 20 56"/><path stroke="currentColor" stroke-width="6" stroke-linecap="round" d="M48 70L48 98M48 82C38 76 30 78 26 84M48 88C58 82 66 84 70 90"/>`
    ),
  },
  {
    id: "eye",
    name: "Eye",
    category: "illustrations",
    svg: wrap(
      `<path d="M6 50C20 26 38 18 50 18C62 18 80 26 94 50C80 74 62 82 50 82C38 82 20 74 6 50Z" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><circle cx="50" cy="50" r="14" fill="currentColor"/>`
    ),
  },
  {
    id: "butterfly",
    name: "Butterfly",
    category: "illustrations",
    svg: wrap(
      `<path fill="currentColor" d="M50 34C42 14 20 4 10 12C0 20 6 40 24 46C12 48 8 60 16 68C24 76 42 68 50 54Z"/><path fill="currentColor" d="M50 34C58 14 80 4 90 12C100 20 94 40 76 46C88 48 92 60 84 68C76 76 58 68 50 54Z"/><path stroke="currentColor" stroke-width="5" stroke-linecap="round" d="M50 30V74M50 30C46 24 42 20 38 18M50 30C54 24 58 20 62 18"/>`
    ),
  },
  {
    id: "wave",
    name: "Waves",
    category: "illustrations",
    svg: wrap(
      `<path d="M4 36C16 22 28 22 40 36C52 50 64 50 76 36C84 26 92 24 98 28" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M4 58C16 44 28 44 40 58C52 72 64 72 76 58C84 48 92 46 98 50" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M4 80C16 66 28 66 40 80C52 94 64 94 76 80C84 70 92 68 98 72" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`
    ),
  },
  {
    id: "drip",
    name: "Drip",
    category: "illustrations",
    svg: wrap(
      `<path fill="currentColor" d="M8 36C8 14 30 4 50 8C70 4 92 14 92 36C92 44 80 46 78 38C76 32 68 34 68 44L68 76C68 86 58 86 58 76L58 48C58 40 46 40 46 50L46 66C46 76 36 76 36 66L36 46C36 38 26 38 26 48L26 84C26 94 16 94 16 84L16 46C16 44 8 44 8 36Z"/><circle cx="80" cy="70" r="5" fill="currentColor"/><circle cx="14" cy="74" r="4" fill="currentColor"/>`
    ),
  },

  // ── Symbols ────────────────────────────────────────────────────────────────
  {
    id: "yinyang",
    name: "Balance",
    category: "symbols",
    svg: wrap(
      `<circle cx="50" cy="50" r="45" stroke="currentColor" stroke-width="6"/><path fill="currentColor" d="M50 5A45 45 0 0 0 50 95A22.5 22.5 0 0 0 50 50A22.5 22.5 0 0 1 50 5Z"/><circle cx="50" cy="27" r="6" fill="#000000" fill-opacity="0.45"/><circle cx="50" cy="73" r="6" fill="#000000" fill-opacity="0.45"/>`
    ),
  },
  {
    id: "checker",
    name: "Checkerboard",
    category: "symbols",
    svg: wrap(checker),
  },
  {
    id: "halftone",
    name: "Halftone",
    category: "symbols",
    svg: wrap(halftone),
  },
  {
    id: "links",
    name: "Chain Links",
    category: "symbols",
    svg: wrap(
      `<g stroke="currentColor" stroke-width="7"><rect x="14" y="37" width="48" height="26" rx="13" transform="rotate(-40 38 50)"/><rect x="38" y="37" width="48" height="26" rx="13" transform="rotate(-40 62 50)"/></g>`
    ),
  },
  {
    id: "target",
    name: "Target",
    category: "symbols",
    svg: wrap(
      `<circle cx="50" cy="50" r="42" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="50" r="24" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="50" r="7" fill="currentColor"/><path d="M50 0V22M50 78V100M0 50H22M78 50H100" stroke="currentColor" stroke-width="6"/>`
    ),
  },
  {
    id: "cross",
    name: "Cross",
    category: "symbols",
    svg: wrap(`<path fill="currentColor" d="M36 6H64V36H94V64H64V94H36V64H6V36H36Z"/>`),
  },
  {
    id: "web",
    name: "Web",
    category: "symbols",
    svg: wrap(
      `<g stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M6 6L94 94M6 6L94 44M6 6L44 94M6 6L74 82M6 6L82 74M6 6L94 6M6 6L6 94"/><path d="M30 30C38 26 44 26 50 30M50 50C62 42 74 42 84 50M14 14C24 10 34 10 44 16"/></g>`
    ),
  },
  {
    id: "plus",
    name: "Plus",
    category: "symbols",
    svg: wrap(
      `<path fill="currentColor" d="M40 8H60V40H92V60H60V92H40V60H8V40H40Z"/>`
    ),
  },
];

/** Minimal shape shared by the built-in graphics and the object library. */
export interface GraphicLookup {
  id: string;
  name: string;
  svg: string;
}

export function graphicById(id: string | undefined): GraphicLookup | null {
  if (!id) return null;
  const g = GRAPHICS.find((x) => x.id === id);
  if (g) return g;
  const o = OBJECTS.find((x) => x.id === id);
  return o ? { id: o.id, name: o.name, svg: o.svg } : null;
}
