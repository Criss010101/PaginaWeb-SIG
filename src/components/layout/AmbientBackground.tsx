import {
  BOLIVIA_DOTS_VIEWBOX,
  BOLIVIA_PRIORITY_POINTS,
} from "@/components/layout/bolivia-dots";

// Fondo decorativo fijo con el mapa de Bolivia y los municipios prioritarios.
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
        className="absolute left-1/2 top-1/2 h-[72vmin] w-[72vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle at center, rgba(34,211,238,0.16), rgba(34,211,238,0.05) 45%, transparent 70%)",
        }}
      />
      <div
        className="absolute -bottom-[30%] left-[6%] h-[62vmax] w-[62vmax] rounded-full"
        style={{
          background:
            "radial-gradient(circle at center, rgba(245,158,11,0.10), rgba(245,158,11,0.03) 45%, transparent 70%)",
        }}
      />

      {/* Mapa de puntos de Bolivia */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          viewBox={BOLIVIA_DOTS_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          className="h-[84vmin] w-auto max-w-none text-teal-900/25 dark:text-cyan-300/55"
        >
          <foreignObject width="1000" height="1085">
            <div className="ambient-dot-map h-full w-full bg-current" />
          </foreignObject>

          {/* Municipios prioritarios: puntos cálidos */}
          <g className="ambient-priority">
            {BOLIVIA_PRIORITY_POINTS.map((p) => (
              <g key={p.name}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={10}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={1.4}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={3.9}
                  fill="#fbbf24"
                />
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Viñeta suave en modo oscuro */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 38%, rgba(1,5,12,0.45) 100%)",
        }}
      />

    </div>
  );
}
