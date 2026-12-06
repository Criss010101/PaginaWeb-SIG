"use client";

import { useState } from "react";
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
import { cn } from "@/lib/utils/cn";
import { formatNumberBo, RISK_LEVEL_STYLES } from "@/lib/utils/risk";
import type { NationalStatistics } from "@/types/indicators";

interface DashboardChartsProps {
  stats: NationalStatistics;
}

type DeptMetricMode = "focos" | "poblacion" | "vulnerabilidad" | "indice";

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

  const temporalData = stats.temporalByMonth.map((row) => ({
    ...row,
    label: MONTH_LABELS[row.mes] ?? row.mes,
  }));

  const topSatellites = stats.satellitesTodos.slice(0, 8);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Municipios por nivel de riesgo */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Municipios por nivel de riesgo
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clasificación original almacenada en Municipios_Riesgo (343 municipios)
            </p>
          </div>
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
                contentStyle={{
                  borderRadius: "8px",
                  borderColor: "#cbd5e1",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="cantidad" name="Municipios" radius={[6, 6, 0, 0]}>
                {stats.riskDistribution.map((entry) => (
                  <Cell key={entry.nivel} fill={RISK_LEVEL_STYLES[entry.nivel].barHex} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.riskDistribution.map((item) => {
            const pct = ((item.cantidad / stats.totals.municipiosAnalizados) * 100).toFixed(1);
            return (
              <div
                key={item.nivel}
                className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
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
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumberBo(item.cantidad)} ({pct}%)
                </p>
              </div>
            );
          })}
        </div>
      </article>

      {/* 2. Evolución temporal mensual (Enero - Octubre 2020) */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Evolución temporal de focos de calor (2020)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comparación mensual entre NPP-375 (174.835) y Todos los satélites (549.042). *Octubre
            cubre hasta el 05/10/2020.
          </p>
        </div>

        <div className="h-[310px] w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 480, height: 310 }}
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
              <Area
                type="monotone"
                dataKey="todos"
                stroke="#7c3aed"
                fill="#7c3aed"
                fillOpacity={0.14}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="npp375"
                stroke="#ea580c"
                fill="#ea580c"
                fillOpacity={0.22}
                strokeWidth={2.2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>

      {/* 3. Distribución departamental comparativa */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                onClick={() => setDeptMode(tab.id)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  deptMode === tab.id
                    ? "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-600 dark:bg-emerald-600"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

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
                  dataKey="focosJoinCount"
                  name="Focos NPP-375 (Join_Count)"
                  fill="#ea580c"
                  radius={[6, 6, 0, 0]}
                />
              )}

              {deptMode === "poblacion" && (
                <>
                  <Bar
                    dataKey="pob2012"
                    name="Población 2012"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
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
                    dataKey="pctVulnPonderado"
                    name="Vulnerabilidad habitacional ponderada (%)"
                    fill="#d97706"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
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
                    dataKey="indRiesgoPromedio"
                    name="Índice promedio"
                    fill="#0d9488"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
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
      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Principales satélites en Focos_2020_Todos (549.042 registros)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribución de los sensores incluidos en el conjunto completo; NPP-375 (174.835)
            corresponde a la capa principal usada en el cálculo espacial municipal.
          </p>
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
              <Bar dataKey="cantidad" name="Focos detectados" radius={[0, 6, 6, 0]}>
                {topSatellites.map((entry) => (
                  <Cell
                    key={entry.satelite}
                    fill={entry.satelite === "NPP-375" ? "#ea580c" : "#6366f1"}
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
