import type { FabricId, GarmentType } from "@/types/customizer";

export interface Product {
  id: string;
  name: string;
  garment: GarmentType;
  fabric: FabricId;
  color: string;
  /** Placeholder price in INR: confirm with your team */
  price: number;
  /** false = the 3D model for this garment is not built yet */
  available: boolean;
}

export const PRODUCTS: Product[] = [
  { id: "obsidian-tee", name: "Obsidian Core Tee", garment: "tshirt", fabric: "heavyweight-cotton", color: "#0D0D0D", price: 999, available: true },
  { id: "bone-tee", name: "Off White Canvas Tee", garment: "tshirt", fabric: "heavyweight-cotton", color: "#F5F5F7", price: 999, available: true },
  { id: "bronze-tee", name: "Bronze Signature Tee", garment: "tshirt", fabric: "heavyweight-cotton", color: "#C5A059", price: 1099, available: true },
  { id: "crimson-tee", name: "Crimson Drop Tee", garment: "tshirt", fabric: "heavyweight-cotton", color: "#4A1C1C", price: 1099, available: true },
  { id: "indigo-denim-tee", name: "Indigo Raw Denim Tee", garment: "tshirt", fabric: "raw-denim", color: "#1E2B4A", price: 1299, available: true },
  { id: "tobacco-denim-tee", name: "Tobacco Denim Tee", garment: "tshirt", fabric: "raw-denim", color: "#3D2C1E", price: 1299, available: true },
  { id: "graphite-hoodie", name: "Graphite Hoodie", garment: "hoodie", fabric: "heavyweight-cotton", color: "#2E2E2E", price: 1999, available: false },
  { id: "charcoal-bomber", name: "Charcoal Bomber", garment: "bomber", fabric: "raw-denim", color: "#1A1A1A", price: 2499, available: false },
];

export function getProductById(id: string | null): Product | undefined {
  if (!id) return undefined;
  return PRODUCTS.find((p) => p.id === id);
}
