"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Flame, Gauge, Home, MapPin, ShieldAlert } from "lucide-react";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo } from "@/lib/utils/risk";
import { runScopedTransition } from "@/lib/utils/view-transition";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

interface TopMunicipalitiesTableProps {
  municipalities: MunicipalityFeatureRecord[];
}

type TopSortKey = "IND_RIESGO" | "Join_Count" | "DENS_FOCOS" | "PCT_VULN";

const TOP_SORT_OPTIONS: {
  id: TopSortKey;
  label: string;
  Icon: typeof ShieldAlert;
}[] = [
  { id: "IND_RIESGO", label: "Índice", Icon: ShieldAlert },
  { id: "Join_Count", label: "Focos NPP-375", Icon: Flame },
  { id: "DENS_FOCOS", label: "Densidad", Icon: Gauge },
  { id: "PCT_VULN", label: "Vuln. (%)", Icon: Home },
];

export function TopMunicipalitiesTable({ municipalities }: TopMunicipalitiesTableProps) {
  const [sortBy, setSortBy] = useState<TopSortKey>("IND_RIESGO");
  const [statusMessage, setStatusMessage] = useState("");
  const tableContainerRef = useRef<HTMLDivElement | null>(null);

  const topRows = useMemo(
    () => [...municipalities].sort((a, b) => b[sortBy] - a[sortBy]).slice(0, 10),
    [municipalities, sortBy]
  );

  const maxFocos = useMemo(
    () => Math.max(1, ...topRows.map((m) => m.Join_Count)),
    [topRows]
  );
  const maxIndex = useMemo(
    () => Math.max(1, ...topRows.map((m) => m.IND_RIESGO)),
    [topRows]
  );

  const handleSort = (nextKey: TopSortKey, label: string) => {
    if (nextKey === sortBy) return;
    runScopedTransition(tableContainerRef.current, () => {
      setSortBy(nextKey);
    });
    setStatusMessage(`Top 10 ordenado por ${label}`);
  };

  return (
    <section
      aria-labelledby="top-municipios-heading"
      className="scroll-reveal rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="top-municipios-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Principales municipios según indicador y focos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Valores originales de Municipios_Riesgo (343 municipios).
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ordenar Top 10">
          {TOP_SORT_OPTIONS.map(({ id, label, Icon }) => {
            const active = sortBy === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSort(id, label)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-emerald-700 bg-emerald-700 text-white shadow-xs dark:border-emerald-600 dark:bg-emerald-600"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Top por {label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" className="sr-only">
        {statusMessage}
      </p>

      <div ref={tableContainerRef} className="vt-scope table-scroller overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="py-2.5 pr-3">#</th>
              <th className="py-2.5 pr-3">Municipio</th>
              <th className="py-2.5 pr-3">Departamento</th>
              <th className="py-2.5 pr-3 text-right">Focos NPP-375</th>
              <th className="py-2.5 pr-3 text-right">Población 2024</th>
              <th className="py-2.5 pr-3 text-right">Vuln. (%)</th>
              <th className="py-2.5 pr-3 text-right">Índice</th>
              <th className="py-2.5 pr-3">Nivel</th>
              <th className="py-2.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {topRows.map((m, idx) => {
              const focosPct = Math.round((m.Join_Count / maxFocos) * 100);
              const indexPct = Math.round((m.IND_RIESGO / maxIndex) * 100);
              return (
                <tr
                  key={m.GEOCODE}
                  className="vt-item transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-950/40"
                >
                  <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">{idx + 1}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                    {m.MUNICIPIO}
                    {m.ES_PRIORITARIO && (
                      <span className="ml-2 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900 dark:bg-sky-950/70 dark:text-sky-200">
                        Prioritario
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{m.DEPTO}</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-xs">
                    <div className="inline-flex flex-col items-end gap-1">
                      <span>{formatNumberBo(m.Join_Count)}</span>
                      <span
                        aria-hidden="true"
                        className="h-1 w-14 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                      >
                        <span
                          className="block h-full origin-left rounded-full bg-orange-500 transition-transform duration-300"
                          style={{ transform: `scaleX(${Math.max(0.06, focosPct / 100)})` }}
                        />
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono text-xs">
                    {formatNumberBo(Math.round(m.POB_2024))}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono text-xs">
                    {formatNumberBo(m.PCT_VULN, 2)}%
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono text-xs font-semibold">
                    <div className="inline-flex flex-col items-end gap-1">
                      <span>{formatNumberBo(m.IND_RIESGO, 2)}</span>
                      <span
                        aria-hidden="true"
                        className="h-1 w-14 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                      >
                        <span
                          className="block h-full origin-left rounded-full bg-red-600 transition-transform duration-300"
                          style={{ transform: `scaleX(${Math.max(0.06, indexPct / 100)})` }}
                        />
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <RiskBadge level={m.NIV_RIESGO} />
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/mapa?municipio=${m.GEOCODE}`}
                        title="Ubicar en el mapa"
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span>Mapa</span>
                      </Link>
                      <Link
                        href={`/municipios/${m.GEOCODE}`}
                        className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
                      >
                        <span>Ficha</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
