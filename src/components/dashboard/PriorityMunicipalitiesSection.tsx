"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Flame, MapPin, ShieldAlert, Star, Users } from "lucide-react";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo } from "@/lib/utils/risk";
import { runScopedTransition } from "@/lib/utils/view-transition";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

type PrioritySortMode = "IND_RIESGO" | "Join_Count" | "POB_2024";

const SORT_LABELS: Record<PrioritySortMode, string> = {
  IND_RIESGO: "Índice de riesgo",
  Join_Count: "Focos NPP-375",
  POB_2024: "Población 2024",
};

interface PriorityMunicipalitiesSectionProps {
  priorityMunicipalities: MunicipalityFeatureRecord[];
}

export function PriorityMunicipalitiesSection({
  priorityMunicipalities,
}: PriorityMunicipalitiesSectionProps) {
  const [sortMode, setSortMode] = useState<PrioritySortMode>("IND_RIESGO");
  const [statusMessage, setStatusMessage] = useState("");
  const gridRef = useRef<HTMLDivElement | null>(null);

  const sortedPriority = useMemo(
    () =>
      [...priorityMunicipalities].sort((a, b) => {
        if (sortMode === "Join_Count") return b.Join_Count - a.Join_Count;
        if (sortMode === "POB_2024") return b.POB_2024 - a.POB_2024;
        return b.IND_RIESGO - a.IND_RIESGO;
      }),
    [priorityMunicipalities, sortMode]
  );

  const handleSortChange = (nextMode: PrioritySortMode) => {
    if (nextMode === sortMode) return;
    runScopedTransition(gridRef.current, () => {
      setSortMode(nextMode);
    });
    setStatusMessage(
      `Municipios prioritarios ordenados por ${SORT_LABELS[nextMode]}, ${sortedPriority.length} elementos`
    );
  };

  return (
    <section
      aria-labelledby="municipios-prioritarios-heading"
      className="scroll-reveal rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
    >
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Ordenar municipios prioritarios"
            className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/70"
          >
            {(
              [
                { id: "IND_RIESGO", label: "Riesgo", Icon: ShieldAlert },
                { id: "Join_Count", label: "Focos", Icon: Flame },
                { id: "POB_2024", label: "Población", Icon: Users },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = sortMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSortChange(id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "bg-emerald-700 text-white shadow-xs dark:bg-emerald-600"
                      : "text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  )}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <Link
            href="/municipios?prioritarios=1"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-950"
          >
            <span>Comparar prioritarios</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <p role="status" className="sr-only">
        {statusMessage}
      </p>

      <div ref={gridRef} className="vt-scope grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {sortedPriority.map((m) => (
          <article
            key={m.GEOCODE}
            className="vt-item sig-card-dynamic flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-sky-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-sky-700/70"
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
  );
}
