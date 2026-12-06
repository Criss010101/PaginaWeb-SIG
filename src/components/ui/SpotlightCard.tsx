"use client";

import type { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Contenedor interactivo con brillo radial sutil que sigue al puntero en dispositivos con hover.
 */
export function SpotlightCard({ children, className }: SpotlightCardProps) {
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty("--spot-x", `${x}px`);
    event.currentTarget.style.setProperty("--spot-y", `${y}px`);
  };

  return (
    <section
      onPointerMove={handlePointerMove}
      className={cn("spotlight-surface", className)}
    >
      {children}
    </section>
  );
}
