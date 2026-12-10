import { Suspense } from "react";
import type { Metadata } from "next";
import { MunicipalitiesExplorer } from "@/components/municipalities/MunicipalitiesExplorer";
import { getAllMunicipalities } from "@/lib/data/server-loader";

export const metadata: Metadata = {
  title: "Municipios",
  description:
    "Directorio completo de los 343 municipios de Bolivia con filtros, comparador e indicadores originales.",
};

export default async function MunicipiosPage() {
  const municipalities = await getAllMunicipalities();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-600 dark:text-slate-400">
          Cargando directorio municipal...
        </div>
      }
    >
      <MunicipalitiesExplorer municipalities={municipalities} />
    </Suspense>
  );
}
