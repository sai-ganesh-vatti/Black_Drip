import type { Metadata } from "next";
import { CustomizerPageView } from "@/components/views/CustomizerPageView";

export const metadata: Metadata = {
  title: "Black Drip — Design Preview",
  description:
    "Design your custom streetwear piece. Choose fabric, colour and artwork on a realistic 3D garment preview, then export a print-ready file.",
};

export default function CustomizerPage() {
  return <CustomizerPageView />;
}
