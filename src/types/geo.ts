/**
 * Tipos base para datos geoespaciales, capas MapLibre y atributos de focos.
 */

export type SupportedCrs = "EPSG:4326";

export type GeoPosition = [number, number];

export interface GeoBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface GeoLayerMetadata {
  id: string;
  nombre: string;
  fuente: string;
  periodo: string;
  crsOriginal: string;
  crsPublicado: SupportedCrs;
  estado: "disponible" | "pendiente" | "no_disponible";
  notas?: string;
}

export interface MapLayerVisibility {
  municipiosRiesgo: boolean;
  municipiosPrioritarios: boolean;
  focosNpp375: boolean;
  focosTodos: boolean;
  rasterHeatmap: boolean;
  dynamicHeatmap: boolean;
}

export type ChoroplethVariable =
  "NIV_RIESGO" | "IND_RIESGO" | "DENS_FOCOS" | "PCT_VULN" | "POB_2024" | "PCT_POBRE";

export interface HotspotPointProperties {
  ID_ORIG: string;
  DATAHORA: string;
  SATELITE: string;
  PAIS: string;
  ESTADO: string;
  MUNICIPIO: string;
  BIOMA: string;
  DIASEMCHUV?: number | null;
  PRECIPITAC?: number | null;
  RISCOFOGO?: number | null;
  LATITUDE: number;
  LONGITUDE: number;
  FRP?: number | null;
}

export interface RasterHeatmapMetadata {
  imageUrl: string;
  coordinates: [GeoPosition, GeoPosition, GeoPosition, GeoPosition];
  bounds: [number, number, number, number];
  sourceWidth: number;
  sourceHeight: number;
  outputWidth: number;
  outputHeight: number;
  pixelSizeMeters: number;
  minValue: number;
  maxValue: number;
  meanValue: number;
  stdDev?: number;
  sourceCrs: string;
  targetCrs: string;
}
