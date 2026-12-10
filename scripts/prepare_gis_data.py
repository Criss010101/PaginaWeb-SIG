"""
Prepara los archivos web optimizados en public/data/ a partir de los datos originales
almacenados en data/original/ sin modificar los archivos fuente.

Capas procesadas:
  1. data/original/Resultados_Finales/Municipios_Riesgo.shp (343 municipios, 46 campos)
  2. data/original/Resultados_Finales/Municipios_Prioritarios.shp (9 municipios, 46 campos)
  3. data/original/Focos/Focos_2020_NPP375.shp (174,835 puntos, 13 campos)
  4. data/original/Focos/Focos_2020_Todos.shp (549,042 puntos, 13 campos)
  5. data/original/Resultados_Finales/Heatmap_Bolivia1.tif (Albers SAD69 -> PNG Web Mercator)
"""

from __future__ import annotations

import gzip
import json
import math
import os
import struct
import time
from collections import Counter, defaultdict
from pathlib import Path

import mapbox_vector_tile as mvt
import numpy as np
import shapefile
from PIL import Image
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import write as pmtiles_write
from pyproj import CRS, Transformer
from shapely.geometry import mapping, shape
from shapely.validation import make_valid

ROOT = Path(__file__).resolve().parent.parent
ORIG_DIR = ROOT / "data" / "original"
OUT_DIR = ROOT / "public" / "data"

MUNI_DIR = OUT_DIR / "municipalities"
HOTSPOTS_DIR = OUT_DIR / "hotspots"
STATS_DIR = OUT_DIR / "statistics"
RASTER_DIR = OUT_DIR / "raster"

RISK_THRESHOLDS = {
    "bajoMax": 8.580565,
    "medioMax": 16.193408,
    "altoMax": 27.963912,
    "weights": {"fuego": 0.40, "poblacion": 0.35, "vulnerabilidad": 0.25},
    "normalizationCaps": {
        "densFocosMax": 0.934944,
        "pob2024Max": 1610982.0,
        "pctVulnMax": 42.715921,
    },
}


def ensure_dirs() -> None:
    for d in (MUNI_DIR, HOTSPOTS_DIR, STATS_DIR, RASTER_DIR):
        d.mkdir(parents=True, exist_ok=True)


def round_coords(obj, precision: int = 5):
    if isinstance(obj, (list, tuple)):
        if len(obj) == 2 and isinstance(obj[0], (int, float)) and isinstance(obj[1], (int, float)):
            return [round(float(obj[0]), precision), round(float(obj[1]), precision)]
        return [round_coords(item, precision) for item in obj]
    return obj


def clean_props(record_dict: dict) -> dict:
    cleaned = {}
    for k, v in record_dict.items():
        if isinstance(v, float):
            if math.isnan(v) or math.isinf(v):
                cleaned[k] = None
            else:
                cleaned[k] = round(v, 10)
        elif isinstance(v, str):
            cleaned[k] = v.strip()
        else:
            cleaned[k] = v
    return cleaned


def export_municipality_layer(
    shp_path: Path,
    geojson_out: Path,
    json_out: Path,
    simplify_tolerance: float,
    priority_geocodes: set[int] | None = None,
) -> list[dict]:
    reader = shapefile.Reader(str(shp_path), encoding="utf-8")
    features = []
    rows_json = []

    for sr in reader.iterShapeRecords():
        props = clean_props(sr.record.as_dict())
        geom_raw = shape(sr.shape.__geo_interface__)
        if not geom_raw.is_valid:
            geom_raw = make_valid(geom_raw)

        minx, miny, maxx, maxy = geom_raw.bounds
        centroid_pt = geom_raw.representative_point()

        geom_simple = geom_raw.simplify(simplify_tolerance, preserve_topology=True)
        if not geom_simple.is_valid or geom_simple.is_empty:
            geom_simple = geom_raw
        geom_dict = mapping(geom_simple)
        geom_dict["coordinates"] = round_coords(geom_dict["coordinates"], 5)

        if priority_geocodes is not None:
            props["ES_PRIORITARIO"] = int(props["GEOCODE"]) in priority_geocodes

        features.append(
            {
                "type": "Feature",
                "id": int(props["GEOCODE"]),
                "properties": props,
                "geometry": geom_dict,
            }
        )

        row_item = dict(props)
        row_item["_bbox"] = [round(minx, 5), round(miny, 5), round(maxx, 5), round(maxy, 5)]
        row_item["_centroid"] = [round(centroid_pt.x, 5), round(centroid_pt.y, 5)]
        rows_json.append(row_item)

    geojson = {"type": "FeatureCollection", "features": features}
    with open(geojson_out, "w", encoding="utf-8") as f:
        json.dump(geojson, f, ensure_ascii=False, separators=(",", ":"))

    with open(json_out, "w", encoding="utf-8") as f:
        json.dump(rows_json, f, ensure_ascii=False, separators=(",", ":"))

    print(
        f"[OK] {shp_path.name}: {len(features)} features -> "
        f"{geojson_out.name} ({geojson_out.stat().st_size / 1024:.1f} KB), "
        f"{json_out.name} ({json_out.stat().st_size / 1024:.1f} KB)"
    )
    return rows_json


def read_tiff_float32_and_tags(tif_path: Path):
    with open(tif_path, "rb") as f:
        endian = "<" if f.read(2) == b"II" else ">"
        _ = struct.unpack(endian + "H", f.read(2))[0]
        ifd_off = struct.unpack(endian + "I", f.read(4))[0]
        f.seek(ifd_off)
        num_tags = struct.unpack(endian + "H", f.read(2))[0]
        tags = {}
        for _ in range(num_tags):
            tag, ttype, count, val_off = struct.unpack(endian + "HHII", f.read(12))
            tags[tag] = (ttype, count, val_off)

        def read_tag_values(tag_id: int, fmt_char: str):
            _, cnt, voff = tags[tag_id]
            size_each = struct.calcsize(endian + fmt_char)
            total = cnt * size_each
            if total <= 4:
                raw_bytes = struct.pack(endian + "I", voff)[:total]
                return struct.unpack(endian + f"{cnt}{fmt_char}", raw_bytes)
            f.seek(voff)
            return struct.unpack(endian + f"{cnt}{fmt_char}", f.read(total))

        width = tags[256][2]
        height = tags[257][2]
        pixel_scale = read_tag_values(33550, "d")
        tiepoint = read_tag_values(33922, "d")

        f.seek(tags[34737][2])
        geo_ascii = f.read(tags[34737][1]).decode("ascii", errors="replace")
        f.seek(tags[42113][2])
        nodata_str = f.read(tags[42113][1]).rstrip(b"\x00").decode("ascii", errors="replace")
        nodata_val = float(nodata_str)

    img = Image.open(tif_path)
    arr = np.array(img, dtype=np.float32)
    esri_wkt = geo_ascii.split("ESRI PE String = ")[1].split("|")[0]
    return arr, width, height, pixel_scale, tiepoint, nodata_val, esri_wkt


def thermal_ramp_rgba(norm: np.ndarray, valid_mask: np.ndarray) -> np.ndarray:
    """
    Rampa térmica perceptual (amarillo cálido -> naranja -> rojo -> carmesí intenso)
    con canal alfa transparente para valores <= 0 o NoData.
    """
    stops = np.array([0.0, 0.15, 0.40, 0.70, 1.0], dtype=np.float32)
    r_vals = np.array([254.0, 254.0, 249.0, 220.0, 145.0], dtype=np.float32)
    g_vals = np.array([240.0, 195.0, 115.0, 38.0, 12.0], dtype=np.float32)
    b_vals = np.array([138.0, 75.0, 22.0, 38.0, 62.0], dtype=np.float32)

    clipped = np.clip(norm, 0.0, 1.0)
    # Realce suave (gamma 0.72) para destacar zonas de densidad media-alta sin saturar solo picos extremos
    eased = np.power(clipped, 0.72)

    r = np.interp(eased, stops, r_vals)
    g = np.interp(eased, stops, g_vals)
    b = np.interp(eased, stops, b_vals)
    alpha = np.where(valid_mask, np.clip(65.0 + 175.0 * eased, 0.0, 240.0), 0.0)

    rgba = np.stack([r, g, b, alpha], axis=-1).astype(np.uint8)
    return rgba


def export_heatmap_raster() -> dict:
    tif_path = ORIG_DIR / "Resultados_Finales" / "Heatmap_Bolivia1.tif"
    arr, src_w, src_h, pixel_scale, tiepoint, nodata_val, esri_wkt = read_tiff_float32_and_tags(
        tif_path
    )

    dx = float(pixel_scale[0])
    dy = float(pixel_scale[1])
    x0 = float(tiepoint[3])
    y0 = float(tiepoint[4])

    crs_albers = CRS.from_wkt(esri_wkt)
    to_3857 = Transformer.from_crs(crs_albers, "EPSG:3857", always_xy=True)
    to_4326 = Transformer.from_crs("EPSG:3857", "EPSG:4326", always_xy=True)
    from_3857_to_albers = Transformer.from_crs("EPSG:3857", crs_albers, always_xy=True)

    # Identificar envolvente válida (> 0) para recortar bordes transparentes innecesarios
    valid_src = (arr > 0.0) & (arr > nodata_val * 0.5) & np.isfinite(arr)
    ys_idx, xs_idx = np.where(valid_src)
    min_row, max_row = int(ys_idx.min()), int(ys_idx.max()) + 1
    min_col, max_col = int(xs_idx.min()), int(xs_idx.max()) + 1

    # Muestrear borde válido en Albers -> EPSG:3857 para definir bbox exacto en Web Mercator
    sample_cols = np.linspace(min_col, max_col, 80)
    sample_rows = np.linspace(min_row, max_row, 80)
    border_x = []
    border_y = []
    for c in sample_cols:
        for r in (min_row, max_row):
            border_x.append(x0 + c * dx)
            border_y.append(y0 - r * dy)
    for r in sample_rows:
        for c in (min_col, max_col):
            border_x.append(x0 + c * dx)
            border_y.append(y0 - r * dy)

    mx, my = to_3857.transform(border_x, border_y)
    min_mx, max_mx = float(min(mx)), float(max(mx))
    min_my, max_my = float(min(my)), float(max(my))

    # Resolución Web Mercator equivalente (~1000 m/px)
    dst_w = max(800, min(1600, int(round((max_mx - min_mx) / 1000.0))))
    dst_h = max(800, min(1800, int(round((max_my - min_my) / 1000.0))))

    grid_mx = np.linspace(min_mx + (max_mx - min_mx) / (2 * dst_w), max_mx - (max_mx - min_mx) / (2 * dst_w), dst_w)
    grid_my = np.linspace(max_my - (max_my - min_my) / (2 * dst_h), min_my + (max_my - min_my) / (2 * dst_h), dst_h)
    mesh_mx, mesh_my = np.meshgrid(grid_mx, grid_my)

    ax, ay = from_3857_to_albers.transform(mesh_mx, mesh_my)
    col_f = (ax - x0) / dx - 0.5
    row_f = (y0 - ay) / dy - 0.5

    c0 = np.floor(col_f).astype(np.int32)
    r0 = np.floor(row_f).astype(np.int32)
    dc = col_f - c0
    dr = row_f - r0

    in_bounds = (c0 >= 0) & (c0 + 1 < src_w) & (r0 >= 0) & (r0 + 1 < src_h)
    c0_safe = np.clip(c0, 0, src_w - 2)
    r0_safe = np.clip(r0, 0, src_h - 2)

    v00 = arr[r0_safe, c0_safe]
    v10 = arr[r0_safe, c0_safe + 1]
    v01 = arr[r0_safe + 1, c0_safe]
    v11 = arr[r0_safe + 1, c0_safe + 1]

    # Evitar interpolar contra NoData
    w00 = np.where((v00 > nodata_val * 0.5) & np.isfinite(v00), (1.0 - dc) * (1.0 - dr), 0.0)
    w10 = np.where((v10 > nodata_val * 0.5) & np.isfinite(v10), dc * (1.0 - dr), 0.0)
    w01 = np.where((v01 > nodata_val * 0.5) & np.isfinite(v01), (1.0 - dc) * dr, 0.0)
    w11 = np.where((v11 > nodata_val * 0.5) & np.isfinite(v11), dc * dr, 0.0)
    wsum = w00 + w10 + w01 + w11

    val_interp = np.where(
        (wsum > 0.0) & in_bounds,
        (
            np.where(w00 > 0, v00, 0.0) * w00
            + np.where(w10 > 0, v10, 0.0) * w10
            + np.where(w01 > 0, v01, 0.0) * w01
            + np.where(w11 > 0, v11, 0.0) * w11
        )
        / np.maximum(wsum, 1e-6),
        0.0,
    )

    max_val = float(arr[valid_src].max())
    min_val = float(arr[valid_src].min())
    mean_val = float(arr[arr > nodata_val * 0.5].mean())
    valid_out = val_interp > 0.02

    rgba = thermal_ramp_rgba(val_interp / max_val, valid_out)
    png_out = RASTER_DIR / "heatmap-bolivia.png"
    Image.fromarray(rgba, mode="RGBA").save(png_out, optimize=True)

    west, south = to_4326.transform(min_mx, min_my)
    east, north = to_4326.transform(max_mx, max_my)
    meta = {
        "imageUrl": "/data/raster/heatmap-bolivia.png",
        "coordinates": [
            [round(west, 6), round(north, 6)],
            [round(east, 6), round(north, 6)],
            [round(east, 6), round(south, 6)],
            [round(west, 6), round(south, 6)],
        ],
        "bounds": [round(west, 6), round(south, 6), round(east, 6), round(north, 6)],
        "sourceWidth": src_w,
        "sourceHeight": src_h,
        "outputWidth": dst_w,
        "outputHeight": dst_h,
        "pixelSizeMeters": int(dx),
        "minValue": round(min_val, 6),
        "maxValue": round(max_val, 6),
        "meanValue": round(mean_val, 6),
        "sourceCrs": "South_America_Albers_Equal_Area_Conic (D_South_American_1969)",
        "targetCrs": "EPSG:3857 -> coordenadas WGS84 (EPSG:4326)",
    }
    meta_out = RASTER_DIR / "heatmap-bolivia.json"
    with open(meta_out, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print(
        f"[OK] Heatmap_Bolivia1.tif -> {png_out.name} ({png_out.stat().st_size / 1024:.1f} KB, "
        f"{dst_w}x{dst_h}), bounds={meta['bounds']}, max={max_val:.4f}"
    )
    return meta


def lonlat_to_web_frac(lon: float, lat: float) -> tuple[float, float]:
    xf = (lon + 180.0) / 360.0
    lat_c = max(-85.05112878, min(85.05112878, lat))
    lat_rad = math.radians(lat_c)
    yf = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0
    return xf, yf


def build_hotspots_pmtiles_and_stats(
    shp_path: Path,
    pmtiles_out: Path,
    layer_label: str,
    point_zoom: int = 9,
) -> dict:
    t0 = time.perf_counter()
    reader = shapefile.Reader(str(shp_path), encoding="utf-8")
    total_records = len(reader)

    by_month: Counter[str] = Counter()
    by_sat: Counter[str] = Counter()
    by_estado: Counter[str] = Counter()
    min_date = "9999/99/99"
    max_date = "0000/00/00"
    min_lon, min_lat = 180.0, 90.0
    max_lon, max_lat = -180.0, -90.0

    # Estructuras en memoria para agrupar por tile
    cluster_zooms = list(range(4, point_zoom))
    # clusters[z][(tx, ty)][(gx, gy)] = [count, sum_px, sum_py, frp_sum, frp_cnt, max_risco]
    clusters = {z: defaultdict(lambda: defaultdict(lambda: [0, 0, 0, 0.0, 0, 0.0])) for z in cluster_zooms}
    point_tiles = defaultdict(list)

    n_pt = 1 << point_zoom
    grid_cells = 32  # 32x32 celdas por tile en zooms de cluster (128 px por celda)
    cell_size = 4096 // grid_cells

    for idx, sr in enumerate(reader.iterShapeRecords()):
        lon, lat = sr.shape.points[0]
        rec = sr.record.as_dict()

        if lon < min_lon:
            min_lon = lon
        if lon > max_lon:
            max_lon = lon
        if lat < min_lat:
            min_lat = lat
        if lat > max_lat:
            max_lat = lat

        datahora = (rec.get("DATAHORA") or "").strip()
        if datahora:
            day = datahora[:10]
            if day < min_date:
                min_date = day
            if day > max_date:
                max_date = day
            month_key = day[:7].replace("/", "-")
            by_month[month_key] += 1

        sat = (rec.get("SATELITE") or "Desconocido").strip()
        by_sat[sat] += 1
        estado = (rec.get("ESTADO") or "Sin departamento").strip()
        by_estado[estado] += 1

        frp_val = rec.get("FRP")
        risco_val = rec.get("RISCOFOGO")
        risco_num = float(risco_val) if isinstance(risco_val, (int, float)) and not math.isnan(risco_val) else 0.0
        has_frp = isinstance(frp_val, (int, float)) and not math.isnan(frp_val)

        xf, yf = lonlat_to_web_frac(lon, lat)

        # Clusters en zooms 4 .. point_zoom - 1
        for z in cluster_zooms:
            nz = 1 << z
            zxf = xf * nz
            zyf = yf * nz
            tx = int(math.floor(zxf))
            ty = int(math.floor(zyf))
            px = min(4095, max(0, int((zxf - tx) * 4096.0)))
            py = min(4095, max(0, int((zyf - ty) * 4096.0)))
            gx = px // cell_size
            gy = py // cell_size
            cell = clusters[z][(tx, ty)][(gx, gy)]
            cell[0] += 1
            cell[1] += px
            cell[2] += py
            if has_frp:
                cell[3] += float(frp_val)
                cell[4] += 1
            if risco_num > cell[5]:
                cell[5] = risco_num

        # Puntos individuales con TODOS los 13 atributos originales en point_zoom
        pxf = xf * n_pt
        pyf = yf * n_pt
        ptx = int(math.floor(pxf))
        pty = int(math.floor(pyf))
        ppx = min(4095, max(0, int(round((pxf - ptx) * 4096.0))))
        ppy = min(4095, max(0, int(round((pyf - pty) * 4096.0))))

        props = {}
        for k, v in rec.items():
            if v is None:
                continue
            if isinstance(v, float):
                if math.isnan(v) or math.isinf(v):
                    continue
                props[k] = round(v, 6)
            elif isinstance(v, str):
                props[k] = v.strip()
            else:
                props[k] = v

        point_tiles[(ptx, pty)].append(
            {
                "geometry": {"type": "Point", "coordinates": [ppx, ppy]},
                "properties": props,
            }
        )

    # Escribir archivo PMTiles ordenado por tileId Hilbert
    tiles_to_write = []
    for z in cluster_zooms:
        for (tx, ty), grid_map in clusters[z].items():
            feats = []
            for cell in grid_map.values():
                cnt, spx, spy, frp_s, frp_c, max_r = cell
                cx = min(4095, max(0, int(round(spx / cnt))))
                cy = min(4095, max(0, int(round(spy / cnt))))
                cprops = {
                    "point_count": cnt,
                    "max_riscofogo": round(max_r, 3),
                }
                if frp_c > 0:
                    cprops["avg_frp"] = round(frp_s / frp_c, 2)
                feats.append(
                    {
                        "geometry": {"type": "Point", "coordinates": [cx, cy]},
                        "properties": cprops,
                    }
                )
            raw_mvt = mvt.encode(
                [{"name": "clusters", "features": feats}],
                default_options={"y_coord_down": True, "extents": 4096},
            )
            gz = gzip.compress(raw_mvt, compresslevel=6, mtime=0)
            tiles_to_write.append((zxy_to_tileid(z, tx, ty), gz))

    max_point_tile_kb = 0.0
    for (tx, ty), feats in point_tiles.items():
        raw_mvt = mvt.encode(
            [{"name": "points", "features": feats}],
            default_options={"y_coord_down": True, "extents": 4096},
        )
        gz = gzip.compress(raw_mvt, compresslevel=6, mtime=0)
        kb = len(gz) / 1024.0
        if kb > max_point_tile_kb:
            max_point_tile_kb = kb
        tiles_to_write.append((zxy_to_tileid(point_zoom, tx, ty), gz))

    tiles_to_write.sort(key=lambda item: item[0])

    with pmtiles_write(str(pmtiles_out)) as writer:
        for tid, data in tiles_to_write:
            writer.write_tile(tid, data)

        header = {
            "tile_type": TileType.MVT,
            "tile_compression": Compression.GZIP,
            "min_zoom": cluster_zooms[0],
            "max_zoom": point_zoom,
            "min_lon_e7": int(round(min_lon * 1e7)),
            "min_lat_e7": int(round(min_lat * 1e7)),
            "max_lon_e7": int(round(max_lon * 1e7)),
            "max_lat_e7": int(round(max_lat * 1e7)),
            "center_zoom": 5,
            "center_lon_e7": int(round(((min_lon + max_lon) / 2.0) * 1e7)),
            "center_lat_e7": int(round(((min_lat + max_lat) / 2.0) * 1e7)),
        }
        metadata = {
            "name": layer_label,
            "description": f"{layer_label} ({total_records} registros originales WGS84)",
            "format": "pbf",
            "vector_layers": [
                {
                    "id": "clusters",
                    "description": "Agregación espacial por celda para zooms nacionales/departamentales",
                    "minzoom": cluster_zooms[0],
                    "maxzoom": cluster_zooms[-1],
                    "fields": {"point_count": "Number", "avg_frp": "Number", "max_riscofogo": "Number"},
                },
                {
                    "id": "points",
                    "description": "Registros puntuales originales con todos los atributos del shapefile",
                    "minzoom": point_zoom,
                    "maxzoom": point_zoom,
                    "fields": {
                        "ID_ORIG": "String",
                        "DATAHORA": "String",
                        "SATELITE": "String",
                        "PAIS": "String",
                        "ESTADO": "String",
                        "MUNICIPIO": "String",
                        "BIOMA": "String",
                        "DIASEMCHUV": "Number",
                        "PRECIPITAC": "Number",
                        "RISCOFOGO": "Number",
                        "LATITUDE": "Number",
                        "LONGITUDE": "Number",
                        "FRP": "Number",
                    },
                },
            ],
        }
        writer.finalize(header, metadata)

    elapsed = time.perf_counter() - t0
    size_mb = pmtiles_out.stat().st_size / (1024 * 1024)
    print(
        f"[OK] {shp_path.name} ({total_records} pts) -> {pmtiles_out.name} "
        f"({size_mb:.2f} MB, {len(tiles_to_write)} tiles, max_point_tile={max_point_tile_kb:.1f} KB, "
        f"point_zoom={point_zoom}) in {elapsed:.1f}s"
    )

    return {
        "totalRecords": total_records,
        "dateMin": min_date,
        "dateMax": max_date,
        "bounds": [round(min_lon, 5), round(min_lat, 5), round(max_lon, 5), round(max_lat, 5)],
        "pointZoom": point_zoom,
        "pmtilesSizeMb": round(size_mb, 2),
        "byMonth": [{"month": m, "count": by_month[m]} for m in sorted(by_month)],
        "bySatellite": [{"satellite": s, "count": c} for s, c in by_sat.most_common()],
        "byDepartmentField": [{"department": d, "count": c} for d, c in by_estado.most_common()],
    }


def build_national_statistics(
    muni_rows: list[dict],
    prio_rows: list[dict],
    npp_stats: dict,
    todos_stats: dict,
    raster_meta: dict,
) -> None:
    total_munis = len(muni_rows)
    total_prio = len(prio_rows)
    pob_2024 = int(round(sum(r["POB_2024"] for r in muni_rows)))
    pob_2012 = int(round(sum(r["POB_2012"] for r in muni_rows)))
    viv_total = int(round(sum(r["VIV_TOTAL"] for r in muni_rows)))
    viv_ocup = int(round(sum(r["VIV_OCUP"] for r in muni_rows)))
    viv_baja = int(round(sum(r["VIV_BAJA"] for r in muni_rows)))
    join_count_total = int(sum(r["Join_Count"] for r in muni_rows))
    area_km2_total = round(sum(r["AREA_KM2"] for r in muni_rows), 2)

    risk_order = ["Muy alto", "Alto", "Medio", "Bajo"]
    risk_counts = Counter(r["NIV_RIESGO"] for r in muni_rows)

    vuln_ponderada = round((viv_baja / viv_ocup) * 100.0, 2) if viv_ocup > 0 else None
    vuln_promedio_muni = round(sum(r["PCT_VULN"] for r in muni_rows) / total_munis, 2)
    pobreza_promedio_muni = round(sum(r["PCT_POBRE"] for r in muni_rows) / total_munis, 2)
    ind_riesgo_promedio = round(sum(r["IND_RIESGO"] for r in muni_rows) / total_munis, 2)

    by_depto_raw = defaultdict(list)
    for r in muni_rows:
        by_depto_raw[r["DEPTO"]].append(r)

    departments = []
    for depto, list_r in by_depto_raw.items():
        d_niv = Counter(x["NIV_RIESGO"] for x in list_r)
        d_viv_ocup = sum(x["VIV_OCUP"] for x in list_r)
        d_viv_baja = sum(x["VIV_BAJA"] for x in list_r)
        departments.append(
            {
                "departamento": depto,
                "municipios": len(list_r),
                "focosJoinCount": int(sum(x["Join_Count"] for x in list_r)),
                "pob2024": int(round(sum(x["POB_2024"] for x in list_r))),
                "pob2012": int(round(sum(x["POB_2012"] for x in list_r))),
                "vivTotal": int(round(sum(x["VIV_TOTAL"] for x in list_r))),
                "vivOcup": int(round(d_viv_ocup)),
                "vivBaja": int(round(d_viv_baja)),
                "pctVulnPonderado": round((d_viv_baja / d_viv_ocup) * 100.0, 2) if d_viv_ocup else 0.0,
                "pctPobrePromedio": round(sum(x["PCT_POBRE"] for x in list_r) / len(list_r), 2),
                "indRiesgoPromedio": round(sum(x["IND_RIESGO"] for x in list_r) / len(list_r), 2),
                "indRiesgoMax": round(max(x["IND_RIESGO"] for x in list_r), 2),
                "niveles": {k: int(d_niv.get(k, 0)) for k in risk_order},
            }
        )
    departments.sort(key=lambda d: d["focosJoinCount"], reverse=True)

    # Evolución mensual combinada de ambos datasets de focos
    npp_month_map = {item["month"]: item["count"] for item in npp_stats["byMonth"]}
    todos_month_map = {item["month"]: item["count"] for item in todos_stats["byMonth"]}
    all_months = sorted(set(npp_month_map) | set(todos_month_map))
    temporal = [
        {
            "month": m,
            "npp375": npp_month_map.get(m, 0),
            "todos": todos_month_map.get(m, 0),
        }
        for m in all_months
    ]

    top_risk = sorted(muni_rows, key=lambda r: r["IND_RIESGO"], reverse=True)[:15]
    top_hotspots = sorted(muni_rows, key=lambda r: r["Join_Count"], reverse=True)[:15]

    summary = {
        "generatedFrom": "Datos_Web_SIG_Bolivia.rar (copia original sin alterar)",
        "methodology": RISK_THRESHOLDS,
        "totals": {
            "municipiosAnalizados": total_munis,
            "municipiosPrioritarios": total_prio,
            "focosNpp375": npp_stats["totalRecords"],
            "focosTodos": todos_stats["totalRecords"],
            "focosAsignadosMunicipios": join_count_total,
            "poblacion2024": pob_2024,
            "poblacion2012": pob_2012,
            "viviendasTotal": viv_total,
            "viviendasOcupadas": viv_ocup,
            "viviendasVulnerables": viv_baja,
            "areaKm2Total": area_km2_total,
            "pctVulnerabilidadPonderado": vuln_ponderada,
            "pctVulnerabilidadPromedioMunicipal": vuln_promedio_muni,
            "pctPobrezaPromedioMunicipal": pobreza_promedio_muni,
            "indRiesgoPromedioMunicipal": ind_riesgo_promedio,
        },
        "riskLevels": [{"nivel": k, "count": int(risk_counts.get(k, 0))} for k in risk_order],
        "priorityMunicipalities": [
            {
                "geocode": int(r["GEOCODE"]),
                "municipio": r["MUNICIPIO"],
                "provincia": r["PROVINCIA"],
                "departamento": r["DEPTO"],
                "joinCount": int(r["Join_Count"]),
                "pob2024": int(round(r["POB_2024"])),
                "pctVuln": round(r["PCT_VULN"], 2),
                "pctPobre": round(r["PCT_POBRE"], 2),
                "densFocos": round(r["DENS_FOCOS"], 4),
                "indRiesgo": round(r["IND_RIESGO"], 2),
                "nivRiesgo": r["NIV_RIESGO"],
            }
            for r in sorted(prio_rows, key=lambda x: x["IND_RIESGO"], reverse=True)
        ],
        "departments": departments,
        "temporalByMonth": temporal,
        "hotspotsLayers": {
            "npp375": {
                "totalRecords": npp_stats["totalRecords"],
                "dateMin": npp_stats["dateMin"],
                "dateMax": npp_stats["dateMax"],
                "bounds": npp_stats["bounds"],
                "pointZoom": npp_stats["pointZoom"],
                "pmtilesSizeMb": npp_stats["pmtilesSizeMb"],
                "satellites": npp_stats["bySatellite"],
            },
            "todos": {
                "totalRecords": todos_stats["totalRecords"],
                "dateMin": todos_stats["dateMin"],
                "dateMax": todos_stats["dateMax"],
                "bounds": todos_stats["bounds"],
                "pointZoom": todos_stats["pointZoom"],
                "pmtilesSizeMb": todos_stats["pmtilesSizeMb"],
                "satellites": todos_stats["bySatellite"],
            },
        },
        "rasterHeatmap": raster_meta,
        "topByRiskIndex": [
            {
                "geocode": int(r["GEOCODE"]),
                "municipio": r["MUNICIPIO"],
                "departamento": r["DEPTO"],
                "indRiesgo": round(r["IND_RIESGO"], 2),
                "nivRiesgo": r["NIV_RIESGO"],
                "joinCount": int(r["Join_Count"]),
                "pob2024": int(round(r["POB_2024"])),
                "pctVuln": round(r["PCT_VULN"], 2),
            }
            for r in top_risk
        ],
        "topByHotspots": [
            {
                "geocode": int(r["GEOCODE"]),
                "municipio": r["MUNICIPIO"],
                "departamento": r["DEPTO"],
                "joinCount": int(r["Join_Count"]),
                "densFocos": round(r["DENS_FOCOS"], 4),
                "indRiesgo": round(r["IND_RIESGO"], 2),
                "nivRiesgo": r["NIV_RIESGO"],
            }
            for r in top_hotspots
        ],
    }

    stats_out = STATS_DIR / "resumen-nacional.json"
    with open(stats_out, "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)

    print(f"[OK] Estadísticas nacionales -> {stats_out.name} ({stats_out.stat().st_size / 1024:.1f} KB)")


def main() -> None:
    ensure_dirs()

    # 1. Capa independiente Municipios_Prioritarios (9 municipios, sin reconstruir desde otra)
    prio_rows = export_municipality_layer(
        shp_path=ORIG_DIR / "Resultados_Finales" / "Municipios_Prioritarios.shp",
        geojson_out=MUNI_DIR / "municipios-prioritarios.geojson",
        json_out=MUNI_DIR / "municipios-prioritarios.json",
        simplify_tolerance=0.001,
    )
    prio_geocodes = {int(r["GEOCODE"]) for r in prio_rows}

    # 2. Capa principal Municipios_Riesgo (343 municipios, 46 atributos originales conservados)
    muni_rows = export_municipality_layer(
        shp_path=ORIG_DIR / "Resultados_Finales" / "Municipios_Riesgo.shp",
        geojson_out=MUNI_DIR / "municipios-riesgo.geojson",
        json_out=MUNI_DIR / "municipios-indicadores.json",
        simplify_tolerance=0.0012,
        priority_geocodes=prio_geocodes,
    )

    # 3. Raster Heatmap_Bolivia1.tif reproyectado a PNG Web Mercator
    raster_meta = export_heatmap_raster()

    # 4. Focos_2020_NPP375 (174,835 puntos, layer principal)
    npp_stats = build_hotspots_pmtiles_and_stats(
        shp_path=ORIG_DIR / "Focos" / "Focos_2020_NPP375.shp",
        pmtiles_out=HOTSPOTS_DIR / "focos-2020-npp375.pmtiles",
        layer_label="Focos de calor 2020 — Satélite NPP-375",
        point_zoom=9,
    )

    # 5. Focos_2020_Todos (549,042 puntos, capa completa adicional)
    todos_stats = build_hotspots_pmtiles_and_stats(
        shp_path=ORIG_DIR / "Focos" / "Focos_2020_Todos.shp",
        pmtiles_out=HOTSPOTS_DIR / "focos-2020-todos.pmtiles",
        layer_label="Focos de calor 2020 — Todos los satélites",
        point_zoom=10,
    )

    # 6. Resumen estadístico nacional
    build_national_statistics(muni_rows, prio_rows, npp_stats, todos_stats, raster_meta)


if __name__ == "__main__":
    main()
