"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PRODUCTS } from "@/lib/products";
import { ProductCard } from "@/components/products/ProductCard";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "tshirt", label: "Tees" },
  { id: "hoodie", label: "Hoodies" },
  { id: "bomber", label: "Bombers" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

export function ProductsPageView() {
  const [active, setActive] = useState<FilterId>("all");

  const visible = PRODUCTS.filter((p) => active === "all" || p.garment === active);
  const readyCount = visible.filter((p) => p.available).length;

  return (
    <main className="pt-[72px]">
      {/* Page header */}
      <section className="border-b border-[var(--color-border)] px-[var(--gutter)] py-10 md:py-12">
        <div className="content-container flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="bronze-line mb-3" />
            <p className="label-xs bronze-text mb-3">Black Drip</p>
            <h1 className="display-lg">The Collection</h1>
            <p className="mt-3 max-w-md text-[var(--color-muted)]">
              Pick a base piece, then make it yours in the 3D studio.
            </p>
          </div>

          <Link
            href="/customizer"
            id="open-3d-studio"
            className="group label-xs inline-flex w-fit items-center gap-2 border border-[var(--color-border)] px-5 py-3 text-[var(--color-off-white)] transition-colors duration-300 hover:border-[var(--color-bronze)] hover:text-[var(--color-bronze)]"
          >
            Open 3D Studio
            <ArrowUpRight
              size={14}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>
      </section>

      {/* Sticky filter bar aligned with content container */}
      <div className="sticky top-[72px] z-30 border-b border-[var(--color-border)] bg-[var(--color-obsidian)]/95 backdrop-blur-md">
        <div className="content-container flex h-14 items-center justify-between gap-6 px-[var(--gutter)]">
          <div
            role="group"
            aria-label="Filter products by garment type"
            className="flex h-full items-center gap-7 overflow-x-auto"
          >
            {FILTERS.map((f) => {
              const count =
                f.id === "all"
                  ? PRODUCTS.length
                  : PRODUCTS.filter((p) => p.garment === f.id).length;
              const isActive = active === f.id;
              return (
                <button
                  key={f.id}
                  id={`filter-${f.id}`}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActive(f.id)}
                  className={`relative flex h-full shrink-0 cursor-pointer items-center gap-1.5 label-xs transition-colors duration-200 ${
                    isActive
                      ? "text-[var(--color-bronze)]"
                      : "text-[var(--color-muted)] hover:text-[var(--color-off-white)]"
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      isActive ? "text-[var(--color-bronze)]/75" : "text-[var(--color-muted)]/55"
                    }`}
                  >
                    {count}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="products-filter-underline"
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--color-bronze)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <p className="hidden shrink-0 label-xs tabular-nums text-[var(--color-muted)] sm:block">
            {visible.length} {visible.length === 1 ? "piece" : "pieces"}
            {readyCount !== visible.length ? ` · ${readyCount} ready` : ""}
          </p>
        </div>
      </div>

      {/* Product grid */}
      <section className="px-[var(--gutter)] pt-10 pb-[var(--section-padding-y)]">
        <div className="content-container">
          <motion.div
            layout
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
          >
            <AnimatePresence mode="popLayout">
              {visible.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </AnimatePresence>
          </motion.div>

          {visible.length === 0 && (
            <p className="label-xs py-24 text-center text-[var(--color-muted)]">
              No pieces found in this category.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
