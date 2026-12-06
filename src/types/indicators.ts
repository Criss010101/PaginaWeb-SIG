import type { RasterHeatmapMetadata } from "./geo";
import type { RiskLevel } from "./municipality";

/**
 * Estados explícitos para distinguir ausencia de datos, valor cero real y no aplicabilidad.
 */
export type IndicatorFieldState = "disponible" | "sin_datos" | "cero" | "no_aplicable";

export type DatasetAvailability = "disponible" | "en_preparacion" | "no_disponible";

export interface DataSourceMetadata {
  id: string;
  nombre: string;
  categoria: "cartografia" | "focos_calor" | "censo" | "cobertura" | "raster";
  fuente: string;
  periodo: string;
  formatoEsperado: string;
  estado: DatasetAvailability;
  rutaRelativa: string | null;
  observaciones: string;
}

export interface DepartmentStats {
  departamento: string;
  municipios: number;
  prioritarios: number;
  focosJoinCount: number;
  pob2024: number;
  pob2012: number;
  vivTotal: number;
  vivOcup: number;
  vivBaja: number;
  pctVulnPonderado: number;
  pctVulnPromedio: number;
  pctPobrePromedio: number;
  indRiesgoPromedio: number;
  indRiesgoMax: number;
  areaKm2: number;
  muyAlto: number;
  alto: number;
  medio: number;
  bajo: number;
}

export interface MonthlyHotspotSeriesItem {
  mes: string;
  npp375: number;
  todos: number;
}

export interface SatelliteCountItem {
  satelite: string;
  cantidad: number;
}

export interface NationalStatistics {
  totals: {
    municipiosAnalizados: number;
    municipiosPrioritarios: number;
    focosNpp375Total: number;
    focosNpp375EnMunicipios: number;
    focosTodosTotal: number;
    poblacion2024: number;
    poblacion2012: number;
    viviendasTotal: number;
    viviendasOcupadas: number;
    viviendasVulnerables: number;
    pctVulnerabilidadPonderado: number;
    pctVulnerabilidadPromedio: number;
    pctPobrezaPromedio: number;
    indRiesgoPromedio: number;
    indRiesgoMaximo: number;
    areaTotalKm2: number;
    periodoFocos: string;
  };
  riskDistribution: Array<{
    nivel: RiskLevel;
    cantidad: number;
  }>;
  byDepartment: DepartmentStats[];
  temporalByMonth: MonthlyHotspotSeriesItem[];
  satellitesTodos: SatelliteCountItem[];
  rasterMetadata: RasterHeatmapMetadata;
  pmtiles: {
    npp375: {
      fileSizeMb: number;
      tileCount: number;
      pointZoom: number;
    };
    todos: {
      fileSizeMb: number;
      tileCount: number;
      pointZoom: number;
    };
  };
  methodology: {
    densFocos: string;
    normFuego: string;
    normPob: string;
    normVuln: string;
    indRiesgo: string;
    weights: {
      fuego: number;
      poblacion: number;
      vulnerabilidad: number;
    };
    thresholds: Array<{
      nivel: RiskLevel;
      criterio: string;
    }>;
  };
}
