"use client";

import { flushSync } from "react-dom";

interface ScopedViewTransition {
  ready: Promise<void>;
  finished: Promise<void>;
}

type TransitionCapableElement = HTMLElement & {
  startViewTransition?: (updateCallback: () => void) => ScopedViewTransition;
};

/**
 * Devuelve true si el usuario prefiere reducir el movimiento.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Ejecuta una actualización de estado de React dentro de una View Transition
 * acotada a `scopeEl` (`element.startViewTransition`) cuando el navegador lo soporta
 * y el usuario no ha solicitado movimiento reducido.
 */
export function runScopedTransition(scopeEl: HTMLElement | null, update: () => void): void {
  if (
    typeof window === "undefined" ||
    !scopeEl ||
    prefersReducedMotion() ||
    !("startViewTransition" in Element.prototype)
  ) {
    update();
    return;
  }

  const target = scopeEl as TransitionCapableElement;
  if (typeof target.startViewTransition !== "function") {
    update();
    return;
  }

  const transition = target.startViewTransition(() => {
    flushSync(update);
  });

  // Evita rechazos no capturados si el usuario dispara otra transición rápida.
  transition.ready.catch(() => {});
}
