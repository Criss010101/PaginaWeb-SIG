"use client";

import { useMemo, useState } from "react";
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
import { ArrowUpRight, GitCompare, MapPin, Search, Star, X } from "lucide-react";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo, RISK_LEVEL_ORDER } from "@/lib/utils/risk";
import type { MunicipalityFeatureRecord, RiskLevel } from "@/types/municipality";

interface MunicipalitiesExplorerProps {
  municipalities: MunicipalityFeatureRecord[];
}

type SortKey = "IND_RIESGO" | "Join_Count" | "DENS_FOCOS" | "POB_2024" | "PCT_VULN" | "MUNICIPIO";

export function MunicipalitiesExplorer({ municipalities }: MunicipalitiesExplorerProps) {
  const searchParams = useSearchParams();
  const initialPriorityOnly = searchParams.get("prioritarios") === "1";

  const [query, setQuery] = useState("");
  const [deptoFilter, setDeptoFilter] = useState("TODOS");
  const [riskFilter, setRiskFilter] = useState<"TODOS" | RiskLevel>("TODOS");
  const [onlyPriority, setOnlyPriority] = useState(initialPriorityOnly);
  const [sortBy, setSortBy] = useState<SortKey>("IND_RIESGO");
  const [compareCodes, setCompareCodes] = useState<number[]>(() => {
    const defaults = municipalities
      .filter((m) => m.ES_PRIORITARIO)
      .sort((a, b) => b.IND_RIESGO - a.IND_RIESGO)
      .slice(0, 3)
      .map((m) => m.GEOCODE);
    return defaults;
  });

  const departments = useMemo(
    () => Array.from(new Set(municipalities.map((m) => m.DEPTO))).sort(),
    [municipalities]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return municipalities
      .filter((m) => {
        if (onlyPriority && !m.ES_PRIORITARIO) return false;
        if (deptoFilter !== "TODOS" && m.DEPTO !== deptoFilter) return false;
        if (riskFilter !== "TODOS" && m.NIV_RIESGO !== riskFilter) return false;
        if (q) {
          const hit =
            m.MUNICIPIO.toLowerCase().includes(q) ||
            m.PROVINCIA.toLowerCase().includes(q) ||
            m.DEPTO.toLowerCase().includes(q) ||
            String(m.GEOCODE).includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "MUNICIPIO") {
          return a.MUNICIPIO.localeCompare(b.MUNICIPIO, "es");
        }
        return b[sortBy] - a[sortBy];
      });
  }, [municipalities, query, deptoFilter, riskFilter, onlyPriority, sortBy]);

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
      })),
    [comparedList]
  );

  const toggleCompare = (geocode: number) => {
    setCompareCodes((prev) => {
      if (prev.includes(geocode)) {
        return prev.filter((c) => c !== geocode);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), geocode];
      }
      return [...prev, geocode];
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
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
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ir al mapa interactivo</span>
        </Link>
      </div>

      {/* Comparador municipal */}
      {comparedList.length > 0 && (
        <section
          aria-labelledby="comparador-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
                  Marca o desmarca municipios en la tabla inferior para actualizar la comparación.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {comparedList.map((m) => (
                <button
                  key={m.GEOCODE}
                  type="button"
                  onClick={() => toggleCompare(m.GEOCODE)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  <span>{m.MUNICIPIO}</span>
                  <X className="h-3 w-3 text-slate-500" aria-hidden="true" />
                </button>
              ))}
            </div>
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
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Índice riesgo" fill="#b91c1c" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Vuln. habitacional (%)" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pobreza NBI (%)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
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
                    <td className="py-1.5 pr-2 text-slate-500">Nivel de riesgo</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2">
                        <RiskBadge level={m.NIV_RIESGO} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500">Índice de riesgo</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono font-semibold">
                        {formatNumberBo(m.IND_RIESGO, 2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500">Focos NPP-375</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(m.Join_Count)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500">Densidad (focos/km²)</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(m.DENS_FOCOS, 4)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500">Población 2024</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(Math.round(m.POB_2024))}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500">Vuln. habitacional</td>
                    {comparedList.map((m) => (
                      <td key={m.GEOCODE} className="py-1.5 pr-2 font-mono">
                        {formatNumberBo(m.PCT_VULN, 2)}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-slate-500">Pobreza NBI</td>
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
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-12">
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
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              onChange={(e) => setSortBy(e.target.value as SortKey)}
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
              onClick={() => setOnlyPriority((v) => !v)}
              className={cn(
                "inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors",
                onlyPriority
                  ? "border-sky-700 bg-sky-700 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              )}
            >
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Solo prioritarios (9)</span>
            </button>
          </div>
        </div>

        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Mostrando <strong>{filtered.length}</strong> de {municipalities.length} municipios.
        </p>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-800">
            No se encontraron municipios con los filtros seleccionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-2">Comp.</th>
                  <th className="py-2.5 pr-3">Cód.</th>
                  <th className="py-2.5 pr-3">Municipio</th>
                  <th className="py-2.5 pr-3">Depto. / Prov.</th>
                  <th className="py-2.5 pr-3 text-right">Focos</th>
                  <th className="py-2.5 pr-3 text-right">Densidad</th>
                  <th className="py-2.5 pr-3 text-right">Pob. 2024</th>
                  <th className="py-2.5 pr-3 text-right">Vuln. %</th>
                  <th className="py-2.5 pr-3 text-right">Índice</th>
                  <th className="py-2.5 pr-3">Nivel</th>
                  <th className="py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((m) => {
                  const isCompared = compareCodes.includes(m.GEOCODE);
                  return (
                    <tr key={m.GEOCODE} className="hover:bg-slate-50/80 dark:hover:bg-slate-950/40">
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
