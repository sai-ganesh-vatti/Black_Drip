import type { Metadata } from "next";
import { ProductsPageView } from "@/components/views/ProductsPageView";

export const metadata: Metadata = {
  title: { absolute: "Black Drip — Products" },
  description: "Browse Black Drip streetwear and customize it in 3D.",
};

export default function ProductsPage() {
  return <ProductsPageView />;
}
