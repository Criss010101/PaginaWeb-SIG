import { promises as fs } from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";
import { municipalityListSchema, nationalStatisticsSchema } from "@/lib/validation/data-schemas";
import type { NationalStatistics } from "@/types/indicators";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

async function readPublicJson(relativePath: string): Promise<unknown> {
  const fullPath = path.join(process.cwd(), "public", relativePath);
  const raw = await fs.readFile(fullPath, "utf-8");
  return JSON.parse(raw);
}

export async function getNationalStatistics(): Promise<NationalStatistics> {
  "use cache";
  cacheLife("max");
  const json = await readPublicJson(path.join("data", "statistics", "resumen-nacional.json"));
  return nationalStatisticsSchema.parse(json);
}

export async function getAllMunicipalities(): Promise<MunicipalityFeatureRecord[]> {
  "use cache";
  cacheLife("max");
  const json = await readPublicJson(
    path.join("data", "municipalities", "municipios-indicadores.json")
  );
  return municipalityListSchema.parse(json);
}

export async function getPriorityMunicipalities(): Promise<MunicipalityFeatureRecord[]> {
  "use cache";
  cacheLife("max");
  const json = await readPublicJson(
    path.join("data", "municipalities", "municipios-prioritarios.json")
  );
  return municipalityListSchema.parse(json);
}

export async function getMunicipalityByGeocode(
  geocodeParam: string
): Promise<MunicipalityFeatureRecord | null> {
  const parsed = Number.parseInt(geocodeParam, 10);
  if (Number.isNaN(parsed)) return null;
  const all = await getAllMunicipalities();
  return all.find((item) => item.GEOCODE === parsed) ?? null;
}
