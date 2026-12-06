import type { DataSourceMetadata } from "@/types/indicators";

/**
 * Rutas centralizadas de datos web optimizados en /public/data y endpoints de rangos PMTiles.
 */
export const DATA_PATHS = {
  municipiosRiesgoGeoJson: "/data/municipalities/municipios-riesgo.geojson",
  municipiosPrioritariosGeoJson: "/data/municipalities/municipios-prioritarios.geojson",
  municipiosIndicadoresJson: "/data/municipalities/municipios-indicadores.json",
  municipiosPrioritariosJson: "/data/municipalities/municipios-prioritarios.json",
  heatmapRasterImage: "/data/raster/heatmap-bolivia.png",
  heatmapRasterMeta: "/data/raster/heatmap-bolivia.json",
  focosNpp375PmtilesUrl: "/api/pmtiles/focos-2020-npp375",
  focosTodosPmtilesUrl: "/api/pmtiles/focos-2020-todos",
  nationalStatisticsJson: "/data/statistics/resumen-nacional.json",
} as const;

export const PROJECT_DATA_SOURCES: DataSourceMetadata[] = [
  {
    id: "municipios-riesgo",
    nombre: "Municipios_Riesgo (capa municipal principal)",
    categoria: "cartografia",
    fuente: "IGM ajustado por FAN-RAISG + INE Censo 2012/2024 + Join NPP-375",
    periodo: "2020 / 2024",
    formatoEsperado: "GeoJSON WGS84 (343 municipios, 46 atributos originales conservados)",
    estado: "disponible",
    rutaRelativa: DATA_PATHS.municipiosRiesgoGeoJson,
    observaciones:
      "Conserva íntegros los 343 polígonos y los resultados originales de IND_RIESGO y NIV_RIESGO.",
  },
  {
    id: "municipios-prioritarios",
    nombre: "Municipios_Prioritarios (capa independiente)",
    categoria: "cartografia",
    fuente: "Resultados_Finales/Municipios_Prioritarios.shp",
    periodo: "2020 / 2024",
    formatoEsperado: "GeoJSON WGS84 (9 municipios prioritarios independientes)",
    estado: "disponible",
    rutaRelativa: DATA_PATHS.municipiosPrioritariosGeoJson,
    observaciones:
      "Integrada directamente desde el shapefile original sin reconstrucción a partir de otra capa.",
  },
  {
    id: "focos-npp375",
    nombre: "Focos_2020_NPP375 (capa principal de focos)",
    categoria: "focos_calor",
    fuente: "Focos/Focos_2020_NPP375.shp (satélite NPP-375)",
    periodo: "2020-01-01 a 2020-10-05",
    formatoEsperado: "PMTiles MVT (174.835 puntos, 13 atributos originales)",
    estado: "disponible",
    rutaRelativa: DATA_PATHS.focosNpp375PmtilesUrl,
    observaciones:
      "Capa base usada en el cálculo espacial municipal. Renderiza clusters a escala nacional y todos los puntos al acercar.",
  },
  {
    id: "focos-todos",
    nombre: "Focos_2020_Todos (conjunto completo multisatélite)",
    categoria: "focos_calor",
    fuente: "Focos/Focos_2020_Todos.shp (14 satélites)",
    periodo: "2020-01-01 a 2020-10-05",
    formatoEsperado: "PMTiles MVT (549.042 puntos, 13 atributos originales)",
    estado: "disponible",
    rutaRelativa: DATA_PATHS.focosTodosPmtilesUrl,
    observaciones:
      "Capa adicional independiente para activar y desactivar desde los controles del mapa.",
  },
  {
    id: "heatmap-raster",
    nombre: "Heatmap_Bolivia1 (raster original reproyectado)",
    categoria: "raster",
    fuente: "Resultados_Finales/Heatmap_Bolivia1.tif",
    periodo: "2020",
    formatoEsperado: "PNG RGBA georreferenciado (Albers SAD69 -> EPSG:3857 / WGS84)",
    estado: "disponible",
    rutaRelativa: DATA_PATHS.heatmapRasterImage,
    observaciones:
      "Conserva el resultado raster original (1280x1516, 1000 m/px, valores 0 a 4.48) reproyectado para MapLibre.",
  },
  {
    id: "mapbiomas-bolivia",
    nombre: "Frecuencia y área quemada (MapBiomas Bolivia)",
    categoria: "cobertura",
    fuente: "MapBiomas Bolivia",
    periodo: "Sin acceso confirmado",
    formatoEsperado: "No incluido en el paquete actual",
    estado: "no_disponible",
    rutaRelativa: null,
    observaciones:
      "La descarga presentó error AccessDenied; no se utiliza ni se asume disponibilidad.",
  },
];
