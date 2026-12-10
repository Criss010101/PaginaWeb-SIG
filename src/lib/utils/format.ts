import type { IndicatorFieldState } from "@/types/indicators";

const NUMBER_FORMATTER_BO = new Intl.NumberFormat("es-BO");

/**
 * Formatea un valor numérico diferenciando explícitamente cero real,
 * ausencia de datos y no aplicabilidad (regla 3.3 de AGENTS.md).
 */
export function formatIndicatorValue(
  value: number | null,
  state: IndicatorFieldState,
  options?: { suffix?: string; decimals?: number }
): string {
  if (state === "sin_datos" || (value === null && state === "disponible")) {
    return "Sin datos";
  }
  if (state === "no_aplicable") {
    return "No aplicable";
  }
  if (state === "cero" || value === 0) {
    return options?.suffix ? `0 ${options.suffix}` : "0";
  }
  if (value === null) {
    return "Sin datos";
  }

  const formatted =
    options?.decimals !== undefined
      ? value.toLocaleString("es-BO", {
          minimumFractionDigits: options.decimals,
          maximumFractionDigits: options.decimals,
        })
      : NUMBER_FORMATTER_BO.format(value);

  return options?.suffix ? `${formatted} ${options.suffix}` : formatted;
}
