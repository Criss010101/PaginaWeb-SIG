import { Info } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Plataforma SIG Bolivia</strong> — Herramienta académica de apoyo a la decisión a
            escala municipal. No constituye un sistema oficial de alerta temprana, predicción de
            incendios ni evaluación oficial del riesgo. La presencia de focos de calor no equivale
            necesariamente a un incendio confirmado.
          </p>
        </div>
        <p className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-500">
          343 municipios · Focos 2020 · Censo 2024
        </p>
      </div>
    </footer>
  );
}
