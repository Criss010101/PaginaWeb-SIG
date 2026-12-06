import { Suspense, type CSSProperties } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Flame,
  Home,
  Layers,
  Map,
  Users,
} from "lucide-react";
import { DashboardCharts } from "@/components/charts/DashboardCharts";
import { PriorityMunicipalitiesSection } from "@/components/dashboard/PriorityMunicipalitiesSection";
import { TopMunicipalitiesTable } from "@/components/dashboard/TopMunicipalitiesTable";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatNumberBo } from "@/lib/utils/risk";
import type { NationalStatistics } from "@/types/indicators";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

interface PlatformOverviewProps {
  stats: NationalStatistics;
  municipalities: MunicipalityFeatureRecord[];
  priorityMunicipalities: MunicipalityFeatureRecord[];
}

export function PlatformOverview({
  stats,
  municipalities,
  priorityMunicipalities,
}: PlatformOverviewProps) {
  const { totals } = stats;

  const sortedPriority = [...priorityMunicipalities].sort((a, b) => b.IND_RIESGO - a.IND_RIESGO);

  const kpiCards = [
    {
      id: "focos-npp375",
      titulo: "Focos NPP-375 (capa principal)",
      rawValue: totals.focosNpp375Total,
      decimals: 0,
      suffix: "",
      sub: `${formatNumberBo(totals.focosNpp375EnMunicipios)} asignados dentro de límites municipales`,
      fuente: "Focos_2020_NPP375.shp",
      periodo: totals.periodoFocos,
      Icon: Flame,
      accent: "text-orange-600 dark:text-orange-400",
    },
    {
      id: "focos-todos",
      titulo: "Todos los focos (14 satélites)",
      rawValue: totals.focosTodosTotal,
      decimals: 0,
      suffix: "",
      sub: "Capa completa activable de forma independiente en el mapa",
      fuente: "Focos_2020_Todos.shp",
      periodo: totals.periodoFocos,
      Icon: Layers,
      accent: "text-violet-600 dark:text-violet-400",
    },
    {
      id: "municipios",
      titulo: "Municipios analizados",
      rawValue: totals.municipiosAnalizados,
      decimals: 0,
      suffix: "",
      sub: `${formatNumberBo(totals.municipiosPrioritarios)} municipios en la capa independiente prioritaria`,
      fuente: "Municipios_Riesgo & Prioritarios",
      periodo: "Cobertura nacional",
      Icon: Building2,
      accent: "text-emerald-700 dark:text-emerald-400",
    },
    {
      id: "poblacion",
      titulo: "Población total (Censo 2024)",
      rawValue: totals.poblacion2024,
      decimals: 0,
      suffix: "",
      sub: `Censo 2012: ${formatNumberBo(totals.poblacion2012)} hab.`,
      fuente: "INE — Censo 2024",
      periodo: "2024",
      Icon: Users,
      accent: "text-teal-700 dark:text-teal-400",
    },
    {
      id: "vulnerabilidad",
      titulo: "Vulnerabilidad habitacional",
      rawValue: totals.pctVulnerabilidadPonderado,
      decimals: 2,
      suffix: " %",
      sub: `${formatNumberBo(totals.viviendasVulnerables)} viviendas vulnerables de ${formatNumberBo(totals.viviendasOcupadas)} ocupadas (prom. municipal ${formatNumberBo(totals.pctVulnerabilidadPromedio, 2)}%)`,
      fuente: "INE — Censo 2024 (Vivienda)",
      periodo: "2024",
      Icon: Home,
      accent: "text-amber-700 dark:text-amber-400",
    },
    {
      id: "indice",
      titulo: "Índice de riesgo compuesto",
      rawValue: totals.indRiesgoPromedio,
      decimals: 2,
      suffix: "",
      sub: `Máximo municipal: ${formatNumberBo(totals.indRiesgoMaximo, 2)} pts · Pobreza prom.: ${formatNumberBo(totals.pctPobrezaPromedio, 2)}%`,
      fuente: "Fórmula original 40/35/25",
      periodo: "Escala 0–100",
      Icon: Activity,
      accent: "text-red-700 dark:text-red-400",
    },
  ];

  return (
    <div className="view-stage mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero */}
      <SpotlightCard className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs backdrop-blur-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant="available" label="Datos reales integrados (5 capas)" />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              Plataforma interactiva para el análisis territorial de focos de calor y riesgo municipal en Bolivia
            </h1>
          </div>

          <div className="flex flex-wrap gap-3 lg:shrink-0">
            <Link
              href="/mapa"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-all hover:bg-emerald-800 hover:shadow-sm dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <Map className="h-4 w-4" aria-hidden="true" />
              <span>Abrir mapa interactivo</span>
            </Link>
            <Link
              href="/municipios"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Explorar 343 municipios</span>
            </Link>
          </div>
        </div>
      </SpotlightCard>

      {/* KPIs */}
      <section aria-labelledby="resumen-indicadores-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="resumen-indicadores-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Resumen nacional consolidado
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Cifras exactas calculadas directamente a partir de los shapefiles originales.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kpiCards.map(
            ({ id, titulo, rawValue, decimals, suffix, sub, fuente, periodo, Icon, accent }, idx) => (
              <article
                key={id}
                style={{ "--stagger-index": idx } as CSSProperties}
                className="stagger-card sig-card-dynamic flex flex-col justify-between rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs hover:border-emerald-300/80 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-emerald-700/70"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {titulo}
                    </span>
                    <span className={`rounded-lg bg-slate-100 p-2 dark:bg-slate-800 ${accent}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                    <AnimatedCounter value={rawValue} decimals={decimals} suffix={suffix} />
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{sub}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                    {fuente}
                  </span>
                  <span className="shrink-0">{periodo}</span>
                </div>
              </article>
            )
          )}
        </div>
      </section>

      {/* Gráficos Recharts */}
      <section aria-labelledby="graficos-estadisticos-heading" className="scroll-reveal space-y-4">
        <div>
          <h2
            id="graficos-estadisticos-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Análisis estadístico y evolución temporal
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Distribución por riesgo, comparativa departamental, sensores satelitales y serie mensual
            de focos 2020.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-[340px] w-full animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />
          }
        >
          <DashboardCharts stats={stats} />
        </Suspense>
      </section>

      {/* Municipios Prioritarios (capa independiente de 9 municipios) */}
      <PriorityMunicipalitiesSection priorityMunicipalities={sortedPriority} />

      {/* Top 10 tabla */}
      <TopMunicipalitiesTable municipalities={municipalities} />
    </div>
  );
}
