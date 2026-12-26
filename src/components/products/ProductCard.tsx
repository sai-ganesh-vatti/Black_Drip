"use client";

import { useId } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { GarmentType } from "@/types/customizer";
import type { Product } from "@/lib/products";
import { FABRIC_PRESETS } from "@/lib/fabrics";
import { GARMENT_LABELS } from "@/lib/garmentMeta";
import { colorLabel, isLightColor } from "@/lib/palette";
import { loadDesignFromStorage, saveDesignToStorage } from "@/lib/savedDesign";
import { useCustomizerStore } from "@/store/customizerStore";

const GARMENT_PATHS: Record<GarmentType, string> = {
  tshirt:
    "M72 30 L96 20 Q120 44 144 20 L168 30 L224 72 L198 114 L176 100 L176 220 L64 220 L64 100 L42 114 L16 72 Z",
  hoodie:
    "M80 42 Q82 6 120 6 Q158 6 160 42 L186 54 L220 190 L190 198 L172 116 L172 220 L68 220 L68 116 L50 198 L20 190 L54 54 Z",
  bomber:
    "M82 28 L120 38 L158 28 L188 46 L222 194 L192 202 L172 112 L172 216 L68 216 L68 112 L48 202 L18 194 L52 46 Z",
};

function GarmentDetails({
  garment,
  stroke,
  subtle,
}: {
  garment: GarmentType;
  stroke: string;
  subtle: string;
}) {
  if (garment === "tshirt") {
    return (
      <>
        {/* Ribbed crew collar */}
        <path
          d="M95 21 Q120 46 145 21"
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M91 23 Q120 53 149 23"
          fill="none"
          stroke={subtle}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Sleeve seams */}
        <path d="M72 31 L64 100" fill="none" stroke={subtle} strokeWidth="1.2" />
        <path d="M168 31 L176 100" fill="none" stroke={subtle} strokeWidth="1.2" />
        {/* Hem & cuff cover-stitch */}
        <path d="M64 211 L176 211" fill="none" stroke={subtle} strokeWidth="1" strokeDasharray="3 2.5" />
        <path d="M40 107 L20 71" fill="none" stroke={subtle} strokeWidth="1" strokeDasharray="2.5 2.5" />
        <path d="M200 107 L220 71" fill="none" stroke={subtle} strokeWidth="1" strokeDasharray="2.5 2.5" />
      </>
    );
  }

  if (garment === "hoodie") {
    return (
      <>
        {/* Hood opening & inner seam */}
        <path
          d="M84 40 Q120 60 156 40"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M94 36 Q120 12 146 36"
          fill="none"
          stroke={subtle}
          strokeWidth="1.2"
        />
        {/* Drawstrings */}
        <path d="M108 46 L108 82" fill="none" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M132 46 L132 78" fill="none" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        {/* Kangaroo pocket */}
        <path
          d="M86 154 L154 154 L160 186 L80 186 Z"
          fill="none"
          stroke={subtle}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Ribbed hem & cuffs */}
        <path d="M68 205 L172 205" fill="none" stroke={stroke} strokeWidth="1.1" />
        <path d="M23 181 L52 189" fill="none" stroke={subtle} strokeWidth="1.1" />
        <path d="M217 181 L188 189" fill="none" stroke={subtle} strokeWidth="1.1" />
      </>
    );
  }

  return (
    <>
      {/* Bomber collar & center zip */}
      <path
        d="M82 28 Q120 50 158 28"
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M120 38 L120 216" fill="none" stroke={stroke} strokeWidth="1.6" />
      <path d="M116 44 L124 44" fill="none" stroke={stroke} strokeWidth="1.2" />
      {/* Side welt pockets */}
      <path d="M84 152 L98 176" fill="none" stroke={subtle} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M156 152 L142 176" fill="none" stroke={subtle} strokeWidth="1.5" strokeLinecap="round" />
      {/* Ribbed hem & cuffs */}
      <path d="M68 201 L172 201" fill="none" stroke={stroke} strokeWidth="1.1" />
      <path d="M21 185 L50 193" fill="none" stroke={subtle} strokeWidth="1.1" />
      <path d="M219 185 L190 193" fill="none" stroke={subtle} strokeWidth="1.1" />
    </>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `bd-grad-${uid}`;
  const patId = `bd-weave-${uid}`;
  const clipId = `bd-clip-${uid}`;

  const fabric = FABRIC_PRESETS[product.fabric] ?? FABRIC_PRESETS["heavyweight-cotton"];
  const light = isLightColor(product.color);
  const stroke = light ? "rgba(13,13,13,0.22)" : "rgba(255,255,255,0.2)";
  const subtle = light ? "rgba(13,13,13,0.12)" : "rgba(255,255,255,0.1)";
  const isDenim = fabric.weave === "twill";

  // Opens the 3D customizer with this product's garment, fabric and colour.
  const customize = () => {
    if (!product.available) return;
    const store = useCustomizerStore.getState();
    const saved = loadDesignFromStorage();
    const design = {
      ...store.snapshotDesign(),
      activeGarment: product.garment,
      activeFabric: product.fabric,
      color: product.color,
      // Keep the user's existing artwork
      decals: store.decals.length ? store.decals : saved?.decals ?? [],
    };
    const didSave = saveDesignToStorage(design);
    store.setActiveGarment(product.garment);
    store.setActiveFabric(product.fabric);
    store.setColor(product.color);
    if (didSave) {
      store.restoreDesign(design);
    }
    // Pass product id in the URL so the customizer still loads it if storage is full or blocked.
    router.push(`/customizer?product=${encodeURIComponent(product.id)}`);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`group flex h-full flex-col overflow-hidden border border-[var(--color-border)] bg-[var(--color-charcoal)] transition-colors duration-300 ${
        product.available
          ? "hover:border-[var(--color-bronze)]/70"
          : "opacity-80"
      }`}
    >
      {/* Garment preview stage */}
      <div
        onClick={product.available ? customize : undefined}
        className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#3e3e44_0%,#1c1c1f_52%,#111112_100%)] p-6 ${
          product.available ? "cursor-pointer" : "cursor-default"
        }`}
      >
        <svg
          viewBox="0 0 240 230"
          role="img"
          aria-label={product.name}
          className={`w-[86%] drop-shadow-[0_18px_32px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-[var(--ease-out-expo)] ${
            product.available ? "group-hover:-translate-y-1 group-hover:scale-[1.04]" : ""
          }`}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={light ? 0.14 : 0.12} />
              <stop offset="45%" stopColor="#ffffff" stopOpacity={0} />
              <stop offset="100%" stopColor="#000000" stopOpacity={light ? 0.12 : 0.34} />
            </linearGradient>
            <pattern
              id={patId}
              width={isDenim ? 6 : 4}
              height={isDenim ? 6 : 4}
              patternUnits="userSpaceOnUse"
            >
              {isDenim ? (
                <path
                  d="M0 6 L6 0 M-1 1 L1 -1 M5 7 L7 5"
                  stroke={light ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.065)"}
                  strokeWidth="0.9"
                />
              ) : (
                <circle
                  cx="2"
                  cy="2"
                  r="0.55"
                  fill={light ? "rgba(0,0,0,0.045)" : "rgba(255,255,255,0.04)"}
                />
              )}
            </pattern>
            <clipPath id={clipId}>
              <path d={GARMENT_PATHS[product.garment]} />
            </clipPath>
          </defs>

          <path
            d={GARMENT_PATHS[product.garment]}
            fill={product.color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <g clipPath={`url(#${clipId})`}>
            <rect width="240" height="230" fill={`url(#${patId})`} />
            <rect width="240" height="230" fill={`url(#${gradId})`} />
          </g>
          <GarmentDetails garment={product.garment} stroke={stroke} subtle={subtle} />
        </svg>

        {!product.available ? (
          <span className="label-xs absolute top-3.5 left-3.5 border border-[var(--color-bronze)]/35 bg-[var(--color-obsidian)]/85 px-2.5 py-1 text-[var(--color-bronze)] backdrop-blur-sm">
            Coming soon
          </span>
        ) : (
          <span
            className="label-xs absolute top-3.5 left-3.5 border border-white/10 bg-[var(--color-obsidian)]/70 px-2.5 py-1 text-[var(--color-off-white)]/80 backdrop-blur-sm"
          >
            {isDenim ? "14oz Denim" : "380gsm Cotton"}
          </span>
        )}
      </div>

      {/* Product info */}
      <div className="flex flex-1 flex-col justify-between gap-5 p-5">
        <div>
          <p className="label-xs bronze-text mb-2">{GARMENT_LABELS[product.garment]}</p>
          <h2 className="heading-sm text-[var(--color-off-white)]">{product.name}</h2>

          <div className="mt-2.5 flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
              style={{ backgroundColor: product.color }}
              aria-hidden="true"
            />
            <span className="truncate">
              {fabric.label} · {colorLabel(product.color)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
          <span className="text-sm font-medium tabular-nums text-[var(--color-off-white)]">
            ₹{product.price.toLocaleString("en-IN")}
          </span>

          {product.available ? (
            <button
              type="button"
              id={`customize-${product.id}`}
              onClick={customize}
              className="label-xs inline-flex cursor-pointer items-center gap-1 text-[var(--color-bronze)] transition-colors duration-200 hover:text-[var(--color-off-white)]"
            >
              Customize
              <ArrowUpRight
                size={14}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>
          ) : (
            <span className="label-xs cursor-not-allowed text-[var(--color-muted)]/60">
              In production
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
