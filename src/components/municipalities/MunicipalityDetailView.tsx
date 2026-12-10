"use client";

import { TOOLTIP_STYLES } from "@/components/charts/tooltip-styles";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  Calculator,
  Flame,
  Home,
  MapPin,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo, RISK_LEVEL_STYLES } from "@/lib/utils/risk";
import { runScopedTransition } from "@/lib/utils/view-transition";
import type { DepartmentStats, NationalStatistics } from "@/types/indicators";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

interface MunicipalityDetailViewProps {
  municipality: MunicipalityFeatureRecord;
  departmentStats: DepartmentStats | null;
  nationalTotals: NationalStatistics["totals"];
}

type DetailChartMode = "comparativa" | "demografia";

export function MunicipalityDetailView({
  municipality: m,
  departmentStats,
  nationalTotals,
}: MunicipalityDetailViewProps) {
  const [chartMode, setChartMode] = useState<DetailChartMode>("comparativa");
  const chartSectionRef = useRef<HTMLElement | null>(null);

  const comparisonData = [
    {
      indicador: "Índice riesgo",
      Municipio: Number(m.IND_RIESGO.toFixed(2)),
      Departamento: departmentStats ? departmentStats.indRiesgoPromedio : 0,
      Nacional: nationalTotals.indRiesgoPromedio,
    },
    {
      indicador: "Vuln. habitacional (%)",
      Municipio: Number(m.PCT_VULN.toFixed(2)),
      Departamento: departmentStats ? departmentStats.pctVulnPromedio : 0,
      Nacional: nationalTotals.pctVulnerabilidadPromedio,
    },
    {
      indicador: "Pobreza NBI (%)",
      Municipio: Number(m.PCT_POBRE.toFixed(2)),
      Departamento: departmentStats ? departmentStats.pctPobrePromedio : 0,
      Nacional: nationalTotals.pctPobrezaPromedio,
    },
  ];

  const demographyData = [
    { categoria: "Población 2012", Valor: Math.round(m.POB_2012) },
    { categoria: "Población 2024", Valor: Math.round(m.POB_2024) },
    { categoria: "Viviendas totales", Valor: Math.round(m.VIV_TOTAL) },
    { categoria: "Viviendas ocupadas", Valor: Math.round(m.VIV_OCUP) },
    { categoria: "Viviendas vulnerables", Valor: Math.round(m.VIV_BAJA) },
  ];

  const popGrowthPct = m.POB_2012 > 0 ? ((m.POB_2024 - m.POB_2012) / m.POB_2012) * 100 : 0;
  const riskDeltaNational = m.IND_RIESGO - nationalTotals.indRiesgoPromedio;
  const riskProgress = Math.min(1, Math.max(0.03, m.IND_RIESGO / 100));
  const vulnProgress = Math.min(1, Math.max(0.03, m.PCT_VULN / 100));
  const riskBarColor = RISK_LEVEL_STYLES[m.NIV_RIESGO].barHex;

  return (
    <div className="view-stage mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Encabezado */}
      <SpotlightCard className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs sm:flex-row sm:items-start sm:justify-between dark:border-slate-800 dark:bg-slate-900/70">
        <div className="relative space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <RiskBadge level={m.NIV_RIESGO} />
            {m.ES_PRIORITARIO && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Incluido en Municipios_Prioritarios</span>
              </span>
            )}
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              GEOCODE: {m.GEOCODE}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {m.MUNICIPIO}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Departamento de <strong>{m.DEPTO}</strong> · Provincia <strong>{m.PROVINCIA}</strong> ·
            Superficie: {formatNumberBo(m.AREA_KM2, 2)} km²
          </p>
        </div>

        <div className="relative flex flex-wrap gap-2">
          <Link
            href={`/mapa?municipio=${m.GEOCODE}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ver en el mapa</span>
          </Link>
          <Link
            href="/municipios"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Volver a municipios</span>
          </Link>
        </div>
      </SpotlightCard>

      {/* Tarjetas principales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          style={{ "--stagger-index": 0 } as CSSProperties}
          className="stagger-card sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-300">
            <span>Focos NPP-375 (2020)</span>
            <Flame className="h-4 w-4 text-orange-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <AnimatedCounter value={m.Join_Count} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
            Densidad: {formatNumberBo(m.DENS_FOCOS, 4)} focos/km²
          </p>
        </article>

        <article
          style={{ "--stagger-index": 1 } as CSSProperties}
          className="stagger-card sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-300">
            <span>Población (Censo 2024)</span>
            <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <AnimatedCounter value={Math.round(m.POB_2024)} />
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
            <span>2012: {formatNumberBo(Math.round(m.POB_2012))}</span>
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium",
                popGrowthPct >= 0
                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              )}
            >
              <TrendingUp className="h-2.5 w-2.5" aria-hidden="true" />
              {popGrowthPct >= 0 ? "+" : ""}
              {formatNumberBo(popGrowthPct, 1)}%
            </span>
          </div>
        </article>

        <article
          style={{ "--stagger-index": 2 } as CSSProperties}
          className="stagger-card sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-300">
            <span>Vulnerabilidad habitacional</span>
            <Home className="h-4 w-4 text-amber-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <AnimatedCounter value={m.PCT_VULN} decimals={2} suffix=" %" />
          </p>
          <div
            aria-hidden="true"
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          >
            <span
              className="block h-full origin-left rounded-full bg-amber-500 transition-transform duration-500"
              style={{ transform: `scaleX(${vulnProgress})` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-300">
            {formatNumberBo(Math.round(m.VIV_BAJA))} vulnerables de{" "}
            {formatNumberBo(Math.round(m.VIV_OCUP))} ocupadas (total:{" "}
            {formatNumberBo(Math.round(m.VIV_TOTAL))})
          </p>
        </article>

        <article
          style={{ "--stagger-index": 3 } as CSSProperties}
          className="stagger-card sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-300">
            <span>Índice de riesgo (0–100)</span>
            <Calculator className="h-4 w-4 text-red-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <AnimatedCounter value={m.IND_RIESGO} decimals={2} />
          </p>
          <div
            aria-hidden="true"
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          >
            <span
              className="block h-full origin-left rounded-full transition-transform duration-500"
              style={{ transform: `scaleX(${riskProgress})`, backgroundColor: riskBarColor }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-300">
            Pobreza NBI: {formatNumberBo(m.PCT_POBRE, 2)} % ·{" "}
            <span className="font-mono">
              {riskDeltaNational >= 0 ? "+" : ""}
              {formatNumberBo(riskDeltaNational, 2)}
            </span>{" "}
            vs prom. nac.
          </p>
        </article>
      </div>

      {/* Gráfico comparativo */}
      <div className="grid grid-cols-1 gap-6">
        <section
          ref={chartSectionRef}
          className="sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {chartMode === "comparativa"
                  ? "Contexto frente al promedio departamental y nacional"
                  : "Censo poblacional y parque habitacional"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartMode === "comparativa"
                  ? `Comparación de ${m.MUNICIPIO} frente a ${m.DEPTO} y Bolivia (343 municipios).`
                  : `Distribución censal de población (2012 vs 2024) y viviendas en ${m.MUNICIPIO}.`}
              </p>
            </div>

            <div
              role="group"
              aria-label="Cambiar vista del gráfico"
              className="inline-flex gap-1 self-start rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/70"
            >
              <button
                type="button"
                aria-pressed={chartMode === "comparativa"}
                onClick={() =>
                  runScopedTransition(chartSectionRef.current, () => setChartMode("comparativa"))
                }
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  chartMode === "comparativa"
                    ? "bg-emerald-700 text-white dark:bg-emerald-600"
                    : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                Comparativa territorial
              </button>
              <button
                type="button"
                aria-pressed={chartMode === "demografia"}
                onClick={() =>
                  runScopedTransition(chartSectionRef.current, () => setChartMode("demografia"))
                }
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  chartMode === "demografia"
                    ? "bg-emerald-700 text-white dark:bg-emerald-600"
                    : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                Población y vivienda
              </button>
            </div>
          </div>

          <div className="h-[245px] w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 460, height: 245 }}
            >
              {chartMode === "comparativa" ? (
                <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                  <XAxis dataKey="indicador" tick={{ fontSize: 11, fill: "var(--foreground)" }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11, fill: "var(--foreground)" }} stroke="#64748b" />
                  <Tooltip
                    {...TOOLTIP_STYLES}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "12px" }}
                    formatter={(value) => (
                      <span className="text-slate-700 dark:text-slate-300">{value}</span>
                    )}
                  />
                  <Bar dataKey="Municipio" fill="#ea580c" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Departamento" fill="#0f766e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Nacional" fill="#64748b" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={demographyData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                  <XAxis dataKey="categoria" tick={{ fontSize: 11, fill: "var(--foreground)" }} stroke="#64748b" />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--foreground)" }}
                    stroke="#64748b"
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                    }
                  />
                  <Tooltip
                    {...TOOLTIP_STYLES}
                  />
                  <Bar dataKey="Valor" name={m.MUNICIPIO} fill="#0f766e" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
