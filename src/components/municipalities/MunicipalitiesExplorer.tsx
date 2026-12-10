"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { TOOLTIP_STYLES } from "@/components/charts/tooltip-styles";
import {
  ArrowDownUp,
  ArrowUpRight,
  GitCompare,
  MapPin,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo, RISK_LEVEL_ORDER, RISK_LEVEL_STYLES } from "@/lib/utils/risk";
import { runScopedTransition } from "@/lib/utils/view-transition";
import type { MunicipalityFeatureRecord, RiskLevel } from "@/types/municipality";

interface MunicipalitiesExplorerProps {
  municipalities: MunicipalityFeatureRecord[];
}

type SortKey = "IND_RIESGO" | "Join_Count" | "DENS_FOCOS" | "POB_2024" | "PCT_VULN" | "MUNICIPIO";
type SortDir = "desc" | "asc";
type CompareChartMode = "indices" | "focos" | "poblacion";

const SORT_LABELS: Record<SortKey, string> = {
  IND_RIESGO: "Índice de riesgo",
  Join_Count: "Focos NPP-375",
  DENS_FOCOS: "Densidad de focos",
  POB_2024: "Población 2024",
  PCT_VULN: "Vulnerabilidad %",
  MUNICIPIO: "Nombre",
};

export function MunicipalitiesExplorer({ municipalities }: MunicipalitiesExplorerProps) {
  const searchParams = useSearchParams();
  const initialPriorityOnly = searchParams.get("prioritarios") === "1";
  const rawRiskParam = searchParams.get("riesgo");
  const initialRiskFilter: "TODOS" | RiskLevel =
    rawRiskParam && RISK_LEVEL_ORDER.includes(rawRiskParam as RiskLevel)
      ? (rawRiskParam as RiskLevel)
      : "TODOS";

  const [query, setQuery] = useState("");
  const [deptoFilter, setDeptoFilter] = useState("TODOS");
  const [riskFilter, setRiskFilter] = useState<"TODOS" | RiskLevel>(initialRiskFilter);
  const [onlyPriority, setOnlyPriority] = useState(initialPriorityOnly);
  const [sortBy, setSortBy] = useState<SortKey>("IND_RIESGO");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [compareMode, setCompareMode] = useState<CompareChartMode>("indices");
  const [statusMessage, setStatusMessage] = useState("");

  const [compareCodes, setCompareCodes] = useState<number[]>(() =>
    municipalities
      .filter((m) => m.ES_PRIORITARIO)
      .sort((a, b) => b.IND_RIESGO - a.IND_RIESGO)
      .slice(0, 3)
      .map((m) => m.GEOCODE)
  );

  const comparatorRef = useRef<HTMLElement | null>(null);
  const tableWrapRef = useRef<HTMLDivElement | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(municipalities.map((m) => m.DEPTO))).sort(),
    [municipalities]
  );

  const baseMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return municipalities.filter((m) => {
      if (onlyPriority && !m.ES_PRIORITARIO) return false;
      if (deptoFilter !== "TODOS" && m.DEPTO !== deptoFilter) return false;
      if (q) {
        const hit =
          m.MUNICIPIO.toLowerCase().includes(q) ||
          m.PROVINCIA.toLowerCase().includes(q) ||
          m.DEPTO.toLowerCase().includes(q) ||
          String(m.GEOCODE).includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [municipalities, query, deptoFilter, onlyPriority]);

  const riskCounts = useMemo(() => {
    const counts: Record<RiskLevel, number> = {
      "Muy alto": 0,
      Alto: 0,
      Medio: 0,
      Bajo: 0,
    };
    for (const m of baseMatches) {
      counts[m.NIV_RIESGO] += 1;
    }
    return counts;
  }, [baseMatches]);

  const filtered = useMemo(() => {
    const list =
      riskFilter === "TODOS"
        ? [...baseMatches]
        : baseMatches.filter((m) => m.NIV_RIESGO === riskFilter);

    list.sort((a, b) => {
      if (sortBy === "MUNICIPIO") {
        const cmp = a.MUNICIPIO.localeCompare(b.MUNICIPIO, "es");
        return sortDir === "asc" ? cmp : -cmp;
      }
      const diff = b[sortBy] - a[sortBy];
      return sortDir === "desc" ? diff : -diff;
    });

    return list;
  }, [baseMatches, riskFilter, sortBy, sortDir]);

  const canAnimateRows = filtered.length <= 60;
  const hasActiveFilters =
    query.trim() !== "" || deptoFilter !== "TODOS" || riskFilter !== "TODOS" || onlyPriority;

  const comparedList = useMemo(
    () =>
      compareCodes
        .map((code) => municipalities.find((m) => m.GEOCODE === code))
        .filter((m): m is MunicipalityFeatureRecord => Boolean(m)),
    [compareCodes, municipalities]
  );

  const compareChartData = useMemo(
    () =>
      comparedList.map((m) => ({
        name: m.MUNICIPIO,
        "Índice riesgo": Number(m.IND_RIESGO.toFixed(2)),
        "Vuln. habitacional (%)": Number(m.PCT_VULN.toFixed(2)),
        "Pobreza NBI (%)": Number(m.PCT_POBRE.toFixed(2)),
        "Focos NPP-375": m.Join_Count,
        "Población 2012": Math.round(m.POB_2012),
        "Población 2024": Math.round(m.POB_2024),
      })),
    [comparedList]
  );

  const toggleCompare = (geocode: number) => {
    runScopedTransition(comparatorRef.current, () => {
      setCompareCodes((prev) => {
        if (prev.includes(geocode)) {
          return prev.filter((c) => c !== geocode);
        }
        if (prev.length >= 4) {
          return [...prev.slice(1), geocode];
        }
        return [...prev, geocode];
      });
    });
  };

  const handleSort = (nextKey: SortKey) => {
    const nextDir: SortDir =
      nextKey === sortBy ? (sortDir === "desc" ? "asc" : "desc") : nextKey === "MUNICIPIO" ? "asc" : "desc";

    const applyUpdate = () => {
      setSortBy(nextKey);
      setSortDir(nextDir);
    };

    if (canAnimateRows) {
      runScopedTransition(tableWrapRef.current, applyUpdate);
    } else {
      applyUpdate();
    }

    setStatusMessage(
      `Ordenado por ${SORT_LABELS[nextKey]} (${nextDir === "desc" ? "mayor a menor" : "menor a mayor"}), ${filtered.length} municipios`
    );
  };

  const resetFilters = () => {
    setQuery("");
    setDeptoFilter("TODOS");
    setRiskFilter("TODOS");
    setOnlyPriority(false);
    setStatusMessage(`Filtros restablecidos, mostrando ${municipalities.length} municipios`);
  };

  const selectTopRiskPreset = () => {
    const top3 = [...municipalities]
      .sort((a, b) => b.IND_RIESGO - a.IND_RIESGO)
      .slice(0, 3)
      .map((m) => m.GEOCODE);
    runScopedTransition(comparatorRef.current, () => setCompareCodes(top3));
  };

  const maxRiskCompared = Math.max(0, ...comparedList.map((m) => m.IND_RIESGO));
  const maxFocosCompared = Math.max(0, ...comparedList.map((m) => m.Join_Count));

  return (
    <div className="view-stage mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Directorio y comparación municipal (343 municipios)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Filtra por departamento, nivel de riesgo o capa prioritaria, y selecciona hasta 4
            municipios para compararlos.
          </p>
        </div>
        <Link
          href="/mapa"
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ir al mapa interactivo</span>
        </Link>
      </div>

      {/* Comparador municipal */}
      {comparedList.length > 0 && (
        <section
          ref={comparatorRef}
          aria-labelledby="comparador-heading"
          className="vt-scope sig-card-dynamic rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <GitCompare
                className="h-5 w-5 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="comparador-heading"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Comparador municipal ({comparedList.length}/4 seleccionados)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Marca o desmarca municipios en la tabla inferior o cambia la métrica del gráfico.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Métrica del comparador"
                className="inline-flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/70"
              >
                {(
                  [
                    { id: "indices", label: "Índices y %" },
                    { id: "focos", label: "Focos NPP-375" },
                    { id: "poblacion", label: "Población" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={compareMode === mode.id}
                    onClick={() =>
                      runScopedTransition(comparatorRef.current, () => setCompareMode(mode.id))
                    }
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                      compareMode === mode.id
                        ? "bg-emerald-700 text-white dark:bg-emerald-600"
                        : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={selectTopRiskPreset}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                Top 3 riesgo
              </button>
              <button
                type="button"
                onClick={() => runScopedTransition(comparatorRef.current, () => setCompareCodes([]))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-1.5">
            {comparedList.map((m) => (
              <button
                key={m.GEOCODE}
                type="button"
                onClick={() => toggleCompare(m.GEOCODE)}
                className="vt-item inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <span>{m.MUNICIPIO}</span>
                <X className="h-3 w-3 text-slate-500" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-[250px] w-full">
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                initialDimension={{ width: 460, height: 250 }}
              >
                <BarChart
                  data={compareChartData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--foreground)" }} stroke="#64748b" />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--foreground)" }}
                    stroke="#64748b"
                    tickFormatter={(v: number) =>
                      compareMode === "poblacion" || compareMode === "focos"
                        ? v >= 1000
                          ? `${Math.round(v / 1000)}k`
                          : String(v)
                        : String(v)
                    }
                  />
                  <Tooltip {...TOOLTIP_STYLES} />
                  <Legend
                    wrapperStyle={{ fontSize: "12px" }}
                    formatter={(value) => <span className="text-foreground">{value}</span>}
                  />
                  {compareMode === "indices" && (
                    <>
                      <Bar dataKey="Índice riesgo" fill="#b91c1c" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Vuln. habitacional (%)" fill="#d97706" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Pobreza NBI (%)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    </>
                  )}
                  {compareMode === "focos" && (
                    <Bar dataKey="Focos NPP-375" fill="#ea580c" radius={[4, 4, 0, 0]} />
                  )}
                  {compareMode === "poblacion" && (
                    <>
                      <Bar dataKey="Población 2012" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Población 2024" fill="#0f766e" radius={[4, 4, 0, 0]} />
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="table-scroller overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-2">Indicador</th>
                    {comparedList.map((m) => (
                      <th
                        key={m.GEOCODE}
                        className="py-2 pr-2 font-semibold text-slate-900 dark:text-slate-100"
                      >
                        {m.MUNICIPIO}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Nivel de riesgo</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2">
                        <RiskBadge level={m.NIV_RIESGO} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Índice de riesgo</td>
                    {comparedList.map((m) => (
                      <td
                        key={m.GEOCODE}
                        className={cn(
                          "py-1.5 pr-2 font-mono font-semibold",
                          m.IND_RIESGO === maxRiskCompared &&
                            comparedList.length > 1 &&
                            "text-red-700 dark:text-red-400"
                        )}
                      >
                        {formatNumberBo(m.IND_RIESGO, 2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Focos NPP-375</td>
                    {comparedList.map((m) => (
                      <td
                        key={m.GEOCODE}
                        className={cn(
                          "py-1.5 pr-2 font-mono",
                          m.Join_Count === maxFocosCompared &&
                            comparedList.length > 1 &&
                            "font-semibold text-orange-700 dark:text-orange-400"
                        )}
                      >
                        {formatNumberBo(m.Join_Count)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Densidad (focos/km²)</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(m.DENS_FOCOS, 4)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Población 2024</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(Math.round(m.POB_2024))}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Vuln. habitacional</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(m.PCT_VULN, 2)}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500 dark:text-slate-300">Pobreza NBI</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(m.PCT_POBRE, 2)}%
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Filtros y tabla completa */}
      <section className="rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
        <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar municipio, provincia, depto o código..."
              aria-label="Buscar municipio"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrar por departamento"
              value={deptoFilter}
              onChange={(e) => setDeptoFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="TODOS">Todos los deptos.</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrar por nivel de riesgo"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as "TODOS" | RiskLevel)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="TODOS">Todos los niveles</option>
              {RISK_LEVEL_ORDER.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Ordenar por"
              value={sortBy}
              onChange={(e) => {
                const next = e.target.value as SortKey;
                setSortBy(next);
                setSortDir(next === "MUNICIPIO" ? "asc" : "desc");
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="IND_RIESGO">Orden: Índice riesgo</option>
              <option value="Join_Count">Orden: Focos NPP-375</option>
              <option value="DENS_FOCOS">Orden: Densidad focos</option>
              <option value="POB_2024">Orden: Población 2024</option>
              <option value="PCT_VULN">Orden: Vulnerabilidad %</option>
              <option value="MUNICIPIO">Orden: Alfabético (A–Z)</option>
            </select>
          </div>

          <div className="flex items-center md:col-span-2">
            <button
              type="button"
              aria-pressed={onlyPriority}
              onClick={() => setOnlyPriority((v) => !v)}
              className={cn(
                "inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors",
                onlyPriority
                  ? "border-sky-700 bg-sky-700 text-white shadow-xs"
                  : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              )}
            >
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Solo prioritarios (9)</span>
            </button>
          </div>
        </div>

        {/* Chips rápidos por nivel de riesgo */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={riskFilter === "TODOS"}
              onClick={() => setRiskFilter("TODOS")}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                riskFilter === "TODOS"
                  ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
              )}
            >
              Todos ({baseMatches.length})
            </button>
            {RISK_LEVEL_ORDER.map((lvl) => {
              const active = riskFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRiskFilter((prev) => (prev === lvl ? "TODOS" : lvl))}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: RISK_LEVEL_STYLES[lvl].hex }}
                    aria-hidden="true"
                  />
                  <span>
                    {lvl} ({riskCounts[lvl]})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Mostrando <strong className="tabular-nums">{filtered.length}</strong> de{" "}
              {municipalities.length} municipios
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="panel-enter inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        <p role="status" className="sr-only">
          {statusMessage}
        </p>

        {filtered.length === 0 ? (
          <div className="panel-enter rounded-lg border border-dashed border-slate-200 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-800">
            No se encontraron municipios con los filtros seleccionados.
          </div>
        ) : (
          <div ref={tableWrapRef} className="vt-scope table-scroller overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-2">Comp.</th>
                  <th className="py-2.5 pr-3">Cód.</th>
                  <th
                    className="py-2.5 pr-3"
                    aria-sort={
                      sortBy === "MUNICIPIO"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("MUNICIPIO")}
                      className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Municipio</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 pr-3">Depto. / Prov.</th>
                  <th
                    className="py-2.5 pr-3 text-right"
                    aria-sort={
                      sortBy === "Join_Count"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("Join_Count")}
                      className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Focos</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-2.5 pr-3 text-right"
                    aria-sort={
                      sortBy === "DENS_FOCOS"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("DENS_FOCOS")}
                      className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Densidad</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-2.5 pr-3 text-right"
                    aria-sort={
                      sortBy === "POB_2024"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("POB_2024")}
                      className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Pob. 2024</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-2.5 pr-3 text-right"
                    aria-sort={
                      sortBy === "PCT_VULN"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("PCT_VULN")}
                      className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Vuln. %</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-2.5 pr-3 text-right"
                    aria-sort={
                      sortBy === "IND_RIESGO"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("IND_RIESGO")}
                      className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Índice</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 pr-3">Nivel</th>
                  <th className="py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((m) => {
                  const isCompared = compareCodes.includes(m.GEOCODE);
                  return (
                    <tr
                      key={m.GEOCODE}
                      className={cn(
                        "virtual-row transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-950/40",
                        canAnimateRows && "vt-item",
                        isCompared && "bg-emerald-50/40 dark:bg-emerald-950/20"
                      )}
                    >
                      <td className="py-2 pr-2">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => toggleCompare(m.GEOCODE)}
                          aria-label={`Comparar ${m.MUNICIPIO}`}
                          className="accent-emerald-700"
                        />
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-500">{m.GEOCODE}</td>
                      <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {m.MUNICIPIO}
                        {m.ES_PRIORITARIO && (
                          <span className="ml-1.5 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900 dark:bg-sky-950/70 dark:text-sky-200">
                            Prioritario
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">
                        {m.DEPTO} · {m.PROVINCIA}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono">
                        {formatNumberBo(m.Join_Count)}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono">
                        {formatNumberBo(m.DENS_FOCOS, 4)}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono">
                        {formatNumberBo(Math.round(m.POB_2024))}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono">
                        {formatNumberBo(m.PCT_VULN, 2)}%
                      </td>
                      <td className="py-2 pr-3 text-right font-mono font-semibold">
                        {formatNumberBo(m.IND_RIESGO, 2)}
                      </td>
                      <td className="py-2 pr-3">
                        <RiskBadge level={m.NIV_RIESGO} />
                      </td>
                      <td className="py-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/mapa?municipio=${m.GEOCODE}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>Mapa</span>
                          </Link>
                          <Link
                            href={`/municipios/${m.GEOCODE}`}
                            className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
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
        )}
      </section>
    </div>
  );
}
