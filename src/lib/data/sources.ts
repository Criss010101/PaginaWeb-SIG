import { PROJECT_DATA_SOURCES } from "@/lib/data/paths";
import { dataSourceCatalogSchema } from "@/lib/validation/data-schemas";
import type { DataSourceMetadata } from "@/types/indicators";

/**
 * Devuelve el catálogo de fuentes de datos validado con Zod.
 */
export function getValidatedDataSources(): DataSourceMetadata[] {
  return dataSourceCatalogSchema.parse(PROJECT_DATA_SOURCES);
}
