# Plataforma SIG Bolivia

Aplicación web de Sistemas de Información Geográfica (SIG) para visualizar y analizar, a escala municipal en Bolivia, la relación entre la ocurrencia histórica de focos de calor, la población, las características de las viviendas y los indicadores censales de vulnerabilidad.

> **Nota académica:** Es una herramienta académica de apoyo a la decisión. No constituye un sistema oficial de alerta temprana, una predicción de incendios ni una evaluación oficial del riesgo. La presencia de focos de calor no equivale necesariamente a un incendio confirmado.

## Requisitos previos

- **Node.js LTS** (probado en este entorno con `v24.12.0` y `npm 11.6.2`)
- **Git** (para control de versiones y conexión con GitHub)
- Editor recomendado: **VS Code / Antigravity** (el proyecto incluye `.vscode/settings.json` y `.vscode/extensions.json` con recomendaciones para ESLint, Tailwind CSS IntelliSense y Prettier)

## Comandos del proyecto

### 1. Instalar dependencias

```bash
npm install
```

### 2. Ejecutar en desarrollo local

```bash
npm run dev
```

Luego abrir [http://localhost:3000](http://localhost:3000) en el navegador.

### 3. Comprobar código (tipos, lint y formato)

```bash
npm run typecheck
npm run lint
npm run format:check
```

Para formatear automáticamente todos los archivos permitidos con Prettier:

```bash
npm run format
```

### 4. Construir y ejecutar en modo producción

```bash
npm run build
npm start
```

## Estado de tecnologías

| Tecnología                            | Estado actual           | Uso                                                                                |
| ------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| Next.js + React (`16.5.0` / `19.3.1`) | Instalado y en uso      | App Router, rutas y componentes                                                    |
| TypeScript (`^5`)                     | Instalado y en uso      | Tipado estricto (`@/*` -> `src/*`)                                                 |
| Tailwind CSS (`4.3.3`)                | Instalado y en uso      | Estilos y diseño adaptable                                                         |
| MapLibre GL JS (`^6.21.0`)            | Instalado y en uso      | Cartografía interactiva, coropletas, puntos, raster y heatmap                      |
| PMTiles (`^4.5.0`)                    | Instalado y en uso      | Vector tiles optimizados para los focos de calor (`174.835` y `549.042` registros) |
| Recharts (`^3.11.3`)                  | Instalado y en uso      | Gráficos estadísticos, comparaciones y evolución temporal                          |
| Lucide React (`^1.87.0`)              | Instalado y en uso      | Iconografía accesible en la UI                                                     |
| Zod (`^4.6.7`)                        | Instalado y en uso      | Validación de esquemas y metadatos                                                 |
| ESLint + Prettier                     | Instalado y configurado | Lint y formato automático al guardar                                               |
| Git + GitHub                          | Configurado             | Control de versiones (`origin` remoto)                                             |
| PostgreSQL + PostGIS / Docker         | No requerido en v1      | La v1 usa archivos estáticos optimizados y despliegue directo en Vercel            |
| Vercel                                | Despliegue              | Publicación conectada al repositorio GitHub                                        |

## Estructura principal

```text
data/
  original/         # Respaldo intacto de los archivos originales del .rar (ignorado por Git)
docs/
  ESPECIFICACION_PROYECTO.md  # Especificación técnica, metodología y alcance
scripts/
  prepare_gis_data.py         # Script reproducible de conversión hacia public/data/
src/
  app/              # Rutas App Router (/, /mapa, /municipios, /municipios/[id])
  components/       # Componentes reutilizables de layout, dashboard, mapa, gráficos y fichas
  features/         # Lógica por dominio (map, municipalities, indicators, prioritization)
  lib/              # Utilidades, rutas centralizadas de datos y validación Zod
  types/            # Tipos TypeScript para geometrías, municipios e indicadores
public/
  data/             # Archivos web optimizados (GeoJSON simplificado, JSON, PMTiles y PNG raster)
```
