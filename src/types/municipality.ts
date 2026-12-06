export type RiskLevel = "Bajo" | "Medio" | "Alto" | "Muy alto";

/**
 * Conserva íntegros los 46 atributos originales de Municipios_Riesgo.dbf y
 * Municipios_Prioritarios.dbf, más metadatos espaciales calculados (_bbox, _centroid).
 */
export interface MunicipalityFeatureRecord {
  OBJECTID: number;
  Join_Count: number;
  TARGET_FID: number;
  Pais: string;
  Nombre: string;
  CATEG_ID: number;
  GEOCODE: number;
  LEVEL_1: string;
  LEVEL_2: string;
  LEVEL_3: string;
  NAME_STD: string;
  SOURCE: string;
  VERSION: number;
  GEOCODE_1: number;
  DEPTO: string;
  PROVINCIA: string;
  MUNICIPIO: string;
  POB_2012: number;
  POB_2024: number;
  VIV_TOTAL: number;
  VIV_OCUP: number;
  VIV_BAJA: number;
  PCT_VULN: number;
  PCT_POBRE: number;
  ID_ORIG: string;
  DATAHORA: string;
  SATELITE: string;
  PAIS_1: string;
  ESTADO: string;
  MUNICIPIO_: string;
  BIOMA: string;
  DIASEMCHUV: number;
  PRECIPITAC: number;
  RISCOFOGO: number;
  LATITUDE: number;
  LONGITUDE: number;
  FRP: number;
  Shape_Leng: number;
  Shape_Area: number;
  AREA_KM2: number;
  DENS_FOCOS: number;
  NORM_FUEGO: number;
  NORM_POB: number;
  NORM_VULN: number;
  IND_RIESGO: number;
  NIV_RIESGO: RiskLevel;
  ES_PRIORITARIO?: boolean;
  _bbox: [number, number, number, number];
  _centroid: [number, number];
}
