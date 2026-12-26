import { GRAPHICS } from "./graphics";
import {
  OBJECTS,
  type LibraryObject,
  type ObjectDetail,
  type ObjectStyle,
  type ObjectSubject,
  type ObjectType,
} from "./objectLibrary";

/**
 * Search layer for the object library. Built-in graphics (old and new) are
 * merged into one index and searched with a small keyword scorer:
 * name matches weigh most, then tags, then category keywords.
 */

export const SUBJECT_LABELS: Record<ObjectSubject, string> = {
  animals: "Animals",
  flowers: "Flowers & Plants",
  skulls: "Skulls & Bones",
  butterflies: "Butterflies",
  dragons: "Dragons",
  hearts: "Hearts",
  space: "Stars & Planets",
  vehicles: "Cars & Motorcycles",
  sports: "Sports Objects",
  music: "Musical Instruments",
  gaming: "Gaming",
  anime: "Anime-Inspired",
  gothic: "Gothic Symbols",
  graffiti: "Graffiti",
  abstract: "Abstract Shapes",
  vintage: "Vintage",
  streetwear: "Streetwear",
  culture: "Religious & Cultural",
};

export const OBJECT_SUBJECTS: { id: ObjectSubject; label: string }[] = (
  Object.keys(SUBJECT_LABELS) as ObjectSubject[]
).map((id) => ({ id, label: SUBJECT_LABELS[id] }));

export const TYPE_LABELS: Record<ObjectType, string> = {
  illustrations: "Illustrations",
  stickers: "Stickers",
  symbols: "Symbols",
  objects: "Objects",
  animals: "Animals",
  nature: "Nature",
  typography: "Typography",
  abstract: "Abstract",
  vintage: "Vintage",
  gothic: "Gothic",
  minimalist: "Minimalist",
};

export const OBJECT_TYPES: { id: ObjectType | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "illustrations", label: "Illustrations" },
  { id: "stickers", label: "Stickers" },
  { id: "symbols", label: "Symbols" },
  { id: "objects", label: "Objects" },
  { id: "animals", label: "Animals" },
  { id: "nature", label: "Nature" },
  { id: "typography", label: "Typography" },
  { id: "abstract", label: "Abstract" },
  { id: "vintage", label: "Vintage" },
  { id: "gothic", label: "Gothic" },
  { id: "minimalist", label: "Minimalist" },
];

/** Extra keywords per subject so plural and related searches match. */
const SUBJECT_KEYWORDS: Record<ObjectSubject, string> = {
  animals:
    "animals animal wildlife pet pets wild wolf dog cat tiger snake eagle shark paw bird fish creature",
  flowers:
    "flowers flower plants plant floral botanical rose lotus sunflower monstera cactus leaf leaves garden bloom blossom nature",
  skulls: "skulls skull bones bone skeleton skeletons crossbones death reaper gothic",
  butterflies: "butterflies butterfly moth moths insect insects wings wing",
  dragons: "dragons dragon wyvern fantasy myth mythical beast monster fire",
  hearts: "hearts heart love romance valentine romantic broken pulse",
  space:
    "space stars star planets planet cosmos galaxy universe moon sun saturn astronomy astrology constellation zodiac sky",
  vehicles:
    "cars car motorcycles motorcycle motorbike bike bikes vehicles vehicle auto racing race drive speed hot rod chopper",
  sports:
    "sports sport ball balls basketball football soccer skateboard skate boxing glove gym fitness game team",
  music:
    "music musical instruments instrument guitar guitars boombox radio headphones vinyl record dj band rock audio sound speaker",
  gaming:
    "gaming game video gamer games controller gamepad console arcade dice d20 rpg pixel 8bit esports",
  anime:
    "anime manga japanese japan otaku kawaii katana sword oni mask demon samurai ninja comic illustration",
  gothic:
    "gothic goth dark occult halloween emo punk skull bat coffin ankh dagger vampire cross",
  graffiti:
    "graffiti street art spray spraycan tag tags urban hip hop rap bubble lettering streetwear",
  abstract: "abstract shapes shape geometric modern pattern fluid organic swirl lines dots minimal",
  vintage:
    "vintage retro old school classic antique tattoo traditional compass watch anchor banner nautical sailor",
  streetwear:
    "streetwear street fashion urban hype drip cool trendy slogan quote text bold logo brand",
  culture:
    "religious religion culture cultural spiritual symbol symbols faith peace zen meditation yoga hindu japanese egypt sacred",
};

interface LegacyMeta {
  subject: ObjectSubject;
  type: ObjectType;
  tags: string[];
  detail: ObjectDetail;
  popularity: number;
}

/** Metadata for the original built-in graphics, so they can be searched too. */
const LEGACY_META: Record<string, LegacyMeta> = {
  star: { subject: "space", type: "stickers", tags: ["star", "space", "night", "sky", "wish", "favourite"], detail: "minimal", popularity: 88 },
  sparkle: { subject: "space", type: "stickers", tags: ["sparkle", "shine", "magic", "star", "twinkle", "glow"], detail: "minimal", popularity: 82 },
  bolt: { subject: "streetwear", type: "stickers", tags: ["lightning", "bolt", "thunder", "electric", "power", "energy", "flash"], detail: "minimal", popularity: 90 },
  heart: { subject: "hearts", type: "stickers", tags: ["heart", "love", "romance", "valentine"], detail: "minimal", popularity: 96 },
  smiley: { subject: "streetwear", type: "stickers", tags: ["smile", "smiley", "happy", "face", "acid", "rave", "emoji"], detail: "minimal", popularity: 84 },
  crown: { subject: "graffiti", type: "symbols", tags: ["crown", "king", "queen", "royal", "graffiti", "tag", "street"], detail: "minimal", popularity: 86 },
  arrow: { subject: "graffiti", type: "stickers", tags: ["arrow", "direction", "graffiti", "street", "tag", "point"], detail: "minimal", popularity: 72 },
  diamond: { subject: "abstract", type: "symbols", tags: ["diamond", "gem", "jewel", "luxury", "shine", "rich"], detail: "minimal", popularity: 70 },
  skull: { subject: "skulls", type: "illustrations", tags: ["skull", "bones", "skeleton", "death", "goth", "punk"], detail: "detailed", popularity: 94 },
  flame: { subject: "streetwear", type: "stickers", tags: ["flame", "fire", "burn", "hot", "streetwear", "heat"], detail: "minimal", popularity: 91 },
  sunburst: { subject: "vintage", type: "illustrations", tags: ["sun", "sunburst", "rays", "sunshine", "retro", "vintage", "summer"], detail: "detailed", popularity: 78 },
  moon: { subject: "space", type: "minimalist", tags: ["moon", "crescent", "night", "sky", "lunar", "space", "sleep"], detail: "minimal", popularity: 80 },
  rose: { subject: "flowers", type: "illustrations", tags: ["rose", "flower", "floral", "romance", "tattoo", "love", "bloom"], detail: "detailed", popularity: 89 },
  eye: { subject: "gothic", type: "symbols", tags: ["eye", "vision", "mystic", "occult", "all seeing", "goth", "third eye"], detail: "detailed", popularity: 76 },
  butterfly: { subject: "butterflies", type: "stickers", tags: ["butterfly", "insect", "wings", "spring", "nature", "transformation"], detail: "minimal", popularity: 75 },
  wave: { subject: "abstract", type: "minimalist", tags: ["wave", "waves", "ocean", "sea", "water", "surf", "line"], detail: "minimal", popularity: 62 },
  drip: { subject: "streetwear", type: "stickers", tags: ["drip", "dripping", "paint", "liquid", "melting", "slime", "streetwear"], detail: "minimal", popularity: 87 },
  yinyang: { subject: "culture", type: "symbols", tags: ["yin yang", "balance", "zen", "tao", "harmony", "spiritual", "culture"], detail: "detailed", popularity: 74 },
  checker: { subject: "abstract", type: "minimalist", tags: ["checker", "checkerboard", "grid", "pattern", "squares", "retro", "skate"], detail: "minimal", popularity: 60 },
  halftone: { subject: "abstract", type: "vintage", tags: ["halftone", "dots", "dot", "gradient", "print", "pop art", "comic"], detail: "detailed", popularity: 58 },
  links: { subject: "streetwear", type: "stickers", tags: ["chain", "links", "chain links", "jewelry", "hip hop", "gold", "streetwear"], detail: "minimal", popularity: 79 },
  target: { subject: "abstract", type: "symbols", tags: ["target", "bullseye", "aim", "circle", "round", "focus"], detail: "minimal", popularity: 61 },
  cross: { subject: "culture", type: "symbols", tags: ["cross", "religious", "faith", "christian", "symbol", "culture"], detail: "minimal", popularity: 66 },
  web: { subject: "gothic", type: "stickers", tags: ["web", "spider", "spiderweb", "halloween", "goth", "cobweb", "net"], detail: "detailed", popularity: 68 },
  plus: { subject: "abstract", type: "minimalist", tags: ["plus", "add", "cross", "sign", "minimal", "shape"], detail: "minimal", popularity: 50 },
};

const FALLBACK_META: LegacyMeta = {
  subject: "abstract",
  type: "stickers",
  tags: [],
  detail: "minimal",
  popularity: 50,
};

const legacyObjects: LibraryObject[] = GRAPHICS.map((g, i) => {
  const m = LEGACY_META[g.id] ?? FALLBACK_META;
  return {
    id: g.id,
    name: g.name,
    type: m.type,
    subject: m.subject,
    tags: m.tags,
    style: "monochrome" as const,
    detail: m.detail,
    popularity: m.popularity,
    added: i,
    svg: g.svg,
  };
});

/** Every searchable object: built-in graphics + the new object library. */
export const ALL_OBJECTS: LibraryObject[] = [...legacyObjects, ...OBJECTS];

export interface ObjectSearchFilters {
  subject: ObjectSubject | "all";
  type: ObjectType | "all";
  style: ObjectStyle | null;
  detail: ObjectDetail | null;
  sort: "popular" | "recent" | null;
  onlyFavourites: boolean;
}

export const DEFAULT_SEARCH_FILTERS: ObjectSearchFilters = {
  subject: "all",
  type: "all",
  style: null,
  detail: null,
  sort: null,
  onlyFavourites: false,
};

const STOP_WORDS = new Set(["and", "of", "the", "a", "an", "to", "with", "in", "on", "for", "or"]);

/** Keep both the tag phrase and its single words, so "star" finds "shooting star". */
function indexOf(o: LibraryObject): string {
  const subject = SUBJECT_LABELS[o.subject].toLowerCase();
  const type = TYPE_LABELS[o.type].toLowerCase();
  const tags = o.tags.join(" ");
  return `${o.name.toLowerCase()} ${subject} ${type} ${SUBJECT_KEYWORDS[o.subject]} ${tags} ${o.id.replace(/^lib-/, "").replace(/-/g, " ")}`;
}

const INDEX = new Map<string, string>(ALL_OBJECTS.map((o) => [o.id, indexOf(o)]));

export function searchObjects(
  query: string,
  filters: ObjectSearchFilters = DEFAULT_SEARCH_FILTERS,
  favourites?: ReadonlySet<string>
): LibraryObject[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));

  const scored: { o: LibraryObject; score: number }[] = [];

  for (const o of ALL_OBJECTS) {
    if (filters.subject !== "all" && o.subject !== filters.subject) continue;
    if (filters.type !== "all" && o.type !== filters.type) continue;
    if (filters.style && o.style !== filters.style) continue;
    if (filters.detail && o.detail !== filters.detail) continue;
    if (filters.onlyFavourites && !favourites?.has(o.id)) continue;

    if (tokens.length === 0) {
      scored.push({ o, score: 0 });
      continue;
    }

    const hay = INDEX.get(o.id) ?? "";
    const name = o.name.toLowerCase();
    const tags = o.tags.join(" ").toLowerCase();
    const words = new Set(tags.split(/\s+/).concat(hay.split(/\s+/)));
    let score = 0;
    let ok = true;

    for (const t of tokens) {
      if (!hay.includes(t)) {
        ok = false;
        break;
      }
      if (name.startsWith(t)) score += 10;
      else if (name.includes(t)) score += 8;
      else if (words.has(t)) score += 6;
      else if (tags.includes(t)) score += 4;
      else score += 2;
    }
    if (!ok) continue;

    const phrase = tokens.join(" ");
    if (name.includes(phrase)) score += 6;
    else if (tags.includes(phrase)) score += 3;
    scored.push({ o, score });
  }

  scored.sort((a, b) => {
    if (tokens.length > 0 && b.score !== a.score) return b.score - a.score;
    if (filters.sort === "recent") {
      return b.o.added - a.o.added || b.o.popularity - a.o.popularity;
    }
    return b.o.popularity - a.o.popularity || a.o.name.localeCompare(b.o.name);
  });

  return scored.map((s) => s.o);
}

/** How many objects sit in each subject (ignores the search query). */
export function subjectCounts(): Record<string, number> {
  const counts: Record<string, number> = { all: ALL_OBJECTS.length };
  for (const o of ALL_OBJECTS) {
    counts[o.subject] = (counts[o.subject] ?? 0) + 1;
  }
  return counts;
}
