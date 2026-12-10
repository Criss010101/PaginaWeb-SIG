"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { NationalStatistics } from "@/types/indicators";

function ChartsPlaceholder() {
  return (
    <div
      role="status"
      className="h-[340px] w-full rounded-xl border border-slate-200 bg-slate-100 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
    >
      Cargando gráficos…
    </div>
  );
}

const DashboardCharts = dynamic(
  () => import("./DashboardCharts").then((module) => module.DashboardCharts),
  { ssr: false, loading: ChartsPlaceholder }
);

export function DeferredDashboardCharts({ stats }: { stats: NationalStatistics }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setShouldLoad(true);
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef}>
      {shouldLoad ? <DashboardCharts stats={stats} /> : <ChartsPlaceholder />}
    </div>
  );
}
