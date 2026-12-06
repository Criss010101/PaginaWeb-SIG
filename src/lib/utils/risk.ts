import type { RiskLevel } from "@/types/municipality";

export interface RiskVisualStyle {
  label: RiskLevel;
  hex: string;
  badgeClass: string;
  barHex: string;
  description: string;
}

export const RISK_LEVEL_STYLES: Record<RiskLevel, RiskVisualStyle> = {
  "Muy alto": {
    label: "Muy alto",
    hex: "#b91c1c",
    barHex: "#b91c1c",
    badgeClass:
      "border-red-300 bg-red-50 text-red-900 dark:border-red-800/80 dark:bg-red-950/60 dark:text-red-200",
    description: "IND_RIESGO > 27.963912",
  },
  Alto: {
    label: "Alto",
    hex: "#ea580c",
    barHex: "#ea580c",
    badgeClass:
      "border-orange-300 bg-orange-50 text-orange-900 dark:border-orange-800/80 dark:bg-orange-950/60 dark:text-orange-200",
    description: "16.193408 < IND_RIESGO <= 27.963912",
  },
  Medio: {
    label: "Medio",
    hex: "#eab308",
    barHex: "#ca8a04",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/60 dark:text-amber-200",
    description: "8.580565 < IND_RIESGO <= 16.193408",
  },
  Bajo: {
    label: "Bajo",
    hex: "#15803d",
    barHex: "#16a34a",
    badgeClass:
      "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-200",
    description: "IND_RIESGO <= 8.580565",
  },
};

export const RISK_LEVEL_ORDER: RiskLevel[] = ["Muy alto", "Alto", "Medio", "Bajo"];

export function formatNumberBo(value: number | null | undefined, decimals?: number): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Sin datos";
  }
  if (decimals !== undefined) {
    return value.toLocaleString("es-BO", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return value.toLocaleString("es-BO");
}
