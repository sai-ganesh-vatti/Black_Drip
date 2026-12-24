import type { FabricPreset } from "@/types/customizer";

/**
 * Black Drip fabric presets.
 * Each entry drives a MeshPhysicalMaterial on the garment:
 * roughness / metalness / sheen come from here, the weave detail comes from
 * the procedural normal + roughness maps in lib/fabricTextures.ts.
 */
export const FABRIC_PRESETS: Record<string, FabricPreset> = {
  "heavyweight-cotton": {
    id: "heavyweight-cotton",
    label: "Heavyweight Cotton",
    description: "380gsm tight jersey — matte finish, soft hand-feel.",
    roughness: 0.92,
    metalness: 0.0,
    normalScale: 0.34,
    textureRepeat: 4,
    defaultColor: "#1A1A1A",
    sheen: 0.55,
    weave: "jersey",
  },
  "raw-denim": {
    id: "raw-denim",
    label: "Raw Denim",
    description: "14oz selvedge weave — semi-matte with subtle sheen.",
    roughness: 0.72,
    metalness: 0.04,
    normalScale: 0.62,
    textureRepeat: 6,
    defaultColor: "#1E2B4A",
    sheen: 0.28,
    weave: "twill",
  },
} as const;

export const FABRIC_IDS = Object.keys(FABRIC_PRESETS) as Array<
  keyof typeof FABRIC_PRESETS
>;
