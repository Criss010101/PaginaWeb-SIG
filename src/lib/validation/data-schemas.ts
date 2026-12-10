import { z } from "zod";

export const indicatorFieldStateSchema = z.enum([
  "disponible",
  "sin_datos",
  "cero",
  "no_aplicable",
]);

export const datasetAvailabilitySchema = z.enum(["disponible", "en_preparacion", "no_disponible"]);

export const dataSourceMetadataSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  categoria: z.enum(["cartografia", "focos_calor", "censo", "cobertura", "raster"]),
  fuente: z.string().min(1),
  periodo: z.string().min(1),
  formatoEsperado: z.string().min(1),
  estado: datasetAvailabilitySchema,
  rutaRelativa: z.string().nullable(),
  observaciones: z.string().min(1),
});

export const dataSourceCatalogSchema = z.array(dataSourceMetadataSchema);

export const riskLevelSchema = z.enum(["Bajo", "Medio", "Alto", "Muy alto"]);

export const municipalityFeatureRecordSchema = z.object({
  OBJECTID: z.number(),
  Join_Count: z.number(),
  TARGET_FID: z.number(),
  Pais: z.string(),
  Nombre: z.string(),
  CATEG_ID: z.number(),
  GEOCODE: z.number(),
  LEVEL_1: z.string(),
  LEVEL_2: z.string(),
  LEVEL_3: z.string(),
  NAME_STD: z.string(),
  SOURCE: z.string(),
  VERSION: z.number(),
  GEOCODE_1: z.number(),
  DEPTO: z.string(),
  PROVINCIA: z.string(),
  MUNICIPIO: z.string(),
  POB_2012: z.number(),
  POB_2024: z.number(),
  VIV_TOTAL: z.number(),
  VIV_OCUP: z.number(),
  VIV_BAJA: z.number(),
  PCT_VULN: z.number(),
  PCT_POBRE: z.number(),
  ID_ORIG: z.string(),
  DATAHORA: z.string(),
  SATELITE: z.string(),
  PAIS_1: z.string(),
  ESTADO: z.string(),
  MUNICIPIO_: z.string(),
  BIOMA: z.string(),
  DIASEMCHUV: z.number(),
  PRECIPITAC: z.number(),
  RISCOFOGO: z.number(),
  LATITUDE: z.number(),
  LONGITUDE: z.number(),
  FRP: z.number(),
  Shape_Leng: z.number(),
  Shape_Area: z.number(),
  AREA_KM2: z.number(),
  DENS_FOCOS: z.number(),
  NORM_FUEGO: z.number(),
  NORM_POB: z.number(),
  NORM_VULN: z.number(),
  IND_RIESGO: z.number(),
  NIV_RIESGO: riskLevelSchema,
  ES_PRIORITARIO: z.boolean().optional(),
  _bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  _centroid: z.tuple([z.number(), z.number()]),
});

export const municipalityListSchema = z.array(municipalityFeatureRecordSchema);

const geoPosTuple = z.tuple([z.number(), z.number()]);

export const nationalStatisticsSchema = z.object({
  totals: z.object({
    municipiosAnalizados: z.number(),
    municipiosPrioritarios: z.number(),
    focosNpp375Total: z.number(),
    focosNpp375EnMunicipios: z.number(),
    focosTodosTotal: z.number(),
    poblacion2024: z.number(),
    poblacion2012: z.number(),
    viviendasTotal: z.number(),
    viviendasOcupadas: z.number(),
    viviendasVulnerables: z.number(),
    pctVulnerabilidadPonderado: z.number(),
    pctVulnerabilidadPromedio: z.number(),
    pctPobrezaPromedio: z.number(),
    indRiesgoPromedio: z.number(),
    indRiesgoMaximo: z.number(),
    areaTotalKm2: z.number(),
    periodoFocos: z.string(),
  }),
  riskDistribution: z.array(
    z.object({
      nivel: riskLevelSchema,
      cantidad: z.number(),
    })
  ),
  byDepartment: z.array(
    z.object({
      departamento: z.string(),
      municipios: z.number(),
      prioritarios: z.number(),
      focosJoinCount: z.number(),
      pob2024: z.number(),
      pob2012: z.number(),
      vivTotal: z.number(),
      vivOcup: z.number(),
      vivBaja: z.number(),
      pctVulnPonderado: z.number(),
      pctVulnPromedio: z.number(),
      pctPobrePromedio: z.number(),
      indRiesgoPromedio: z.number(),
      indRiesgoMax: z.number(),
      areaKm2: z.number(),
      muyAlto: z.number(),
      alto: z.number(),
      medio: z.number(),
      bajo: z.number(),
    })
  ),
  temporalByMonth: z.array(
    z.object({
      mes: z.string(),
      npp375: z.number(),
      todos: z.number(),
    })
  ),
  satellitesTodos: z.array(
    z.object({
      satelite: z.string(),
      cantidad: z.number(),
    })
  ),
  rasterMetadata: z.object({
    imageUrl: z.string(),
    coordinates: z.tuple([geoPosTuple, geoPosTuple, geoPosTuple, geoPosTuple]),
    bounds: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    sourceWidth: z.number(),
    sourceHeight: z.number(),
    outputWidth: z.number(),
    outputHeight: z.number(),
    pixelSizeMeters: z.number(),
    minValue: z.number(),
    maxValue: z.number(),
    meanValue: z.number(),
    stdDev: z.number().optional(),
    sourceCrs: z.string(),
    targetCrs: z.string(),
  }),
  pmtiles: z.object({
    npp375: z.object({
      fileSizeMb: z.number(),
      tileCount: z.number(),
      pointZoom: z.number(),
    }),
    todos: z.object({
      fileSizeMb: z.number(),
      tileCount: z.number(),
      pointZoom: z.number(),
    }),
  }),
  methodology: z.object({
    densFocos: z.string(),
    normFuego: z.string(),
    normPob: z.string(),
    normVuln: z.string(),
    indRiesgo: z.string(),
    weights: z.object({
      fuego: z.number(),
      poblacion: z.number(),
      vulnerabilidad: z.number(),
    }),
    thresholds: z.array(
      z.object({
        nivel: riskLevelSchema,
        criterio: z.string(),
      })
    ),
  }),
});
