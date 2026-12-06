import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MunicipalityDetailView } from "@/components/municipalities/MunicipalityDetailView";
import { getMunicipalityByGeocode, getNationalStatistics } from "@/lib/data/server-loader";

export const metadata: Metadata = {
  title: "Ficha municipal",
  description:
    "Detalle municipal de focos de calor, población, vulnerabilidad y fórmula del índice de riesgo.",
};

async function MunicipalityDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [municipality, stats] = await Promise.all([
    getMunicipalityByGeocode(id),
    getNationalStatistics(),
  ]);

  if (!municipality) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-start gap-4 px-4 py-16 sm:px-6">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Municipio no encontrado
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No existe ningún registro en <code className="font-mono">Municipios_Riesgo</code> con el
          código geográfico <code className="font-mono">{id}</code>.
        </p>
        <Link
          href="/municipios"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver al directorio de municipios</span>
        </Link>
      </div>
    );
  }

  const departmentStats =
    stats.byDepartment.find((d) => d.departamento === municipality.DEPTO) ?? null;

  return (
    <MunicipalityDetailView
      municipality={municipality}
      departmentStats={departmentStats}
      methodology={stats.methodology}
      nationalTotals={stats.totals}
    />
  );
}

export default function MunicipioDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-600 dark:text-slate-400">
          Cargando ficha municipal...
        </div>
      }
    >
      <MunicipalityDetailContent params={params} />
    </Suspense>
  );
}
