import { AlertCircle, CheckCircle2, Clock, MinusCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type BadgeVariant = "available" | "pending" | "unavailable" | "demo";

interface StatusBadgeProps {
  variant: BadgeVariant;
  label: string;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, { container: string; Icon: typeof CheckCircle2 }> = {
  available: {
    container:
      "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200",
    Icon: CheckCircle2,
  },
  pending: {
    container:
      "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200",
    Icon: Clock,
  },
  unavailable: {
    container:
      "border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200",
    Icon: MinusCircle,
  },
  demo: {
    container:
      "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200",
    Icon: AlertCircle,
  },
};

export function StatusBadge({ variant, label, className }: StatusBadgeProps) {
  const { container, Icon } = VARIANT_STYLES[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        container,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
