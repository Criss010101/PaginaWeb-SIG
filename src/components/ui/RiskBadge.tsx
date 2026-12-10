import { AlertOctagon, AlertTriangle, CheckCircle2, Flame } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { RISK_LEVEL_STYLES } from "@/lib/utils/risk";
import type { RiskLevel } from "@/types/municipality";

const LEVEL_ICONS: Record<RiskLevel, typeof AlertOctagon> = {
  "Muy alto": Flame,
  Alto: AlertOctagon,
  Medio: AlertTriangle,
  Bajo: CheckCircle2,
};

interface RiskBadgeProps {
  level: RiskLevel;
  className?: string;
}

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const style = RISK_LEVEL_STYLES[level];
  const Icon = LEVEL_ICONS[level];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        style.badgeClass,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{style.label}</span>
    </span>
  );
}
