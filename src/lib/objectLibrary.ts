/**
 * Searchable object library for the Design Studio.
 *
 * Every object is a compact vector SVG. Monochrome objects use `currentColor`,
 * so the studio ink tint colours them. Coloured objects carry their own fixed
 * palette. The artwork is kept as vector markup, so it stays sharp at any
 * print size.
 */

export type ObjectType =
  | "illustrations"
  | "stickers"
  | "symbols"
  | "objects"
  | "animals"
  | "nature"
  | "typography"
  | "abstract"
  | "vintage"
  | "gothic"
  | "minimalist";

export type ObjectSubject =
  | "animals"
  | "flowers"
  | "skulls"
  | "butterflies"
  | "dragons"
  | "hearts"
  | "space"
  | "vehicles"
  | "sports"
  | "music"
  | "gaming"
  | "anime"
  | "gothic"
  | "graffiti"
  | "abstract"
  | "vintage"
  | "streetwear"
  | "culture";

export type ObjectStyle = "monochrome" | "coloured";
export type ObjectDetail = "minimal" | "detailed";

export interface LibraryObject {
  id: string;
  name: string;
  type: ObjectType;
  subject: ObjectSubject;
  /** Extra search keywords (lower case). */
  tags: string[];
  style: ObjectStyle;
  detail: ObjectDetail;
  /** 0–100, higher is more popular. */
  popularity: number;
  /** Higher = newer. Used by the "Recently added" sort. */
  added: number;
  svg: string;
}

const S = (inner: string, vb = "0 0 100 100") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none">${inner}</svg>`;

const radial = (n: number, cx: number, cy: number, fn: (deg: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn((360 / n) * i, i)).join("");

const pixelRows = (rows: string[], cell: number) =>
  rows
    .flatMap((row, r) =>
      [...row].map((ch, c) =>
        ch === "1"
          ? `<rect x="${(100 - rows[0].length * cell) / 2 + c * cell}" y="${
              (100 - rows.length * cell) / 2 + r * cell
            }" width="${cell}" height="${cell}" fill="currentColor"/>`
          : ""
      )
    )
    .join("");

const burstPoints = (n: number, cx: number, cy: number, outer: number, inner: number) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / n - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

const RAW: Omit<LibraryObject, "added">[] = [
  // ── Animals ────────────────────────────────────────────────────────────────
  {
    id: "lib-wolf-head",
    name: "Wolf Howl",
    type: "illustrations",
    subject: "animals",
    tags: ["wolf", "dog", "canine", "wild", "wildlife", "predator", "forest", "pack", "animal"],
    style: "monochrome",
    detail: "detailed",
    popularity: 92,
    svg: S(
      `<path fill="currentColor" d="M18 8 L32 30 L50 22 L68 30 L82 8 L86 42 L78 58 L66 70 L56 92 L50 84 L44 92 L34 70 L22 58 L14 42 Z"/><path fill="currentColor" d="M22 48 L30 62 L38 66 L30 58 Z M78 48 L70 62 L62 66 L70 58 Z"/>`
    ),
  },
  {
    id: "lib-tiger-face",
    name: "Tiger Roar",
    type: "illustrations",
    subject: "animals",
    tags: ["tiger", "cat", "big cat", "wild", "jungle", "roar", "animal", "wildlife", "feline"],
    style: "monochrome",
    detail: "detailed",
    popularity: 88,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="54" r="30"/><path d="M24 34 L22 14 L40 26 M76 34 L78 14 L60 26"/><path d="M38 54 L28 50 M62 54 L72 50 M36 66 L28 68 M64 66 L72 68 M50 62 V70 M42 74 Q50 80 58 74"/><path d="M34 40 L28 34 M66 40 L72 34 M50 22 V30"/></g>`
    ),
  },
  {
    id: "lib-coiled-snake",
    name: "Coiled Snake",
    type: "animals",
    subject: "animals",
    tags: ["snake", "serpent", "reptile", "viper", "cobra", "animal", "wild", "venom"],
    style: "monochrome",
    detail: "detailed",
    popularity: 71,
    svg: S(
      `<path d="M30 86 C60 86 72 74 62 62 C52 50 28 52 28 38 C28 26 42 18 58 18 L72 18" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path fill="currentColor" d="M70 8 L90 18 L70 28 Z"/><path d="M90 18 L99 14 M90 18 L99 22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
    ),
  },
  {
    id: "lib-eagle-wings",
    name: "Eagle Wings",
    type: "animals",
    subject: "animals",
    tags: ["eagle", "bird", "wings", "freedom", "hawk", "animal", "wildlife", "feathers", "fly"],
    style: "monochrome",
    detail: "detailed",
    popularity: 76,
    svg: S(
      `<path fill="currentColor" d="M50 42 L38 22 L42 44 L26 26 L32 50 L12 34 L22 58 L4 48 L20 70 L10 70 L34 82 L50 78 L66 82 L90 70 L80 70 L96 48 L78 58 L88 34 L68 50 L74 26 L58 44 L62 22 Z"/>`
    ),
  },
  {
    id: "lib-paw-print",
    name: "Paw Print",
    type: "animals",
    subject: "animals",
    tags: ["paw", "dog", "cat", "pet", "puppy", "kitten", "animal", "footprint", "print"],
    style: "monochrome",
    detail: "minimal",
    popularity: 80,
    svg: S(
      `<ellipse cx="50" cy="62" rx="18" ry="15" fill="currentColor"/><ellipse cx="26" cy="42" rx="8" ry="10" fill="currentColor" transform="rotate(-20 26 42)"/><ellipse cx="42" cy="28" rx="8" ry="11" fill="currentColor"/><ellipse cx="58" cy="28" rx="8" ry="11" fill="currentColor"/><ellipse cx="74" cy="42" rx="8" ry="10" fill="currentColor" transform="rotate(20 74 42)"/>`
    ),
  },
  {
    id: "lib-shark-fin",
    name: "Shark Fin",
    type: "stickers",
    subject: "animals",
    tags: ["shark", "fin", "ocean", "sea", "fish", "predator", "animal", "surf"],
    style: "monochrome",
    detail: "minimal",
    popularity: 64,
    svg: S(
      `<path fill="currentColor" d="M18 66 C34 66 44 20 54 14 C56 34 70 58 84 66 Z"/><path d="M8 74 Q24 68 40 74 T72 74 T92 74" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
    ),
  },

  // ── Flowers & plants ──────────────────────────────────────────────────────
  {
    id: "lib-rose-bloom",
    name: "Rose Bloom",
    type: "illustrations",
    subject: "flowers",
    tags: ["rose", "flower", "floral", "romance", "blossom", "plant", "nature", "petal"],
    style: "monochrome",
    detail: "detailed",
    popularity: 90,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M50 32 C40 32 34 40 38 48 C42 57 60 58 64 46 C67 36 56 28 46 32 C32 37 28 58 40 68 C52 78 72 72 78 58"/><path d="M42 78 L50 94 L58 78"/></g><path fill="currentColor" d="M26 50 C16 52 10 58 8 64 C18 62 24 58 26 54 Z"/>`
    ),
  },
  {
    id: "lib-lotus",
    name: "Lotus Flower",
    type: "nature",
    subject: "flowers",
    tags: ["lotus", "flower", "calm", "zen", "meditation", "plant", "nature", "bloom", "peace"],
    style: "monochrome",
    detail: "detailed",
    popularity: 73,
    svg: S(
      `<path fill="currentColor" d="M50 14 C42 30 42 52 50 70 C58 52 58 30 50 14 Z"/><path fill="currentColor" d="M50 70 C36 64 26 46 26 30 C38 38 48 52 50 70 Z M50 70 C64 64 74 46 74 30 C62 38 52 52 50 70 Z"/><path fill="currentColor" d="M50 72 C30 72 14 60 8 46 C24 48 40 56 50 72 Z M50 72 C70 72 86 60 92 46 C76 48 60 56 50 72 Z"/><path fill="currentColor" d="M32 78 H68 L62 88 H38 Z"/>`
    ),
  },
  {
    id: "lib-sunflower",
    name: "Sunflower",
    type: "illustrations",
    subject: "flowers",
    tags: ["sunflower", "flower", "floral", "summer", "yellow", "plant", "nature", "bloom", "seed"],
    style: "coloured",
    detail: "detailed",
    popularity: 78,
    svg: S(
      radial(
        12,
        50,
        50,
        (deg) =>
          `<ellipse cx="50" cy="22" rx="7" ry="15" fill="#F6B800" transform="rotate(${deg} 50 50)"/>`
      ) +
        `<circle cx="50" cy="50" r="16" fill="#5C3A16"/>` +
        radial(8, 50, 50, (deg) => {
          const a = (deg * Math.PI) / 180;
          return `<circle cx="${(50 + 8 * Math.cos(a)).toFixed(1)}" cy="${(50 + 8 * Math.sin(a)).toFixed(1)}" r="2" fill="#F6B800"/>`;
        }) +
        `<circle cx="50" cy="50" r="2.5" fill="#F6B800"/>`
    ),
  },
  {
    id: "lib-monstera",
    name: "Monstera Leaf",
    type: "nature",
    subject: "flowers",
    tags: ["monstera", "leaf", "plant", "tropical", "palm", "nature", "jungle", "botanical", "green"],
    style: "monochrome",
    detail: "minimal",
    popularity: 69,
    svg: S(
      `<path fill="currentColor" d="M50 6 C30 18 16 42 18 66 C24 62 30 60 34 62 C26 54 26 46 30 40 C34 48 40 54 46 56 C36 44 36 30 42 20 C46 34 50 44 56 50 L62 92 L68 92 L64 44 C72 34 80 22 82 10 C70 14 60 20 54 28 C52 18 52 10 50 6 Z"/>`
    ),
  },
  {
    id: "lib-cactus",
    name: "Desert Cactus",
    type: "nature",
    subject: "flowers",
    tags: ["cactus", "plant", "desert", "succulent", "nature", "mexico", "west", "botanical"],
    style: "monochrome",
    detail: "minimal",
    popularity: 60,
    svg: S(
      `<rect x="40" y="22" width="18" height="58" rx="9" fill="currentColor"/><path fill="currentColor" d="M40 56 H28 C20 56 20 40 26 40 C30 40 30 46 30 48 V50 H40 Z M58 46 H70 C78 46 78 30 72 30 C68 30 68 36 68 38 V40 H58 Z"/><rect x="30" y="80" width="38" height="8" rx="3" fill="currentColor"/>`
    ),
  },

  // ── Skulls & bones ────────────────────────────────────────────────────────
  {
    id: "lib-skull-crossbones",
    name: "Skull & Crossbones",
    type: "gothic",
    subject: "skulls",
    tags: ["skull", "bones", "crossbones", "pirate", "death", "danger", "skeleton", "goth"],
    style: "monochrome",
    detail: "detailed",
    popularity: 85,
    svg: S(
      `<path fill="currentColor" fill-rule="evenodd" d="M50 8 C31 8 21 23 23 38 C25 49 32 54 37 57 V70 H63 V57 C68 54 75 49 77 38 C79 23 69 8 50 8 Z M36 34 a7 8 0 1 0 14 0 a7 8 0 1 0 -14 0 Z M50 34 a7 8 0 1 0 14 0 a7 8 0 1 0 -14 0 Z M50 47 L44 57 H56 Z M48 60 h4 v10 h-4 Z M52 60 h4 v10 h-4 Z"/><path d="M22 80 L78 92 M78 80 L22 92" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="79" r="5" fill="currentColor"/><circle cx="76" cy="79" r="5" fill="currentColor"/>`
    ),
  },
  {
    id: "lib-bone",
    name: "Bone",
    type: "stickers",
    subject: "skulls",
    tags: ["bone", "bones", "dog", "skeleton", "skull", "treat", "goth"],
    style: "monochrome",
    detail: "minimal",
    popularity: 58,
    svg: S(
      `<g fill="currentColor"><rect x="22" y="44" width="56" height="12" rx="6" transform="rotate(-35 50 50)"/><circle cx="26" cy="64" r="8"/><circle cx="36" cy="74" r="8"/><circle cx="64" cy="26" r="8"/><circle cx="74" cy="36" r="8"/></g>`
    ),
  },
  {
    id: "lib-horned-skull",
    name: "Horned Skull",
    type: "gothic",
    subject: "skulls",
    tags: ["skull", "horns", "demon", "devil", "death", "punk", "goth", "dark", "skeleton"],
    style: "monochrome",
    detail: "detailed",
    popularity: 74,
    svg: S(
      `<path fill="currentColor" d="M34 16 L24 4 L42 12 Z M66 16 L76 4 L58 12 Z"/><path fill="currentColor" fill-rule="evenodd" d="M50 12 C32 12 24 26 28 40 C31 50 34 54 36 58 V74 H44 V66 H48 V78 H52 V66 H56 V74 H64 V58 C66 54 69 50 72 40 C76 26 68 12 50 12 Z M34 40 a6 6.5 0 1 0 12 0 a6 6.5 0 1 0 -12 0 Z M54 40 a6 6.5 0 1 0 12 0 a6 6.5 0 1 0 -12 0 Z M50 50 L45 58 H55 Z"/>`
    ),
  },
  {
    id: "lib-skeleton-hand",
    name: "Skeleton Hand",
    type: "gothic",
    subject: "skulls",
    tags: ["skeleton", "hand", "bones", "spooky", "halloween", "goth", "skull", "punk"],
    style: "monochrome",
    detail: "detailed",
    popularity: 77,
    svg: S(
      `<g fill="currentColor"><rect x="28" y="56" width="9" height="36" rx="4.5"/><rect x="39" y="46" width="9" height="46" rx="4.5"/><rect x="50" y="42" width="9" height="50" rx="4.5"/><rect x="61" y="50" width="9" height="42" rx="4.5"/><path d="M27 62 C28 74 34 82 42 86 H60 C68 80 72 70 72 60 V52 H27 Z"/><rect x="66" y="64" width="24" height="8" rx="4" transform="rotate(-35 66 64)"/></g>`
    ),
  },

  // ── Butterflies ───────────────────────────────────────────────────────────
  {
    id: "lib-death-moth",
    name: "Death Moth",
    type: "gothic",
    subject: "butterflies",
    tags: ["moth", "butterfly", "insect", "wings", "goth", "dark", "night", "nature"],
    style: "monochrome",
    detail: "detailed",
    popularity: 82,
    svg: S(
      `<path fill="currentColor" d="M50 42 C40 20 18 12 8 20 C12 34 24 46 44 50 C24 54 14 66 12 80 C28 80 44 68 50 56 C56 68 72 80 88 80 C86 66 76 54 56 50 C76 46 88 34 92 20 C82 12 60 20 50 42 Z"/><ellipse cx="50" cy="50" rx="4" ry="16"/><path d="M46 34 C40 24 36 16 34 8 M54 34 C60 24 64 16 66 8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "lib-monarch",
    name: "Monarch Butterfly",
    type: "illustrations",
    subject: "butterflies",
    tags: ["butterfly", "monarch", "insect", "wings", "orange", "nature", "summer", "colourful"],
    style: "coloured",
    detail: "detailed",
    popularity: 86,
    svg: S(
      `<path fill="#F5820B" stroke="#161616" stroke-width="3" stroke-linejoin="round" d="M50 44 C42 22 22 12 10 20 C14 34 26 46 46 52 C26 56 16 68 14 82 C30 82 46 70 50 58 C54 70 70 82 86 82 C84 68 74 56 54 52 C74 46 86 34 90 20 C78 12 58 22 50 44 Z"/><ellipse cx="50" cy="52" rx="3.5" ry="14" fill="#161616"/><path d="M46 36 C40 26 36 18 34 10 M54 36 C60 26 64 18 66 10 M24 28 L34 38 M76 28 L66 38 M26 68 L36 62 M74 68 L64 62" stroke="#161616" stroke-width="2.5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "lib-butterfly-line",
    name: "Butterfly Outline",
    type: "minimalist",
    subject: "butterflies",
    tags: ["butterfly", "outline", "line", "insect", "wings", "minimal", "nature", "spring"],
    style: "monochrome",
    detail: "minimal",
    popularity: 55,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M50 44 C42 24 22 14 12 22 C16 36 28 46 46 52 C28 56 18 68 16 80 C32 80 46 70 50 58 C54 70 68 80 84 80 C82 68 72 56 54 52 C72 46 84 36 88 22 C78 14 58 24 50 44 Z"/><path d="M50 40 V66 M46 34 L38 18 M54 34 L62 18"/></g>`
    ),
  },

  // ── Dragons ───────────────────────────────────────────────────────────────
  {
    id: "lib-dragon-head",
    name: "Dragon Head",
    type: "illustrations",
    subject: "dragons",
    tags: ["dragon", "fantasy", "myth", "monster", "reptile", "fire", "wyvern", "beast"],
    style: "monochrome",
    detail: "detailed",
    popularity: 89,
    svg: S(
      `<path fill="currentColor" fill-rule="evenodd" d="M12 20 C22 26 30 26 38 20 L46 10 L48 22 C58 14 70 14 80 22 L94 28 L88 34 L96 42 L80 42 L84 50 L70 48 L72 58 L58 54 C54 66 44 72 32 72 L36 62 L26 66 L30 56 C20 52 12 42 12 30 Z M66 32 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M40 56 L46 62 L50 54 M48 68 L54 60 L58 66"/>`
    ),
  },
  {
    id: "lib-dragon-coil",
    name: "Dragon Coil",
    type: "illustrations",
    subject: "dragons",
    tags: ["dragon", "coil", "serpent", "fantasy", "myth", "monster", "spiral"],
    style: "monochrome",
    detail: "detailed",
    popularity: 66,
    svg: S(
      `<path d="M78 74 C90 58 88 36 70 24 C50 12 24 20 16 42 C10 60 22 80 42 82 C58 84 72 72 70 58 C68 46 54 40 44 46 C36 52 36 62 44 66" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><path fill="currentColor" d="M80 78 L96 80 L88 68 Z M78 72 L86 60 L94 70 Z M44 62 L58 54 L56 68 Z"/>`
    ),
  },

  // ── Hearts ────────────────────────────────────────────────────────────────
  {
    id: "lib-sacred-heart",
    name: "Sacred Heart",
    type: "gothic",
    subject: "hearts",
    tags: ["heart", "love", "flame", "tattoo", "sacred", "goth", "romance", "vintage"],
    style: "monochrome",
    detail: "detailed",
    popularity: 79,
    svg: S(
      `<g fill="currentColor"><path d="M50 88 C20 66 10 48 16 34 C22 22 40 22 50 38 C60 22 78 22 84 34 C90 48 80 66 50 88 Z"/><path d="M50 4 C44 16 46 26 50 32 C54 26 56 16 50 4 Z"/><path d="M50 24 V44 M42 34 H58" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M22 12 L28 22 M78 12 L72 22 M14 26 L22 30 M86 26 L78 30" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></g>`
    ),
  },
  {
    id: "lib-broken-heart",
    name: "Broken Heart",
    type: "stickers",
    subject: "hearts",
    tags: ["heart", "broken", "love", "sad", "breakup", "romance", "valentine"],
    style: "monochrome",
    detail: "minimal",
    popularity: 70,
    svg: S(
      `<path fill="currentColor" d="M48 32 C40 22 36 22 30 22 C20 24 14 34 20 48 C26 60 38 72 48 80 L44 64 L50 54 L44 44 Z M52 32 C60 22 64 22 70 22 C80 24 86 34 80 48 C74 60 62 72 52 80 L56 64 L50 54 L56 44 Z"/>`
    ),
  },
  {
    id: "lib-heartbeat",
    name: "Heartbeat",
    type: "symbols",
    subject: "hearts",
    tags: ["heart", "pulse", "ecg", "beat", "love", "health", "life", "romance"],
    style: "monochrome",
    detail: "minimal",
    popularity: 65,
    svg: S(
      `<path d="M50 84 C24 64 14 50 20 36 C26 24 42 24 50 38 C58 24 74 24 80 36 C86 50 76 64 50 84 Z" stroke="currentColor" stroke-width="4"/><path d="M8 54 H30 L38 40 L46 66 L54 46 L60 54 H92" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`
    ),
  },

  // ── Stars & planets ───────────────────────────────────────────────────────
  {
    id: "lib-ringed-planet",
    name: "Ringed Planet",
    type: "illustrations",
    subject: "space",
    tags: ["saturn", "planet", "space", "cosmos", "galaxy", "universe", "orbit", "stars", "astronomy"],
    style: "monochrome",
    detail: "minimal",
    popularity: 84,
    svg: S(
      `<circle cx="50" cy="50" r="24" fill="currentColor"/><ellipse cx="50" cy="50" rx="44" ry="12" stroke="currentColor" stroke-width="4" transform="rotate(-18 50 50)"/>`
    ),
  },
  {
    id: "lib-shooting-star",
    name: "Shooting Star",
    type: "minimalist",
    subject: "space",
    tags: ["star", "shooting star", "wish", "space", "sky", "meteor", "magic", "comet"],
    style: "monochrome",
    detail: "minimal",
    popularity: 76,
    svg: S(
      `<path fill="currentColor" d="M72 10 L78 24 L93 26 L82 36 L85 51 L72 43 L59 51 L62 36 L51 26 L66 24 Z"/><path d="M8 88 L50 46 M20 92 L46 66 M4 70 L30 44" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
    ),
  },
  {
    id: "lib-constellation",
    name: "Constellation",
    type: "minimalist",
    subject: "space",
    tags: ["constellation", "stars", "space", "night", "sky", "astrology", "zodiac", "galaxy"],
    style: "monochrome",
    detail: "detailed",
    popularity: 57,
    svg: S(
      `<path d="M14 70 L34 44 L54 56 L68 24 L86 36" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><circle cx="14" cy="70" r="4"/><circle cx="34" cy="44" r="4"/><circle cx="54" cy="56" r="4"/><circle cx="68" cy="24" r="4"/><circle cx="86" cy="36" r="4"/><circle cx="46" cy="82" r="2.5"/><circle cx="80" cy="70" r="2.5"/><circle cx="64" cy="86" r="1.8"/></g>`
    ),
  },

  // ── Cars & motorcycles ────────────────────────────────────────────────────
  {
    id: "lib-sports-car",
    name: "Sports Car",
    type: "objects",
    subject: "vehicles",
    tags: ["car", "sports car", "auto", "vehicle", "drive", "speed", "race", "racing", "motor"],
    style: "monochrome",
    detail: "detailed",
    popularity: 80,
    svg: S(
      `<path fill="currentColor" fill-rule="evenodd" d="M6 62 L10 50 L26 48 L38 36 L64 34 L76 46 L90 50 L94 62 V70 H84 C84 60 70 60 70 70 H36 C36 60 22 60 22 70 H6 Z M40 42 L52 40 L58 46 H34 Z"/><circle cx="29" cy="70" r="10" fill="currentColor"/><circle cx="77" cy="70" r="10" fill="currentColor"/>`
    ),
  },
  {
    id: "lib-motorcycle",
    name: "Motorcycle",
    type: "objects",
    subject: "vehicles",
    tags: ["motorcycle", "motorbike", "bike", "biker", "vehicle", "ride", "chopper", "speed", "race"],
    style: "monochrome",
    detail: "detailed",
    popularity: 75,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="70" r="15"/><circle cx="78" cy="70" r="15"/><path d="M22 70 L42 46 H64 L78 70 M42 46 L34 34 H44 M64 46 L72 34 H82 M50 70 H70 L60 52 M58 62 H72"/></g>`
    ),
  },
  {
    id: "lib-racing-flag",
    name: "Racing Flag",
    type: "stickers",
    subject: "vehicles",
    tags: ["flag", "racing", "race", "checkered", "speed", "car", "win", "grand prix", "motor"],
    style: "monochrome",
    detail: "minimal",
    popularity: 61,
    svg: S(
      `<path d="M24 12 V92" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path fill="currentColor" d="M28 14 C40 8 52 20 64 14 C72 10 80 12 86 16 V40 C80 36 72 34 64 38 C52 44 40 32 28 38 Z"/>`
    ),
  },

  // ── Sports objects ────────────────────────────────────────────────────────
  {
    id: "lib-basketball",
    name: "Basketball",
    type: "objects",
    subject: "sports",
    tags: ["basketball", "ball", "sport", "hoop", "nba", "streetball", "game", "orange"],
    style: "coloured",
    detail: "minimal",
    popularity: 72,
    svg: S(
      `<circle cx="50" cy="50" r="38" fill="#E8731B"/><g stroke="#1A1A1A" stroke-width="3.5"><circle cx="50" cy="50" r="38"/><path d="M12 50 H88 M50 12 V88 M22 24 C36 36 36 64 22 76 M78 24 C64 36 64 64 78 76"/></g>`
    ),
  },
  {
    id: "lib-soccer-ball",
    name: "Soccer Ball",
    type: "symbols",
    subject: "sports",
    tags: ["soccer", "football", "ball", "sport", "goal", "game", "team", "futbol"],
    style: "monochrome",
    detail: "minimal",
    popularity: 68,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linejoin="round"><circle cx="50" cy="50" r="38"/><polygon points="50,34 64,44 59,60 41,60 36,44" fill="currentColor"/><path d="M50 34 L50 12 M64 44 L84 38 M59 60 L72 80 M41 60 L28 80 M36 44 L16 38"/></g>`
    ),
  },
  {
    id: "lib-skateboard",
    name: "Skateboard",
    type: "stickers",
    subject: "sports",
    tags: ["skate", "skateboard", "skater", "board", "sport", "street", "skatepark", "trucks"],
    style: "monochrome",
    detail: "detailed",
    popularity: 67,
    svg: S(
      `<g fill="currentColor"><path d="M10 40 C20 34 34 38 50 38 C66 38 80 34 90 40 C92 42 90 46 86 46 H76 V50 H24 V46 H14 C10 46 8 42 10 40 Z"/><circle cx="28" cy="58" r="7"/><circle cx="72" cy="58" r="7"/></g>`
    ),
  },
  {
    id: "lib-boxing-glove",
    name: "Boxing Glove",
    type: "stickers",
    subject: "sports",
    tags: ["boxing", "glove", "boxer", "punch", "fight", "sport", "gym", "knockout"],
    style: "monochrome",
    detail: "minimal",
    popularity: 63,
    svg: S(
      `<path fill="currentColor" d="M30 20 C22 26 16 38 18 50 C8 52 6 64 14 70 C22 76 36 74 44 70 H58 C74 70 82 58 82 44 C82 30 74 20 62 20 C54 14 38 14 30 20 Z"/><rect x="42" y="70" width="28" height="14" rx="4" fill="currentColor"/>`
    ),
  },

  // ── Musical instruments ───────────────────────────────────────────────────
  {
    id: "lib-electric-guitar",
    name: "Electric Guitar",
    type: "objects",
    subject: "music",
    tags: ["guitar", "electric", "music", "instrument", "rock", "band", "riff", "strings", "musician"],
    style: "monochrome",
    detail: "detailed",
    popularity: 83,
    svg: S(
      `<g fill="currentColor"><path d="M44 4 L58 4 L62 14 L40 14 Z"/><rect x="46" y="14" width="8" height="46" rx="2"/><path d="M38 58 C26 58 20 68 24 76 C28 88 44 92 50 84 C56 92 72 88 76 76 C80 68 74 58 62 58 Z"/><path d="M50 78 V90" stroke="currentColor" stroke-width="3"/></g><g stroke="currentColor" stroke-width="3"><circle cx="40" cy="72" r="4"/><circle cx="60" cy="72" r="4"/></g>`
    ),
  },
  {
    id: "lib-boombox",
    name: "Boombox",
    type: "objects",
    subject: "music",
    tags: ["boombox", "radio", "speaker", "music", "cassette", "hip hop", "retro", "dj", "audio", "sound"],
    style: "monochrome",
    detail: "detailed",
    popularity: 81,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linejoin="round"><rect x="8" y="30" width="84" height="48" rx="8"/><path d="M24 22 H76 V30"/><rect x="38" y="40" width="24" height="12" rx="2"/><circle cx="28" cy="60" r="12"/><circle cx="72" cy="60" r="12"/><circle cx="28" cy="60" r="4" fill="currentColor"/><circle cx="72" cy="60" r="4" fill="currentColor"/></g>`
    ),
  },
  {
    id: "lib-headphones",
    name: "Headphones",
    type: "objects",
    subject: "music",
    tags: ["headphones", "music", "audio", "headset", "sound", "dj", "listen", "beats", "instrument"],
    style: "monochrome",
    detail: "minimal",
    popularity: 72,
    svg: S(
      `<path d="M22 58 V50 C22 30 36 16 50 16 C64 16 78 30 78 50 V58" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><rect x="12" y="56" width="18" height="30" rx="8" fill="currentColor"/><rect x="70" y="56" width="18" height="30" rx="8" fill="currentColor"/>`
    ),
  },
  {
    id: "lib-vinyl",
    name: "Vinyl Record",
    type: "objects",
    subject: "music",
    tags: ["vinyl", "record", "music", "disc", "lp", "dj", "turntable", "retro", "audio"],
    style: "monochrome",
    detail: "minimal",
    popularity: 64,
    svg: S(
      `<circle cx="50" cy="50" r="38" stroke="currentColor" stroke-width="4"/><circle cx="50" cy="50" r="28" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="50" r="19" stroke="currentColor" stroke-width="2"/><circle cx="50" cy="50" r="12" fill="currentColor"/><circle cx="50" cy="50" r="4" fill="#0e0e10"/>`
    ),
  },

  // ── Gaming objects ────────────────────────────────────────────────────────
  {
    id: "lib-gamepad",
    name: "Game Controller",
    type: "objects",
    subject: "gaming",
    tags: ["gamepad", "controller", "gaming", "gamer", "console", "video game", "play", "arcade", "dpad"],
    style: "monochrome",
    detail: "minimal",
    popularity: 87,
    svg: S(
      `<path fill="currentColor" fill-rule="evenodd" d="M28 32 H72 C86 32 94 46 94 62 C94 76 82 84 74 78 L64 68 H36 L26 78 C18 84 6 76 6 62 C6 46 14 32 28 32 Z M26 46 v8 h-8 v7 h8 v8 h7 v-8 h8 v-7 h-8 v-8 Z M68 48 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 Z M76 62 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 Z"/>`
    ),
  },
  {
    id: "lib-d20",
    name: "D20 Dice",
    type: "objects",
    subject: "gaming",
    tags: ["d20", "dice", "dnd", "rpg", "tabletop", "gaming", "game", "nerd", "dungeon"],
    style: "monochrome",
    detail: "detailed",
    popularity: 71,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linejoin="round"><polygon points="50,6 88,28 88,72 50,94 12,72 12,28"/><polygon points="50,24 74,66 26,66"/><path d="M50 24 V6 M74 66 L88 72 M26 66 L12 72 M50 24 L12 28 M50 24 L88 28"/></g>`
    ),
  },
  {
    id: "lib-pixel-heart",
    name: "Pixel Heart",
    type: "stickers",
    subject: "gaming",
    tags: ["pixel", "heart", "8bit", "retro", "gaming", "game", "arcade", "love", "gamer"],
    style: "monochrome",
    detail: "minimal",
    popularity: 66,
    svg: S(pixelRows(["01100110", "11111111", "11111111", "01111110", "00111100", "00011000"], 12)),
  },

  // ── Anime-inspired original illustrations ─────────────────────────────────
  {
    id: "lib-manga-eyes",
    name: "Manga Eyes",
    type: "illustrations",
    subject: "anime",
    tags: ["anime", "manga", "eyes", "japanese", "kawaii", "expression", "otaku", "comic"],
    style: "monochrome",
    detail: "detailed",
    popularity: 85,
    svg: S(
      `<g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 48 C20 30 40 30 46 48 C40 62 20 62 10 48 Z"/><path d="M54 48 C60 30 80 30 90 48 C80 62 60 62 54 48 Z"/><ellipse cx="28" cy="47" rx="8" ry="10" fill="currentColor" stroke="none"/><ellipse cx="72" cy="47" rx="8" ry="10" fill="currentColor" stroke="none"/><path d="M24 38 L22 32 M32 38 L34 32 M68 38 L66 32 M76 38 L78 32"/></g><path fill="currentColor" d="M50 14 L52 20 L58 22 L52 24 L50 30 L48 24 L42 22 L48 20 Z"/>`
    ),
  },
  {
    id: "lib-katana",
    name: "Katana",
    type: "illustrations",
    subject: "anime",
    tags: ["katana", "sword", "samurai", "japanese", "anime", "blade", "ninja", "warrior", "weapon"],
    style: "monochrome",
    detail: "detailed",
    popularity: 74,
    svg: S(
      `<g fill="currentColor"><path d="M40 60 L92 8 L96 12 L44 64 Z M84 6 L96 18 L98 12 L90 4 Z"/><rect x="27" y="59" width="26" height="6" rx="2" transform="rotate(45 40 62)"/><path d="M34 68 L10 92" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></g>`
    ),
  },
  {
    id: "lib-oni-mask",
    name: "Oni Mask",
    type: "illustrations",
    subject: "anime",
    tags: ["oni", "mask", "demon", "japanese", "anime", "samurai", "hannya", "festival", "myth"],
    style: "monochrome",
    detail: "detailed",
    popularity: 78,
    svg: S(
      `<path fill="currentColor" d="M34 16 L24 4 L42 12 Z M66 16 L76 4 L58 12 Z"/><path fill="currentColor" fill-rule="evenodd" d="M50 14 C32 14 22 28 24 44 L12 34 L14 52 C12 70 28 86 50 90 C72 86 88 70 86 52 L88 34 L76 44 C78 28 68 14 50 14 Z M34 46 l12 6 -12 4 Z M66 46 l-12 6 12 4 Z M38 70 h24 l-6 8 -6 -6 -6 6 Z M48 56 h4 v8 h-4 Z"/>`
    ),
  },

  // ── Gothic symbols ────────────────────────────────────────────────────────
  {
    id: "lib-ankh",
    name: "Ankh",
    type: "symbols",
    subject: "gothic",
    tags: ["ankh", "egypt", "symbol", "life", "goth", "occult", "key", "cross"],
    style: "monochrome",
    detail: "minimal",
    popularity: 68,
    svg: S(
      `<g stroke="currentColor" stroke-width="9" stroke-linecap="round"><ellipse cx="50" cy="28" rx="14" ry="18"/><path d="M50 46 V92 M28 58 H72"/></g>`
    ),
  },
  {
    id: "lib-coffin",
    name: "Coffin",
    type: "symbols",
    subject: "gothic",
    tags: ["coffin", "casket", "goth", "death", "halloween", "vampire", "dark", "symbol"],
    style: "monochrome",
    detail: "minimal",
    popularity: 70,
    svg: S(
      `<path fill="currentColor" fill-rule="evenodd" d="M32 8 H68 L84 34 L76 56 L64 92 H36 L24 56 L16 34 Z M46 30 h8 v16 h14 v8 h-14 v22 h-8 v-22 h-14 v-8 h14 Z"/>`
    ),
  },
  {
    id: "lib-vampire-bat",
    name: "Vampire Bat",
    type: "stickers",
    subject: "gothic",
    tags: ["bat", "vampire", "goth", "halloween", "night", "dark", "animal", "wings"],
    style: "monochrome",
    detail: "minimal",
    popularity: 77,
    svg: S(
      `<path fill="currentColor" d="M50 30 C46 22 42 20 38 24 C36 16 30 14 28 20 C24 14 14 14 8 22 C14 26 14 34 10 38 C18 38 24 42 22 50 C32 48 42 56 46 64 L50 58 L54 64 C58 56 68 48 78 50 C76 42 82 38 90 38 C86 34 86 26 92 22 C86 14 76 14 72 20 C70 14 64 16 62 24 C58 20 54 22 50 30 Z"/>`
    ),
  },
  {
    id: "lib-tattoo-dagger",
    name: "Tattoo Dagger",
    type: "vintage",
    subject: "gothic",
    tags: ["dagger", "knife", "tattoo", "old school", "goth", "vintage", "traditional", "blade", "punk"],
    style: "monochrome",
    detail: "detailed",
    popularity: 79,
    svg: S(
      `<g fill="currentColor"><path d="M50 4 L58 28 L58 60 H42 V28 Z"/><rect x="26" y="60" width="48" height="7" rx="3.5"/><rect x="45" y="67" width="10" height="22"/><circle cx="50" cy="93" r="6"/></g><path d="M42 44 C34 50 36 58 44 58 C38 64 44 72 50 68" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
    ),
  },

  // ── Graffiti elements ─────────────────────────────────────────────────────
  {
    id: "lib-spray-can",
    name: "Spray Can",
    type: "objects",
    subject: "graffiti",
    tags: ["spray", "spray can", "graffiti", "street art", "paint", "tag", "street", "artist", "can"],
    style: "monochrome",
    detail: "detailed",
    popularity: 76,
    svg: S(
      `<g fill="currentColor"><rect x="32" y="30" width="36" height="62" rx="5"/><rect x="38" y="22" width="24" height="10" rx="2"/><rect x="44" y="6" width="12" height="16" rx="2"/><rect x="32" y="44" width="36" height="6" fill="#0e0e10" opacity=".35"/><circle cx="80" cy="14" r="2.5"/><circle cx="88" cy="24" r="3"/><circle cx="82" cy="36" r="2.2"/><circle cx="92" cy="12" r="1.8"/></g>`
    ),
  },
  {
    id: "lib-graffiti-arrow",
    name: "Graffiti Arrow",
    type: "stickers",
    subject: "graffiti",
    tags: ["arrow", "graffiti", "tag", "street", "spray", "urban", "direction", "hip hop"],
    style: "monochrome",
    detail: "minimal",
    popularity: 62,
    svg: S(
      `<path fill="currentColor" d="M8 70 C20 38 44 24 72 26 L68 10 L94 34 L70 58 L72 42 C50 42 32 52 20 74 Z"/>`
    ),
  },
  {
    id: "lib-comic-burst",
    name: "Comic Burst",
    type: "stickers",
    subject: "graffiti",
    tags: ["burst", "comic", "pop art", "bang", "explosion", "graffiti", "sticker", "starburst"],
    style: "monochrome",
    detail: "minimal",
    popularity: 60,
    svg: S(`<polygon fill="currentColor" points="${burstPoints(12, 50, 50, 46, 32)}"/>`),
  },

  // ── Abstract shapes ───────────────────────────────────────────────────────
  {
    id: "lib-liquid-blob",
    name: "Liquid Blob",
    type: "abstract",
    subject: "abstract",
    tags: ["blob", "liquid", "abstract", "shape", "organic", "modern", "fluid", "wave"],
    style: "monochrome",
    detail: "minimal",
    popularity: 65,
    svg: S(
      `<path fill="currentColor" d="M30 12 C50 2 78 10 86 32 C94 54 76 74 56 84 C38 94 12 86 8 64 C4 42 12 22 30 12 Z"/>`
    ),
  },
  {
    id: "lib-spiral",
    name: "Spiral",
    type: "abstract",
    subject: "abstract",
    tags: ["spiral", "swirl", "abstract", "shape", "line", "hypnotic", "geometric", "modern"],
    style: "monochrome",
    detail: "minimal",
    popularity: 59,
    svg: S(
      `<path d="M50 50 C50 46 56 46 56 52 C56 62 42 64 38 52 C34 36 50 28 62 36 C76 46 72 70 52 76 C28 84 12 62 20 38 C28 16 56 8 78 22" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
    ),
  },
  {
    id: "lib-wave-lines",
    name: "Wave Lines",
    type: "abstract",
    subject: "abstract",
    tags: ["wave", "lines", "abstract", "shape", "pattern", "squiggle", "modern", "groovy"],
    style: "monochrome",
    detail: "minimal",
    popularity: 56,
    svg: S(
      `<g stroke="currentColor" stroke-width="5" stroke-linecap="round">${[22, 40, 58, 76]
        .map((y) => `<path d="M8 ${y} Q21 ${y - 10} 34 ${y} T60 ${y} T86 ${y}"/>`)
        .join("")}</g>`
    ),
  },

  // ── Vintage illustrations ─────────────────────────────────────────────────
  {
    id: "lib-compass-rose",
    name: "Compass Rose",
    type: "vintage",
    subject: "vintage",
    tags: ["compass", "rose", "navigation", "vintage", "retro", "travel", "adventure", "nautical", "explore"],
    style: "monochrome",
    detail: "detailed",
    popularity: 80,
    svg: S(
      `<circle cx="50" cy="50" r="40" stroke="currentColor" stroke-width="3.5"/><path fill="currentColor" d="M50 2 L59 41 L98 50 L59 59 L50 98 L41 59 L2 50 L41 41 Z"/><path d="M74 26 L56 44 M26 26 L44 44 M74 74 L56 56 M26 74 L44 56" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="6" fill="#0e0e10"/>`
    ),
  },
  {
    id: "lib-pocket-watch",
    name: "Pocket Watch",
    type: "vintage",
    subject: "vintage",
    tags: ["watch", "pocket watch", "time", "clock", "vintage", "retro", "classic", "antique"],
    style: "monochrome",
    detail: "detailed",
    popularity: 70,
    svg: S(
      `<g stroke="currentColor"><circle cx="50" cy="12" r="6" stroke-width="4"/><rect x="46" y="18" width="8" height="10" rx="2" fill="currentColor" stroke="none"/><circle cx="50" cy="58" r="30" stroke-width="5"/><circle cx="50" cy="58" r="23" stroke-width="2"/><path d="M50 40 V58 L64 66" stroke-width="4" stroke-linecap="round"/></g>`
    ),
  },
  {
    id: "lib-anchor",
    name: "Anchor",
    type: "vintage",
    subject: "vintage",
    tags: ["anchor", "sailor", "nautical", "sea", "ship", "ocean", "tattoo", "vintage", "sail"],
    style: "monochrome",
    detail: "detailed",
    popularity: 72,
    svg: S(
      `<g stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="14" r="8"/><path d="M50 24 V86 M30 38 H70"/><path d="M16 58 C16 78 32 90 50 90 C68 90 84 78 84 58"/><path d="M10 64 L16 52 L24 62 M90 64 L84 52 L76 62"/></g>`
    ),
  },
  {
    id: "lib-vintage-banner",
    name: "Vintage Banner",
    type: "vintage",
    subject: "vintage",
    tags: ["banner", "ribbon", "vintage", "retro", "label", "badge", "classic", "scroll"],
    style: "monochrome",
    detail: "minimal",
    popularity: 64,
    svg: S(
      `<g fill="currentColor"><path d="M16 28 H84 V56 H16 Z"/><path d="M16 28 L4 28 L12 42 L4 56 L16 56 Z M84 28 L96 28 L88 42 L96 56 L84 56 Z"/></g><path d="M26 42 H74" stroke="#0e0e10" stroke-width="4" stroke-linecap="round"/>`
    ),
  },

  // ── Streetwear typography ─────────────────────────────────────────────────
  {
    id: "lib-drip-type",
    name: "DRIP",
    type: "typography",
    subject: "streetwear",
    tags: ["drip", "text", "word", "logo", "streetwear", "slogan", "bold", "type", "brand"],
    style: "monochrome",
    detail: "minimal",
    popularity: 95,
    svg: S(
      `<text x="100" y="60" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="62" font-weight="900" letter-spacing="3" fill="currentColor">DRIP</text>`,
      "0 0 200 80"
    ),
  },
  {
    id: "lib-stay-weird",
    name: "Stay Weird",
    type: "typography",
    subject: "streetwear",
    tags: ["stay weird", "text", "quote", "slogan", "streetwear", "weird", "type", "bold", "statement"],
    style: "monochrome",
    detail: "minimal",
    popularity: 77,
    svg: S(
      `<text x="100" y="38" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="42" font-weight="900" letter-spacing="2" fill="currentColor">STAY</text><text x="100" y="82" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="42" font-weight="900" letter-spacing="2" fill="currentColor">WEIRD</text>`,
      "0 0 200 96"
    ),
  },
  {
    id: "lib-no-rules",
    name: "No Rules",
    type: "typography",
    subject: "streetwear",
    tags: ["no rules", "text", "quote", "slogan", "streetwear", "rebel", "type", "bold", "statement"],
    style: "monochrome",
    detail: "minimal",
    popularity: 70,
    svg: S(
      `<text x="100" y="42" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="36" font-weight="900" letter-spacing="1" fill="currentColor">NO RULES</text><path d="M30 58 H170" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,
      "0 0 200 72"
    ),
  },

  // ── Religious & cultural symbols ──────────────────────────────────────────
  {
    id: "lib-om",
    name: "Om",
    type: "symbols",
    subject: "culture",
    tags: ["om", "aum", "hindu", "spiritual", "meditation", "yoga", "culture", "religious", "symbol", "india"],
    style: "monochrome",
    detail: "detailed",
    popularity: 69,
    svg: S(
      `<text x="50" y="72" text-anchor="middle" font-family="Nirmala UI, Mangal, Noto Sans Devanagari, sans-serif" font-size="68" font-weight="700" fill="currentColor">&#2384;</text>`
    ),
  },
  {
    id: "lib-crescent-star",
    name: "Crescent & Star",
    type: "minimalist",
    subject: "culture",
    tags: ["crescent", "star", "moon", "islam", "religious", "culture", "symbol", "night", "sky"],
    style: "monochrome",
    detail: "minimal",
    popularity: 72,
    svg: S(
      `<path fill="currentColor" d="M46 8 C24 14 8 32 8 50 C8 70 24 88 46 92 C34 80 28 66 28 50 C28 34 34 20 46 8 Z"/><path fill="currentColor" d="M74 28 L79 40 L92 41 L82 49 L85 62 L74 55 L63 62 L66 49 L56 41 L69 40 Z"/>`
    ),
  },
  {
    id: "lib-hamsa",
    name: "Hamsa Hand",
    type: "symbols",
    subject: "culture",
    tags: ["hamsa", "hand", "protection", "blessing", "culture", "religious", "symbol", "amulet", "palm"],
    style: "monochrome",
    detail: "detailed",
    popularity: 61,
    svg: S(
      `<g stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M32 54 V30 C32 26 38 26 38 30 V46 V20 C38 16 44 16 44 20 V44 V16 C44 12 50 12 50 16 V44 V20 C50 16 56 16 56 20 V46 V32 C56 28 62 28 62 32 V54 C62 70 56 82 47 92 C38 82 32 70 32 54 Z"/></g><ellipse cx="47" cy="62" rx="8" ry="10" fill="currentColor"/>`
    ),
  },
  {
    id: "lib-peace-sign",
    name: "Peace Sign",
    type: "symbols",
    subject: "culture",
    tags: ["peace", "hippie", "love", "symbol", "culture", "protest", "sign", "sixties", "harmony"],
    style: "monochrome",
    detail: "minimal",
    popularity: 66,
    svg: S(
      `<g stroke="currentColor" stroke-width="7" stroke-linecap="round"><circle cx="50" cy="50" r="38"/><path d="M50 12 V88 M50 50 L24 74 M50 50 L76 74"/></g>`
    ),
  },
  {
    id: "lib-torii",
    name: "Torii Gate",
    type: "symbols",
    subject: "culture",
    tags: ["torii", "gate", "japan", "shrine", "japanese", "culture", "religious", "symbol", "asia"],
    style: "monochrome",
    detail: "minimal",
    popularity: 58,
    svg: S(
      `<g fill="currentColor"><path d="M6 16 C24 22 76 22 94 16 L92 26 C74 30 26 30 8 26 Z"/><rect x="12" y="34" width="76" height="8" rx="2"/><rect x="22" y="26" width="9" height="62" rx="2"/><rect x="69" y="26" width="9" height="62" rx="2"/><rect x="44" y="42" width="12" height="7" rx="2"/></g>`
    ),
  },
  {
    id: "lib-mandala",
    name: "Mandala",
    type: "illustrations",
    subject: "culture",
    tags: ["mandala", "spiritual", "meditation", "yoga", "culture", "religious", "pattern", "symmetry", "zen"],
    style: "monochrome",
    detail: "detailed",
    popularity: 67,
    svg: S(
      radial(
        12,
        50,
        50,
        (deg) =>
          `<ellipse cx="50" cy="24" rx="6" ry="14" stroke="currentColor" stroke-width="2.5" transform="rotate(${deg} 50 50)"/>`
      ) +
        radial(
          12,
          50,
          50,
          (deg) =>
            `<circle cx="50" cy="10" r="2.5" fill="currentColor" transform="rotate(${deg} 50 50)"/>`
        ) +
        `<circle cx="50" cy="50" r="40" stroke="currentColor" stroke-width="2"/><circle cx="50" cy="50" r="10" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="50" r="3" fill="currentColor"/>`
    ),
  },
];

/** Roughly how many characters wide vs. tall the object is. Texts are wide. */
export const OBJECTS: LibraryObject[] = RAW.map((o, i) => ({ ...o, added: 100 + i }));
