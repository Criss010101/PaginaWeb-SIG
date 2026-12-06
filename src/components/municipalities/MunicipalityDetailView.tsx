"use client";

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
import { ArrowLeft, Calculator, Flame, Home, MapPin, Star, Users } from "lucide-react";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { formatNumberBo } from "@/lib/utils/risk";
import type { DepartmentStats, NationalStatistics } from "@/types/indicators";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

interface MunicipalityDetailViewProps {
  municipality: MunicipalityFeatureRecord;
  departmentStats: DepartmentStats | null;
  methodology: NationalStatistics["methodology"];
  nationalTotals: NationalStatistics["totals"];
}

export function MunicipalityDetailView({
  municipality: m,
  departmentStats,
  methodology,
  nationalTotals,
}: MunicipalityDetailViewProps) {
  const contribFuego = 100 * methodology.weights.fuego * m.NORM_FUEGO;
  const contribPob = 100 * methodology.weights.poblacion * m.NORM_POB;
  const contribVuln = 100 * methodology.weights.vulnerabilidad * m.NORM_VULN;
  const formulaSum = contribFuego + contribPob + contribVuln;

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

  const allShapefileFields = Object.entries(m).filter(([k]) => !k.startsWith("_"));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-start sm:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="space-y-2">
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

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/mapa?municipio=${m.GEOCODE}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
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
      </div>

      {/* Tarjetas principales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Focos NPP-375 (2020)</span>
            <Flame className="h-4 w-4 text-orange-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatNumberBo(m.Join_Count)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Densidad: {formatNumberBo(m.DENS_FOCOS, 4)} focos/km²
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Población (Censo 2024)</span>
            <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatNumberBo(Math.round(m.POB_2024))}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Censo 2012: {formatNumberBo(Math.round(m.POB_2012))} hab.
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Vulnerabilidad habitacional</span>
            <Home className="h-4 w-4 text-amber-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatNumberBo(m.PCT_VULN, 2)} %
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatNumberBo(Math.round(m.VIV_BAJA))} vulnerables de{" "}
            {formatNumberBo(Math.round(m.VIV_OCUP))} ocupadas (total:{" "}
            {formatNumberBo(Math.round(m.VIV_TOTAL))})
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Índice de riesgo (0–100)</span>
            <Calculator className="h-4 w-4 text-red-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatNumberBo(m.IND_RIESGO, 2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pobreza NBI: {formatNumberBo(m.PCT_POBRE, 2)} % · Nivel: {m.NIV_RIESGO}
          </p>
        </article>
      </div>

      {/* Fórmula documentada + Gráfico comparativo */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="mb-3 flex items-center gap-2">
            <Calculator
              className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Cálculo y desglose de la fórmula original
            </h2>
          </div>

          <div className="space-y-2 rounded-lg bg-slate-50 p-3.5 font-mono text-xs dark:bg-slate-950/70">
            <div className="flex justify-between gap-2">
              <span>
                DENS_FOCOS = {m.Join_Count} / {m.AREA_KM2.toFixed(2)} km²
              </span>
              <strong>{m.DENS_FOCOS.toFixed(6)}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span>NORM_FUEGO (peso 40%):</span>
              <span>
                {m.NORM_FUEGO.toFixed(6)} → +{contribFuego.toFixed(2)} pts
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span>NORM_POB (peso 35%):</span>
              <span>
                {m.NORM_POB.toFixed(6)} → +{contribPob.toFixed(2)} pts
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span>NORM_VULN (peso 25%):</span>
              <span>
                {m.NORM_VULN.toFixed(6)} → +{contribVuln.toFixed(2)} pts
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-slate-200 pt-2 font-semibold text-emerald-800 dark:border-slate-800 dark:text-emerald-300">
              <span>IND_RIESGO almacenado (fórmula = {formulaSum.toFixed(2)}):</span>
              <span>
                {m.IND_RIESGO.toFixed(6)} ({m.NIV_RIESGO})
              </span>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Fórmula documentada: <code className="font-mono">{methodology.indRiesgo}</code>. Se
            conserva el valor exacto almacenado en{" "}
            <code className="font-mono">Municipios_Riesgo.dbf</code>.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">
            Contexto frente al promedio departamental y nacional
          </h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Comparación de {m.MUNICIPIO} frente a {m.DEPTO} y Bolivia (343 municipios).
          </p>

          <div className="h-[230px] w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 460, height: 230 }}
            >
              <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                <XAxis dataKey="indicador" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    borderColor: "#cbd5e1",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Municipio" fill="#ea580c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Departamento" fill="#0f766e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Nacional" fill="#64748b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Todos los 46 atributos originales */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Registro íntegro de atributos del shapefile ({allShapefileFields.length} campos)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Se muestran todos los campos conservados del archivo original sin descartar columnas.
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:divide-y-0 dark:divide-slate-800">
          {allShapefileFields.map(([key, val]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-2.5 text-xs md:odd:border-r dark:border-slate-800"
            >
              <dt className="font-mono text-slate-500">{key}</dt>
              <dd className="truncate text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                {val === "" ? "—" : String(val)}
              </dd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
