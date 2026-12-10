import { promises as fs } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";

const ALLOWED_DATASETS: Record<string, string> = {
  "focos-2020-npp375": "focos-2020-npp375.pmtiles",
  "focos-2020-todos": "focos-2020-todos.pmtiles",
};

function resolveArchivePath(dataset: string): string | null {
  const filename = ALLOWED_DATASETS[dataset];
  if (!filename) return null;
  return path.join(process.cwd(), "public", "data", "hotspots", filename);
}

function buildEtag(size: number, mtimeMs: number): string {
  return `"pmt-${size}-${Math.trunc(mtimeMs)}"`;
}

export async function HEAD(
  _request: NextRequest,
  context: { params: Promise<{ dataset: string }> }
) {
  const { dataset } = await context.params;
  const filePath = resolveArchivePath(dataset);
  if (!filePath) {
    return new Response("Archivo PMTiles no permitido", { status: 404 });
  }

  const stat = await fs.stat(filePath);
  return new Response(null, {
    status: 200,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(stat.size),
      "Content-Type": "application/vnd.pmtiles",
      ETag: buildEtag(stat.size, stat.mtimeMs),
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export async function GET(request: NextRequest, context: { params: Promise<{ dataset: string }> }) {
  const { dataset } = await context.params;
  const filePath = resolveArchivePath(dataset);
  if (!filePath) {
    return new Response("Archivo PMTiles no encontrado", { status: 404 });
  }

  const stat = await fs.stat(filePath);
  const fileSize = stat.size;
  const etag = buildEtag(fileSize, stat.mtimeMs);
  const rangeHeader = request.headers.get("range");

  if (!rangeHeader) {
    const fullBuffer = await fs.readFile(filePath);
    return new Response(new Uint8Array(fullBuffer), {
      status: 200,
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Length": String(fileSize),
        "Content-Type": "application/vnd.pmtiles",
        ETag: etag,
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) {
    return new Response("Encabezado Range inválido", {
      status: 416,
      headers: { "Content-Range": `bytes */${fileSize}` },
    });
  }

  const start = Number.parseInt(match[1], 10);
  const requestedEnd = match[2] ? Number.parseInt(match[2], 10) : fileSize - 1;
  const end = Math.min(requestedEnd, fileSize - 1);

  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
    return new Response("Rango fuera de límites", {
      status: 416,
      headers: { "Content-Range": `bytes */${fileSize}` },
    });
  }

  const length = end - start + 1;
  const buffer = Buffer.alloc(length);
  const handle = await fs.open(filePath, "r");
  try {
    await handle.read(buffer, 0, length, start);
  } finally {
    await handle.close();
  }

  return new Response(new Uint8Array(buffer), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Content-Length": String(length),
      "Content-Type": "application/vnd.pmtiles",
      ETag: etag,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
