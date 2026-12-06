import type { CSSProperties } from "react";
import {
  BOLIVIA_DOTS_VIEWBOX,
  BOLIVIA_DOT_LAYERS,
  BOLIVIA_PRIORITY_POINTS,
} from "@/components/layout/bolivia-dots";

/**
 * Fondo ambiental del sitio.
 *
 * La pieza central es un mapa de Bolivia construido con puntos (generado desde
 * Municipios_Riesgo.geojson). Los 9 municipios prioritarios se dibujan como
 * puntos ámbar que pulsan, evocando los focos de calor. Se completa con una
 * base azul profunda en modo oscuro, un halo cian, brasas y grano.
 *
 * Todo es CSS + SVG: no usa canvas ni librerías externas. La capa es
 * decorativa (aria-hidden) y no intercepta clics.
 */

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const random = seededRandom(2020);
const EMBERS = Array.from({ length: 16 }, () => ({
  left: random() * 100,
  size: 2 + random() * 3,
  duration: 16 + random() * 18,
  delay: -random() * 34,
  drift: -36 + random() * 72,
  opacity: 0.2 + random() * 0.35,
}));

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Base: azul profundo en oscuro, niebla verdosa muy tenue en claro */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(ellipse 90% 75% at 50% 35%, #0a2740 0%, #061a2e 38%, #020c18 68%, #01060e 100%)",
        }}
      />
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 30%, rgba(13,148,136,0.07), transparent 68%)",
        }}
      />

      {/* Halos de color detrás del mapa */}
      <div
        className="ambient-mesh absolute left-1/2 top-1/2 h-[72vmin] w-[72vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle at center, rgba(34,211,238,0.16), rgba(34,211,238,0.05) 45%, transparent 70%)",
        }}
      />
      <div
        className="ambient-mesh absolute -bottom-[30%] left-[6%] h-[62vmax] w-[62vmax] rounded-full"
        style={{
          background:
            "radial-gradient(circle at center, rgba(245,158,11,0.10), rgba(245,158,11,0.03) 45%, transparent 70%)",
          animationDelay: "-24s",
        }}
      />

      {/* Mapa de puntos de Bolivia */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          viewBox={BOLIVIA_DOTS_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          className="ambient-map h-[84vmin] w-auto max-w-none text-teal-900/25 dark:text-cyan-300/55"
        >
          {BOLIVIA_DOT_LAYERS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="currentColor"
              className="ambient-dot-layer"
              style={{ animationDelay: `${i * -1.7}s` }}
            />
          ))}

          {/* Municipios prioritarios: puntos cálidos */}
          <g className="ambient-priority">
            {BOLIVIA_PRIORITY_POINTS.map((p, i) => (
              <g key={p.name}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={10}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={1.4}
                  className="ambient-priority-ring"
                  style={{ animationDelay: `${i * -0.7}s` }}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={3.9}
                  fill="#fbbf24"
                  style={{ animationDelay: `${i * -0.7}s` }}
                />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Brasas: solo en modo oscuro */}
      <div className="absolute inset-0 hidden dark:block">
        {EMBERS.map((ember, i) => (
          <span
            key={i}
            className="ambient-ember absolute bottom-[-8%] rounded-full bg-amber-300"
            style={
              {
                left: `${ember.left}%`,
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                boxShadow: "0 0 6px rgba(251,191,36,0.65)",
                "--ember-duration": `${ember.duration}s`,
                "--ember-delay": `${ember.delay}s`,
                "--ember-drift": `${ember.drift}px`,
                "--ember-opacity": ember.opacity,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Viñeta suave en modo oscuro */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 38%, rgba(1,5,12,0.45) 100%)",
        }}
      />

      {/* Grano */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.055]"
        style={{ backgroundImage: GRAIN, backgroundSize: "180px 180px" }}
      />
    </div>
  );
}
