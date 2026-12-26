import type { DecalPlacement, TextProps } from "@/types/customizer";

/**
 * Built-in streetwear design templates.
 *
 * A template is only data: garment colour plus a list of text / graphic items.
 * When applied, every item becomes a normal editable layer (text stays live
 * text, graphics keep their vector id), so any element can be changed later.
 */

export type TemplateItem =
  | {
      kind: "text";
      text: Partial<TextProps> & { text: string };
      placement: DecalPlacement;
      u: number;
      v: number;
      /** Physical width in cm / 14 */
      scale: number;
      rotation?: number;
    }
  | {
      kind: "graphic";
      graphicId: string;
      color: string;
      placement: DecalPlacement;
      u: number;
      v: number;
      scale: number;
      rotation?: number;
      name?: string;
    };

export interface TemplateDef {
  id: string;
  name: string;
  description: string;
  garmentColor: string;
  /** Swatch preview dots. */
  palette: string[];
  items: TemplateItem[];
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: "minimal",
    name: "Minimalist",
    description: "Small chest wordmark and a quiet back mark.",
    garmentColor: "#F5F5F7",
    palette: ["#F5F5F7", "#0D0D0D"],
    items: [
      {
        kind: "text",
        text: { text: "BLACK DRIP", fontId: "jakarta", color: "#0D0D0D", letterSpacing: 10, bold: true },
        placement: "front",
        u: 0.3,
        v: 0.7,
        scale: 0.5,
      },
      {
        kind: "text",
        text: { text: "EST. 2022", fontId: "jakarta", color: "#0D0D0D", letterSpacing: 16 },
        placement: "back",
        u: 0.5,
        v: 0.78,
        scale: 0.55,
      },
    ],
  },
  {
    id: "oversized",
    name: "Oversized Graphic",
    description: "Bold flame print front, statement type back.",
    garmentColor: "#1A1A1A",
    palette: ["#1A1A1A", "#C5A059", "#F5F1E8"],
    items: [
      {
        kind: "graphic",
        graphicId: "flame",
        color: "#C5A059",
        placement: "front",
        u: 0.5,
        v: 0.6,
        scale: 1.5,
        name: "Flame",
      },
      {
        kind: "text",
        text: { text: "BLACK DRIP", fontId: "anton", color: "#F5F1E8", outline: true, outlineColor: "#0D0D0D", outlineWidth: 5 },
        placement: "front",
        u: 0.5,
        v: 0.83,
        scale: 1.55,
      },
      {
        kind: "text",
        text: { text: "DRIP OR DROWN", fontId: "archivo", color: "#F5F1E8" },
        placement: "back",
        u: 0.5,
        v: 0.62,
        scale: 1.6,
      },
      {
        kind: "graphic",
        graphicId: "sparkle",
        color: "#C5A059",
        placement: "back",
        u: 0.5,
        v: 0.82,
        scale: 0.5,
      },
    ],
  },
  {
    id: "vintage",
    name: "Vintage Streetwear",
    description: "Typewriter type with a sunburst badge.",
    garmentColor: "#3D2C1E",
    palette: ["#3D2C1E", "#E2BD76", "#F5F1E8"],
    items: [
      {
        kind: "graphic",
        graphicId: "sunburst",
        color: "#E2BD76",
        placement: "front",
        u: 0.5,
        v: 0.62,
        scale: 0.85,
        name: "Sunburst badge",
      },
      {
        kind: "text",
        text: { text: "BLACK DRIP", fontId: "elite", color: "#F5F1E8", curve: 38, letterSpacing: 4 },
        placement: "front",
        u: 0.5,
        v: 0.83,
        scale: 1.25,
      },
      {
        kind: "text",
        text: { text: "ORIGINAL GOODS", fontId: "elite", color: "#F5F1E8", letterSpacing: 6 },
        placement: "back",
        u: 0.5,
        v: 0.66,
        scale: 1.15,
      },
      {
        kind: "text",
        text: { text: "EST. 2022", fontId: "elite", color: "#E2BD76", letterSpacing: 12 },
        placement: "back",
        u: 0.5,
        v: 0.78,
        scale: 0.75,
      },
    ],
  },
  {
    id: "japanese",
    name: "Japanese Streetwear",
    description: "Rising sun disc with a compact vertical lockup.",
    garmentColor: "#F5F5F7",
    palette: ["#F5F5F7", "#B3202A", "#0D0D0D"],
    items: [
      {
        kind: "graphic",
        graphicId: "sunburst",
        color: "#B3202A",
        placement: "front",
        u: 0.5,
        v: 0.62,
        scale: 1.05,
        name: "Rising sun",
      },
      {
        kind: "text",
        text: { text: "TOKYO JAPAN", fontId: "bebas", color: "#0D0D0D", letterSpacing: 8 },
        placement: "front",
        u: 0.5,
        v: 0.85,
        scale: 1.3,
      },
      {
        kind: "text",
        text: { text: "TOKYO\nJAPAN", fontId: "anton", color: "#0D0D0D", align: "center" },
        placement: "back",
        u: 0.5,
        v: 0.6,
        scale: 1.3,
      },
    ],
  },
  {
    id: "y2k",
    name: "Y2K",
    description: "Glitch type with chrome sparkles.",
    garmentColor: "#E8E8EC",
    palette: ["#E8E8EC", "#8B5CF6", "#3E6AE1"],
    items: [
      {
        kind: "text",
        text: { text: "Y2K", fontId: "monoton", color: "#8B5CF6" },
        placement: "front",
        u: 0.5,
        v: 0.64,
        scale: 1.8,
      },
      {
        kind: "text",
        text: { text: "BLACK DRIP", fontId: "glitch", color: "#3E6AE1" },
        placement: "front",
        u: 0.5,
        v: 0.36,
        scale: 1.15,
      },
      {
        kind: "graphic",
        graphicId: "sparkle",
        color: "#8B5CF6",
        placement: "front",
        u: 0.24,
        v: 0.82,
        scale: 0.38,
      },
      {
        kind: "graphic",
        graphicId: "sparkle",
        color: "#3E6AE1",
        placement: "front",
        u: 0.78,
        v: 0.8,
        scale: 0.28,
      },
      {
        kind: "graphic",
        graphicId: "sparkle",
        color: "#3E6AE1",
        placement: "back",
        u: 0.5,
        v: 0.72,
        scale: 0.9,
        name: "Chrome sparkle",
      },
      {
        kind: "text",
        text: { text: "AFTER HOURS", fontId: "glitch", color: "#8B5CF6" },
        placement: "back",
        u: 0.5,
        v: 0.48,
        scale: 1.25,
      },
    ],
  },
  {
    id: "grunge",
    name: "Grunge",
    description: "Marker scrawl, cross and raw edge.",
    garmentColor: "#2E2E2E",
    palette: ["#2E2E2E", "#B3202A", "#F5F1E8"],
    items: [
      {
        kind: "graphic",
        graphicId: "cross",
        color: "#B3202A",
        placement: "front",
        u: 0.5,
        v: 0.64,
        scale: 0.8,
        rotation: 8,
      },
      {
        kind: "text",
        text: { text: "NO FUTURE", fontId: "sedgwick", color: "#F5F1E8" },
        placement: "front",
        u: 0.5,
        v: 0.36,
        scale: 1.45,
        rotation: -6,
      },
      {
        kind: "graphic",
        graphicId: "drip",
        color: "#B3202A",
        placement: "front",
        u: 0.22,
        v: 0.82,
        scale: 0.6,
        rotation: -12,
      },
      {
        kind: "text",
        text: { text: "BLACK DRIP", fontId: "marker", color: "#F5F1E8" },
        placement: "back",
        u: 0.5,
        v: 0.62,
        scale: 1.5,
        rotation: 4,
      },
      {
        kind: "text",
        text: { text: "CHAOS", fontId: "marker", color: "#B3202A" },
        placement: "back",
        u: 0.52,
        v: 0.36,
        scale: 1,
        rotation: 10,
      },
    ],
  },
  {
    id: "typography",
    name: "Typography",
    description: "Stacked editorial type front and back.",
    garmentColor: "#0D0D0D",
    palette: ["#0D0D0D", "#F5F1E8", "#C5A059"],
    items: [
      {
        kind: "text",
        text: { text: "BLACK", fontId: "anton", color: "#F5F1E8" },
        placement: "front",
        u: 0.5,
        v: 0.66,
        scale: 1.65,
      },
      {
        kind: "text",
        text: { text: "DRIP", fontId: "anton", color: "#C5A059" },
        placement: "front",
        u: 0.5,
        v: 0.47,
        scale: 1.9,
      },
      {
        kind: "text",
        text: { text: "STREETWEAR STUDIO", fontId: "jakarta", color: "#F5F1E8", letterSpacing: 12 },
        placement: "front",
        u: 0.5,
        v: 0.29,
        scale: 0.95,
      },
      {
        kind: "text",
        text: { text: "CUSTOM\nSTREET\nGOODS", fontId: "bebas", color: "#F5F1E8", align: "center" },
        placement: "back",
        u: 0.5,
        v: 0.58,
        scale: 1.5,
      },
    ],
  },
  {
    id: "abstract",
    name: "Abstract Graphics",
    description: "Layered shapes in bronze and bone.",
    garmentColor: "#1A1A1A",
    palette: ["#1A1A1A", "#C5A059", "#F5F1E8"],
    items: [
      {
        kind: "graphic",
        graphicId: "sunburst",
        color: "#C5A059",
        placement: "front",
        u: 0.4,
        v: 0.64,
        scale: 1.15,
      },
      {
        kind: "graphic",
        graphicId: "wave",
        color: "#F5F1E8",
        placement: "front",
        u: 0.58,
        v: 0.4,
        scale: 1.4,
        name: "Waves",
      },
      {
        kind: "graphic",
        graphicId: "sparkle",
        color: "#C5A059",
        placement: "front",
        u: 0.74,
        v: 0.8,
        scale: 0.45,
      },
      {
        kind: "graphic",
        graphicId: "halftone",
        color: "#F5F1E8",
        placement: "front",
        u: 0.24,
        v: 0.3,
        scale: 0.7,
      },
      {
        kind: "graphic",
        graphicId: "wave",
        color: "#C5A059",
        placement: "back",
        u: 0.5,
        v: 0.6,
        scale: 1.7,
        rotation: -12,
        name: "Waves",
      },
      {
        kind: "graphic",
        graphicId: "diamond",
        color: "#F5F1E8",
        placement: "back",
        u: 0.5,
        v: 0.83,
        scale: 0.55,
      },
    ],
  },
  {
    id: "luxury",
    name: "Luxury Minimal",
    description: "Serif monogram with a bronze atelier mark.",
    garmentColor: "#0D0D0D",
    palette: ["#0D0D0D", "#C5A059", "#F5F1E8"],
    items: [
      {
        kind: "text",
        text: { text: "BD", fontId: "playfair", color: "#C5A059", letterSpacing: 6 },
        placement: "front",
        u: 0.29,
        v: 0.7,
        scale: 0.6,
      },
      {
        kind: "text",
        text: { text: "Black Drip", fontId: "cormorant", color: "#F5F1E8", italic: true },
        placement: "back",
        u: 0.5,
        v: 0.7,
        scale: 1.3,
      },
      {
        kind: "text",
        text: { text: "ATELIER", fontId: "jakarta", color: "#C5A059", letterSpacing: 20 },
        placement: "back",
        u: 0.5,
        v: 0.6,
        scale: 0.65,
      },
      {
        kind: "graphic",
        graphicId: "diamond",
        color: "#C5A059",
        placement: "back",
        u: 0.5,
        v: 0.83,
        scale: 0.28,
      },
    ],
  },
  {
    id: "graffiti",
    name: "Graffiti",
    description: "Wildstyle tags and spray shapes.",
    garmentColor: "#F5F5F7",
    palette: ["#F5F5F7", "#B3202A", "#0D0D0D", "#C5A059"],
    items: [
      {
        kind: "text",
        text: { text: "DRIP", fontId: "sedgwick", color: "#B3202A" },
        placement: "front",
        u: 0.5,
        v: 0.62,
        scale: 1.8,
        rotation: -8,
      },
      {
        kind: "text",
        text: { text: "BLACK", fontId: "marker", color: "#0D0D0D" },
        placement: "front",
        u: 0.44,
        v: 0.82,
        scale: 1.1,
        rotation: 6,
      },
      {
        kind: "graphic",
        graphicId: "bolt",
        color: "#C5A059",
        placement: "front",
        u: 0.78,
        v: 0.38,
        scale: 0.55,
        rotation: 14,
      },
      {
        kind: "text",
        text: { text: "BLACK DRIP", fontId: "sedgwick", color: "#0D0D0D" },
        placement: "back",
        u: 0.5,
        v: 0.62,
        scale: 1.45,
        rotation: 5,
      },
      {
        kind: "graphic",
        graphicId: "sparkle",
        color: "#B3202A",
        placement: "back",
        u: 0.22,
        v: 0.3,
        scale: 0.45,
      },
      {
        kind: "text",
        text: { text: "2026", fontId: "marker", color: "#C5A059" },
        placement: "back",
        u: 0.76,
        v: 0.8,
        scale: 0.7,
      },
    ],
  },
];

export function templateById(id: string): TemplateDef | null {
  return TEMPLATES.find((t) => t.id === id) ?? null;
}
