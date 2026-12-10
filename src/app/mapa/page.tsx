import { Suspense } from "react";
import type { Metadata } from "next";
import { InteractiveSigMap } from "@/components/map/InteractiveSigMap";
import { getAllMunicipalities, getNationalStatistics } from "@/lib/data/server-loader";

export const metadata: Metadata = {
  title: "Mapa interactivo",
  description:
    "Visor cartográfico municipal de Bolivia con MapLibre GL JS, focos NPP-375, todos los satélites y raster Heatmap_Bolivia1.",
};

export default async function MapaPage() {
  const [municipalities, stats] = await Promise.all([
    getAllMunicipalities(),
    getNationalStatistics(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-600 dark:text-slate-400">
          Inicializando visor cartográfico...
        </div>
      }
    >
      <InteractiveSigMap municipalities={municipalities} rasterMetadata={stats.rasterMetadata} />
    </Suspense>
  );
}
