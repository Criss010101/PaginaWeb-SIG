"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, Flame, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo, RISK_LEVEL_STYLES } from "@/lib/utils/risk";
import { runScopedTransition } from "@/lib/utils/view-transition";
import type { NationalStatistics } from "@/types/indicators";
import type { RiskLevel } from "@/types/municipality";

interface DashboardChartsProps {
  stats: NationalStatistics;
}

type DeptMetricMode = "focos" | "poblacion" | "vulnerabilidad" | "indice";
type TemporalSeriesMode = "ambos" | "npp375" | "todos";

const MONTH_LABELS: Record<string, string> = {
  "2020-01": "Ene",
  "2020-02": "Feb",
  "2020-03": "Mar",
  "2020-04": "Abr",
  "2020-05": "May",
  "2020-06": "Jun",
  "2020-07": "Jul",
  "2020-08": "Ago",
  "2020-09": "Sep",
  "2020-10": "Oct*",
};

function formatTooltipNum(value: unknown, suffix = ""): string {
  const num = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(num)) return String(value ?? "");
  const formatted = Number.isInteger(num) ? formatNumberBo(num) : formatNumberBo(num, 2);
  return suffix ? `${formatted} ${suffix}` : formatted;
}

export function DashboardCharts({ stats }: DashboardChartsProps) {
  const [deptMode, setDeptMode] = useState<DeptMetricMode>("focos");
  const [selectedRisk, setSelectedRisk] = useState<RiskLevel | null>(null);
  const [temporalMode, setTemporalMode] = useState<TemporalSeriesMode>("ambos");
  const [selectedSatellite, setSelectedSatellite] = useState<string | null>(null);

  const deptCardRef = useRef<HTMLElement | null>(null);
  const temporalCardRef = useRef<HTMLElement | null>(null);

  const temporalData = useMemo(
    () =>
      stats.temporalByMonth.map((row) => ({
        ...row,
        label: MONTH_LABELS[row.mes] ?? row.mes,
      })),
    [stats.temporalByMonth]
  );

  const peakMonth = useMemo(() => {
    if (temporalData.length === 0) return null;
    return temporalData.reduce((best, cur) => (cur.npp375 > best.npp375 ? cur : best));
  }, [temporalData]);

  const deptLeader = useMemo(() => {
    if (stats.byDepartment.length === 0) return null;
    if (deptMode === "focos") {
      const top = stats.byDepartment.reduce((a, b) =>
        b.focosJoinCount > a.focosJoinCount ? b : a
      );
      return `${top.departamento} lidera con ${formatNumberBo(top.focosJoinCount)} focos`;
    }
    if (deptMode === "poblacion") {
      const top = stats.byDepartment.reduce((a, b) => (b.pob2024 > a.pob2024 ? b : a));
      return `${top.departamento} concentra ${formatNumberBo(top.pob2024)} hab.`;
    }
    if (deptMode === "vulnerabilidad") {
      const top = stats.byDepartment.reduce((a, b) =>
        b.pctVulnPonderado > a.pctVulnPonderado ? b : a
      );
      return `${top.departamento} registra ${formatNumberBo(top.pctVulnPonderado, 2)}% de vuln. ponderada`;
    }
    const top = stats.byDepartment.reduce((a, b) => (b.indRiesgoMax > a.indRiesgoMax ? b : a));
    return `${top.departamento} alcanza máx. de ${formatNumberBo(top.indRiesgoMax, 2)} pts`;
  }, [stats.byDepartment, deptMode]);

  const topSatellites = useMemo(() => stats.satellitesTodos.slice(0, 8), [stats.satellitesTodos]);
  const activeSatInfo = useMemo(() => {
    if (!selectedSatellite) return null;
    const item = topSatellites.find((s) => s.satelite === selectedSatellite);
    if (!item) return null;
    const pct = (item.cantidad / stats.totals.focosTodosTotal) * 100;
    return { ...item, pct };
  }, [selectedSatellite, topSatellites, stats.totals.focosTodosTotal]);

  const selectedRiskItem = useMemo(
    () => stats.riskDistribution.find((r) => r.nivel === selectedRisk) ?? null,
    [stats.riskDistribution, selectedRisk]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Municipios por nivel de riesgo */}
      <article className="sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Municipios por nivel de riesgo
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Haz clic en un nivel para resaltar y explorar sus municipios.
            </p>
          </div>
          {selectedRiskItem && (
            <Link
              href={`/municipios?riesgo=${encodeURIComponent(selectedRiskItem.nivel)}`}
              className="panel-enter inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <span>Ver {selectedRiskItem.cantidad} en directorio</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 480, height: 260 }}
          >
            <BarChart
              data={stats.riskDistribution}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
              <XAxis dataKey="nivel" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
              <Tooltip
                formatter={(value) => [formatTooltipNum(value, "municipios"), "Cantidad"]}
                labelStyle={{ color: "#0f172a", fontWeight: 600 }}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderRadius: "8px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Bar
                isAnimationActive={false}
                dataKey="cantidad"
                name="Municipios"
                radius={[6, 6, 0, 0]}
                className="cursor-pointer"
                onClick={(barData) => {
                  const nivel = (barData as { nivel?: RiskLevel } | undefined)?.nivel;
                  if (nivel) {
                    setSelectedRisk((prev) => (prev === nivel ? null : nivel));
                  }
                }}
              >
                {stats.riskDistribution.map((entry) => (
                  <Cell
                    key={entry.nivel}
                    fill={RISK_LEVEL_STYLES[entry.nivel].barHex}
                    fillOpacity={!selectedRisk || selectedRisk === entry.nivel ? 1 : 0.3}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.riskDistribution.map((item) => {
            const pct = ((item.cantidad / stats.totals.municipiosAnalizados) * 100).toFixed(1);
            const active = selectedRisk === item.nivel;
            return (
              <button
                key={item.nivel}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedRisk((prev) => (prev === item.nivel ? null : item.nivel))}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-left text-xs transition-all",
                  active
                    ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30 dark:border-emerald-500 dark:bg-emerald-950/40"
                    : "border-slate-200 bg-slate-50/70 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:bg-slate-900"
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: RISK_LEVEL_STYLES[item.nivel].hex }}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.nivel}
                  </span>
                </div>
                <p className="mt-1 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatNumberBo(item.cantidad)} ({pct}%)
                </p>
              </button>
            );
          })}
        </div>
      </article>

      {/* 2. Evolución temporal mensual (Enero - Octubre 2020) */}
      <article
        ref={temporalCardRef}
        className="sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Evolución temporal de focos de calor (2020)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Serie mensual hasta el 05/10/2020*.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar serie temporal"
            className="inline-flex shrink-0 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/70"
          >
            {(
              [
                { id: "ambos", label: "Ambas" },
                { id: "npp375", label: "NPP-375" },
                { id: "todos", label: "Todos" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={temporalMode === opt.id}
                onClick={() =>
                  runScopedTransition(temporalCardRef.current, () => setTemporalMode(opt.id))
                }
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                  temporalMode === opt.id
                    ? "bg-emerald-700 text-white dark:bg-emerald-600"
                    : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {peakMonth && (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/80 px-2.5 py-1 text-[11px] text-orange-900 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-200">
            <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              Pico anual en <strong>{peakMonth.label}</strong>:{" "}
              <strong className="font-mono">{formatNumberBo(peakMonth.npp375)}</strong> NPP-375 (
              {formatNumberBo(peakMonth.todos)} totales)
            </span>
          </div>
        )}

        <div className="h-[280px] w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 480, height: 280 }}
          >
            <AreaChart data={temporalData} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis
                tick={{ fontSize: 11 }}
                stroke="#64748b"
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                formatter={(value, name) => [
                  formatTooltipNum(value, "focos"),
                  name === "npp375" ? "Focos NPP-375" : "Todos los satélites",
                ]}
                contentStyle={{
                  borderRadius: "8px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Legend
                formatter={(value) =>
                  value === "todos"
                    ? "Todos los satélites (549.042)"
                    : "NPP-375 principal (174.835)"
                }
                wrapperStyle={{ fontSize: "12px" }}
              />
              {(temporalMode === "ambos" || temporalMode === "todos") && (
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="todos"
                  stroke="#7c3aed"
                  fill="#7c3aed"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              )}
              {(temporalMode === "ambos" || temporalMode === "npp375") && (
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="npp375"
                  stroke="#ea580c"
                  fill="#ea580c"
                  fillOpacity={0.22}
                  strokeWidth={2.2}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>

      {/* 3. Distribución departamental comparativa */}
      <article
        ref={deptCardRef}
        className="sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Comparativa departamental
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cambia la dimensión para comparar focos de calor, población, vulnerabilidad o índice
              de riesgo entre los 9 departamentos.
            </p>
          </div>

          <div
            role="group"
            aria-label="Selector de métrica departamental"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { id: "focos", label: "Focos NPP-375" },
                { id: "poblacion", label: "Población 2012 vs 2024" },
                { id: "vulnerabilidad", label: "Vulnerabilidad y Pobreza (%)" },
                { id: "indice", label: "Índice de riesgo" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={deptMode === tab.id}
                onClick={() => runScopedTransition(deptCardRef.current, () => setDeptMode(tab.id))}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  deptMode === tab.id
                    ? "border-emerald-700 bg-emerald-700 text-white shadow-xs dark:border-emerald-600 dark:bg-emerald-600"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {deptLeader && (
          <div
            key={deptMode}
            className="panel-enter mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{deptLeader}</span>
          </div>
        )}

        <div className="h-[320px] w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 920, height: 320 }}
          >
            <BarChart
              data={stats.byDepartment}
              margin={{ top: 10, right: 16, left: 8, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
              <XAxis dataKey="departamento" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis
                tick={{ fontSize: 11 }}
                stroke="#64748b"
                tickFormatter={(v: number) =>
                  deptMode === "focos" || deptMode === "poblacion"
                    ? v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(1)}M`
                      : v >= 1000
                        ? `${Math.round(v / 1000)}k`
                        : String(v)
                    : String(v)
                }
              />
              <Tooltip
                formatter={(value, name) => [
                  formatTooltipNum(
                    value,
                    deptMode === "vulnerabilidad"
                      ? "%"
                      : deptMode === "poblacion"
                        ? "hab."
                        : deptMode === "focos"
                          ? "focos"
                          : "pts"
                  ),
                  String(name),
                ]}
                contentStyle={{
                  borderRadius: "8px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />

              {deptMode === "focos" && (
                <Bar
                  isAnimationActive={false}
                  dataKey="focosJoinCount"
                  name="Focos NPP-375 (Join_Count)"
                  fill="#ea580c"
                  radius={[6, 6, 0, 0]}
                />
              )}

              {deptMode === "poblacion" && (
                <>
                  <Bar
                    isAnimationActive={false}
                    dataKey="pob2012"
                    name="Población 2012"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="pob2024"
                    name="Población 2024"
                    fill="#0f766e"
                    radius={[4, 4, 0, 0]}
                  />
                </>
              )}

              {deptMode === "vulnerabilidad" && (
                <>
                  <Bar
                    isAnimationActive={false}
                    dataKey="pctVulnPonderado"
                    name="Vulnerabilidad habitacional ponderada (%)"
                    fill="#d97706"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="pctPobrePromedio"
                    name="Pobreza promedio municipal (%)"
                    fill="#0284c7"
                    radius={[4, 4, 0, 0]}
                  />
                </>
              )}

              {deptMode === "indice" && (
                <>
                  <Bar
                    isAnimationActive={false}
                    dataKey="indRiesgoPromedio"
                    name="Índice promedio"
                    fill="#0d9488"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="indRiesgoMax"
                    name="Índice máximo municipal"
                    fill="#b91c1c"
                    radius={[4, 4, 0, 0]}
                  />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>

      {/* 4. Sensores satelitales en Focos_2020_Todos */}
      <article className="sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Principales satélites en Focos_2020_Todos (549.042 registros)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Selecciona un sensor para ver su participación exacta sobre el total de detecciones.
            </p>
          </div>
          {activeSatInfo && (
            <div className="panel-enter rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200">
              <strong className="font-mono">{activeSatInfo.satelite}</strong>:{" "}
              <span className="font-mono font-semibold">
                {formatNumberBo(activeSatInfo.cantidad)}
              </span>{" "}
              registros ({formatNumberBo(activeSatInfo.pct, 1)}%)
            </div>
          )}
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {topSatellites.map((sat) => {
            const active = selectedSatellite === sat.satelite;
            return (
              <button
                key={sat.satelite}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setSelectedSatellite((prev) => (prev === sat.satelite ? null : sat.satelite))
                }
                className={cn(
                  "rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors",
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                {sat.satelite}
              </button>
            );
          })}
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 920, height: 260 }}
          >
            <BarChart
              data={topSatellites}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 24, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
              <XAxis
                type="number"
                tick={{ fontSize: 11 }}
                stroke="#64748b"
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <YAxis
                type="category"
                dataKey="satelite"
                width={90}
                tick={{ fontSize: 11 }}
                stroke="#64748b"
              />
              <Tooltip
                formatter={(value) => [formatTooltipNum(value, "registros"), "Cantidad"]}
                contentStyle={{
                  borderRadius: "8px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Bar
                isAnimationActive={false}
                dataKey="cantidad"
                name="Focos detectados"
                radius={[0, 6, 6, 0]}
                className="cursor-pointer"
                onClick={(barData) => {
                  const sat = (barData as { satelite?: string } | undefined)?.satelite;
                  if (sat) {
                    setSelectedSatellite((prev) => (prev === sat ? null : sat));
                  }
                }}
              >
                {topSatellites.map((entry) => (
                  <Cell
                    key={entry.satelite}
                    fill={entry.satelite === "NPP-375" ? "#ea580c" : "#6366f1"}
                    fillOpacity={
                      !selectedSatellite || selectedSatellite === entry.satelite ? 1 : 0.35
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </div>
  );
}
