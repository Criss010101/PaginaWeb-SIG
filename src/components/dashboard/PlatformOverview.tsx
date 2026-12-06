import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Building2,
  Flame,
  Home,
  Layers,
  Map,
  MapPin,
  Star,
  Users,
} from "lucide-react";
import { DashboardCharts } from "@/components/charts/DashboardCharts";
import { TopMunicipalitiesTable } from "@/components/dashboard/TopMunicipalitiesTable";
import { RiskBadge } from "@/components/ui/RiskBadge";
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
      valor: formatNumberBo(totals.focosNpp375Total),
      sub: `${formatNumberBo(totals.focosNpp375EnMunicipios)} asignados dentro de límites municipales`,
      fuente: "Focos_2020_NPP375.shp",
      periodo: totals.periodoFocos,
      Icon: Flame,
      accent: "text-orange-600 dark:text-orange-400",
    },
    {
      id: "focos-todos",
      titulo: "Todos los focos (14 satélites)",
      valor: formatNumberBo(totals.focosTodosTotal),
      sub: "Capa completa activable de forma independiente en el mapa",
      fuente: "Focos_2020_Todos.shp",
      periodo: totals.periodoFocos,
      Icon: Layers,
      accent: "text-violet-600 dark:text-violet-400",
    },
    {
      id: "municipios",
      titulo: "Municipios analizados",
      valor: formatNumberBo(totals.municipiosAnalizados),
      sub: `${formatNumberBo(totals.municipiosPrioritarios)} municipios en la capa independiente prioritaria`,
      fuente: "Municipios_Riesgo & Prioritarios",
      periodo: "Cobertura nacional",
      Icon: Building2,
      accent: "text-emerald-700 dark:text-emerald-400",
    },
    {
      id: "poblacion",
      titulo: "Población total (Censo 2024)",
      valor: formatNumberBo(totals.poblacion2024),
      sub: `Censo 2012: ${formatNumberBo(totals.poblacion2012)} hab.`,
      fuente: "INE — Censo 2024",
      periodo: "2024",
      Icon: Users,
      accent: "text-teal-700 dark:text-teal-400",
    },
    {
      id: "vulnerabilidad",
      titulo: "Vulnerabilidad habitacional",
      valor: `${formatNumberBo(totals.pctVulnerabilidadPonderado, 2)} %`,
      sub: `${formatNumberBo(totals.viviendasVulnerables)} viviendas vulnerables de ${formatNumberBo(totals.viviendasOcupadas)} ocupadas (prom. municipal ${formatNumberBo(totals.pctVulnerabilidadPromedio, 2)}%)`,
      fuente: "INE — Censo 2024 (Vivienda)",
      periodo: "2024",
      Icon: Home,
      accent: "text-amber-700 dark:text-amber-400",
    },
    {
      id: "indice",
      titulo: "Índice de riesgo compuesto",
      valor: formatNumberBo(totals.indRiesgoPromedio, 2),
      sub: `Máximo municipal: ${formatNumberBo(totals.indRiesgoMaximo, 2)} pts · Pobreza prom.: ${formatNumberBo(totals.pctPobrezaPromedio, 2)}%`,
      fuente: "Fórmula original 40/35/25",
      periodo: "Escala 0–100",
      Icon: Activity,
      accent: "text-red-700 dark:text-red-400",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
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
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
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
      </section>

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
          {kpiCards.map(({ id, titulo, valor, sub, fuente, periodo, Icon, accent }) => (
            <article
              key={id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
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
                  {valor}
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
          ))}
        </div>
      </section>

      {/* Gráficos Recharts */}
      <section aria-labelledby="graficos-estadisticos-heading" className="space-y-4">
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
      <section
        aria-labelledby="municipios-prioritarios-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
      >
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Star
              className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <div>
              <h2
                id="municipios-prioritarios-heading"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Municipios prioritarios ({sortedPriority.length} municipios)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Capa independiente <code className="font-mono">Municipios_Prioritarios.shp</code>{" "}
                conservada íntegra con sus atributos originales.
              </p>
            </div>
          </div>

          <Link
            href="/municipios?prioritarios=1"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-950"
          >
            <span>Comparar prioritarios</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {sortedPriority.map((m) => (
            <article
              key={m.GEOCODE}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {m.MUNICIPIO}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.DEPTO} · Prov. {m.PROVINCIA} · Cód. {m.GEOCODE}
                    </p>
                  </div>
                  <RiskBadge level={m.NIV_RIESGO} />
                </div>

                <dl className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Focos NPP-375</dt>
                    <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {formatNumberBo(m.Join_Count)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Índice de riesgo</dt>
                    <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {formatNumberBo(m.IND_RIESGO, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Población 2024</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200">
                      {formatNumberBo(Math.round(m.POB_2024))}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Vuln. habitacional</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200">
                      {formatNumberBo(m.PCT_VULN, 2)}%
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                <Link
                  href={`/mapa?municipio=${m.GEOCODE}`}
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ver en mapa</span>
                </Link>
                <Link
                  href={`/municipios/${m.GEOCODE}`}
                  className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline dark:text-slate-300"
                >
                  <span>Ficha completa</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Top 10 tabla */}
      <TopMunicipalitiesTable municipalities={municipalities} />
    </div>
  );
}
