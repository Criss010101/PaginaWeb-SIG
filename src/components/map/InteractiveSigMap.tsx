"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Protocol } from "pmtiles";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { DATA_PATHS } from "@/lib/data/paths";
import { cn } from "@/lib/utils/cn";
import { formatNumberBo, RISK_LEVEL_ORDER, RISK_LEVEL_STYLES } from "@/lib/utils/risk";
import type {
  ChoroplethVariable,
  HotspotPointProperties,
  MapLayerVisibility,
  RasterHeatmapMetadata,
} from "@/types/geo";
import type { MunicipalityFeatureRecord } from "@/types/municipality";

interface InteractiveSigMapProps {
  municipalities: MunicipalityFeatureRecord[];
  rasterMetadata: RasterHeatmapMetadata;
}

const BOLIVIA_CENTER: [number, number] = [-63.55, -16.45];
const BOLIVIA_ZOOM = 4.9;
const BOLIVIA_BOUNDS: [[number, number], [number, number]] = [
  [-69.8, -23.0],
  [-57.3, -9.5],
];

let pmtilesProtocolRegistered = false;

function ensurePmtilesAndWorker() {
  maplibregl.setWorkerUrl("/workers/maplibre-gl-worker.js");
  if (pmtilesProtocolRegistered) return;
  const protocol = new Protocol();
  maplibregl.addProtocol("pmtiles", protocol.tile);
  pmtilesProtocolRegistered = true;
}

function buildFillColorExpression(
  variable: ChoroplethVariable
): maplibregl.ExpressionSpecification {
  switch (variable) {
    case "NIV_RIESGO":
      return [
        "match",
        ["get", "NIV_RIESGO"],
        "Muy alto",
        RISK_LEVEL_STYLES["Muy alto"].hex,
        "Alto",
        RISK_LEVEL_STYLES.Alto.hex,
        "Medio",
        RISK_LEVEL_STYLES.Medio.hex,
        "Bajo",
        RISK_LEVEL_STYLES.Bajo.hex,
        "#cbd5e1",
      ];
    case "IND_RIESGO":
      return [
        "interpolate",
        ["linear"],
        ["coalesce", ["get", "IND_RIESGO"], 0],
        0,
        "#ecfdf5",
        8.58,
        "#6ee7b7",
        16.19,
        "#facc15",
        27.96,
        "#f97316",
        45,
        "#b91c1c",
      ];
    case "DENS_FOCOS":
      return [
        "interpolate",
        ["linear"],
        ["coalesce", ["get", "DENS_FOCOS"], 0],
        0,
        "#f8fafc",
        0.05,
        "#fde68a",
        0.2,
        "#fb923c",
        0.5,
        "#ef4444",
        0.95,
        "#7f1d1d",
      ];
    case "PCT_VULN":
      return [
        "interpolate",
        ["linear"],
        ["coalesce", ["get", "PCT_VULN"], 0],
        0,
        "#eff6ff",
        6,
        "#93c5fd",
        15,
        "#f59e0b",
        28,
        "#dc2626",
        43,
        "#7f1d1d",
      ];
    case "POB_2024":
      return [
        "interpolate",
        ["linear"],
        ["coalesce", ["get", "POB_2024"], 0],
        0,
        "#f0fdfa",
        15000,
        "#99f6e4",
        60000,
        "#2dd4bf",
        250000,
        "#0f766e",
        1611000,
        "#134e4a",
      ];
    case "PCT_POBRE":
      return [
        "interpolate",
        ["linear"],
        ["coalesce", ["get", "PCT_POBRE"], 0],
        0,
        "#f0fdf4",
        30,
        "#fde047",
        55,
        "#fb923c",
        80,
        "#dc2626",
        100,
        "#7f1d1d",
      ];
  }
}

const VARIABLE_LABELS: Record<ChoroplethVariable, { title: string; unit: string }> = {
  NIV_RIESGO: { title: "Nivel de riesgo (original)", unit: "categoría" },
  IND_RIESGO: { title: "Índice de riesgo (IND_RIESGO)", unit: "pts (0–100)" },
  DENS_FOCOS: { title: "Densidad de focos (DENS_FOCOS)", unit: "focos/km²" },
  PCT_VULN: { title: "Vulnerabilidad habitacional (PCT_VULN)", unit: "%" },
  POB_2024: { title: "Población censal (POB_2024)", unit: "habitantes" },
  PCT_POBRE: { title: "Pobreza NBI (PCT_POBRE)", unit: "%" },
};

export function InteractiveSigMap({ municipalities, rasterMetadata }: InteractiveSigMapProps) {
  const searchParams = useSearchParams();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(BOLIVIA_ZOOM);
  const [showBasemap, setShowBasemap] = useState<boolean>(true);
  const [choroplethVar, setChoroplethVar] = useState<ChoroplethVariable>("NIV_RIESGO");
  const [rasterOpacity, setRasterOpacity] = useState<number>(0.78);
  const [muniSearch, setMuniSearch] = useState<string>("");
  const [searchHighlightIdx, setSearchHighlightIdx] = useState<number>(-1);
  const [showAllAttributes, setShowAllAttributes] = useState<boolean>(false);

  const [layers, setLayers] = useState<MapLayerVisibility>({
    municipiosRiesgo: true,
    municipiosPrioritarios: true,
    focosNpp375: true,
    focosTodos: false,
    rasterHeatmap: false,
    dynamicHeatmap: false,
  });

  const initialGeocodeParam = searchParams.get("municipio");
  const [selectedMunicipality, setSelectedMunicipality] =
    useState<MunicipalityFeatureRecord | null>(() => {
      if (!initialGeocodeParam) return null;
      const code = Number.parseInt(initialGeocodeParam, 10);
      return municipalities.find((item) => item.GEOCODE === code) ?? null;
    });
  const [selectedHotspot, setSelectedHotspot] = useState<{
    source: "Focos_2020_NPP375" | "Focos_2020_Todos";
    props: HotspotPointProperties;
  } | null>(null);

  const muniByGeocode = useMemo(() => {
    const m = new Map<number, MunicipalityFeatureRecord>();
    for (const item of municipalities) {
      m.set(item.GEOCODE, item);
    }
    return m;
  }, [municipalities]);

  const filteredSearchOptions = useMemo(() => {
    const q = muniSearch.trim().toLowerCase();
    if (!q) return [];
    return municipalities
      .filter(
        (m) =>
          m.MUNICIPIO.toLowerCase().includes(q) ||
          m.DEPTO.toLowerCase().includes(q) ||
          String(m.GEOCODE).includes(q)
      )
      .slice(0, 8);
  }, [municipalities, muniSearch]);

  const focusMunicipality = useCallback((m: MunicipalityFeatureRecord) => {
    setSelectedMunicipality(m);
    setSelectedHotspot(null);
    setShowAllAttributes(false);
    const map = mapRef.current;
    if (!map) return;
    const [west, south, east, north] = m._bbox;
    map.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      { padding: 56, maxZoom: 10.5, duration: 750 }
    );
  }, []);

  // Inicializa MapLibre GL JS una única vez
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const container = mapContainerRef.current;
    ensurePmtilesAndWorker();

    const origin = window.location.origin;
    const nppUrl = `pmtiles://${origin}${DATA_PATHS.focosNpp375PmtilesUrl}`;
    const todosUrl = `pmtiles://${origin}${DATA_PATHS.focosTodosPmtilesUrl}`;

    const style: maplibregl.StyleSpecification = {
      version: 8,
      glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
      sources: {
        cartoLight: {
          type: "raster",
          tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          attribution: "© OpenStreetMap contributors",
        },
        municipiosRiesgo: {
          type: "geojson",
          data: DATA_PATHS.municipiosRiesgoGeoJson,
        },
        municipiosPrioritarios: {
          type: "geojson",
          data: DATA_PATHS.municipiosPrioritariosGeoJson,
        },
        heatmapRaster: {
          type: "image",
          url: rasterMetadata.imageUrl,
          coordinates: rasterMetadata.coordinates,
        },
        focosNpp375: {
          type: "vector",
          url: nppUrl,
          minzoom: 4,
          maxzoom: 9,
        },
        focosTodos: {
          type: "vector",
          url: todosUrl,
          minzoom: 4,
          maxzoom: 10,
        },
      },
      layers: [
        {
          id: "background-neutral",
          type: "background",
          paint: { "background-color": "#f1f5f9" },
        },
        {
          id: "basemap-carto",
          type: "raster",
          source: "cartoLight",
          layout: { visibility: "visible" },
          paint: {
            "raster-opacity": 0.72,
            "raster-saturation": -0.75,
            "raster-brightness-min": 0.12,
          },
        },
        {
          id: "municipios-fill",
          type: "fill",
          source: "municipiosRiesgo",
          layout: { visibility: "visible" },
          paint: {
            "fill-color": buildFillColorExpression("NIV_RIESGO"),
            "fill-opacity": 0.56,
          },
        },
        {
          id: "heatmap-raster-layer",
          type: "raster",
          source: "heatmapRaster",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": 0.78,
            "raster-resampling": "linear",
          },
        },
        {
          id: "dynamic-heatmap-clusters",
          type: "heatmap",
          source: "focosNpp375",
          "source-layer": "clusters",
          maxzoom: 9,
          layout: { visibility: "none" },
          paint: {
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "point_count"], 1],
              1,
              0.2,
              50,
              0.6,
              300,
              1,
            ],
            "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 4, 0.8, 9, 1.8],
            "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 4, 18, 9, 28],
            "heatmap-opacity": 0.78,
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(0,0,0,0)",
              0.2,
              "rgba(254, 240, 138, 0.75)",
              0.45,
              "rgba(251, 146, 60, 0.85)",
              0.7,
              "rgba(239, 68, 68, 0.9)",
              1,
              "rgba(127, 29, 29, 0.95)",
            ],
          },
        },
        {
          id: "dynamic-heatmap-points",
          type: "heatmap",
          source: "focosNpp375",
          "source-layer": "points",
          minzoom: 9,
          layout: { visibility: "none" },
          paint: {
            "heatmap-weight": 1,
            "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 9, 0.8, 13, 1.8],
            "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 9, 14, 13, 24],
            "heatmap-opacity": 0.78,
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(0,0,0,0)",
              0.2,
              "rgba(254, 240, 138, 0.75)",
              0.45,
              "rgba(251, 146, 60, 0.85)",
              0.7,
              "rgba(239, 68, 68, 0.9)",
              1,
              "rgba(127, 29, 29, 0.95)",
            ],
          },
        },
        {
          id: "municipios-outline",
          type: "line",
          source: "municipiosRiesgo",
          layout: { visibility: "visible" },
          paint: {
            "line-color": "#334155",
            "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.5, 9, 1.3],
            "line-opacity": 0.7,
          },
        },
        {
          id: "municipios-prioritarios-fill",
          type: "fill",
          source: "municipiosPrioritarios",
          layout: { visibility: "visible" },
          paint: {
            "fill-color": "#0284c7",
            "fill-opacity": 0.14,
          },
        },
        {
          id: "municipios-prioritarios-outline",
          type: "line",
          source: "municipiosPrioritarios",
          layout: { visibility: "visible" },
          paint: {
            "line-color": "#0369a1",
            "line-width": ["interpolate", ["linear"], ["zoom"], 4, 2.0, 9, 3.2],
          },
        },
        {
          id: "municipio-selected-outline",
          type: "line",
          source: "municipiosRiesgo",
          filter: ["==", ["get", "GEOCODE"], -1],
          paint: {
            "line-color": "#0f172a",
            "line-width": 3.5,
          },
        },
        // Capa adicional: Todos los focos (549,042)
        {
          id: "focos-todos-clusters",
          type: "circle",
          source: "focosTodos",
          "source-layer": "clusters",
          maxzoom: 10,
          layout: { visibility: "none" },
          paint: {
            "circle-color": "#7c3aed",
            "circle-opacity": 0.72,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1,
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["get", "point_count"],
              1,
              4,
              25,
              8,
              150,
              13,
              1000,
              19,
            ],
          },
        },
        {
          id: "focos-todos-cluster-labels",
          type: "symbol",
          source: "focosTodos",
          "source-layer": "clusters",
          maxzoom: 10,
          layout: {
            visibility: "none",
            "text-field": ["to-string", ["get", "point_count"]],
            "text-font": ["Open Sans Semibold"],
            "text-size": 10,
            "text-allow-overlap": false,
          },
          paint: {
            "text-color": "#ffffff",
          },
          filter: [">=", ["get", "point_count"], 15],
        },
        {
          id: "focos-todos-points",
          type: "circle",
          source: "focosTodos",
          "source-layer": "points",
          minzoom: 10,
          layout: { visibility: "none" },
          paint: {
            "circle-color": "#7c3aed",
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 3, 14, 5.5],
            "circle-opacity": 0.8,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 0.8,
          },
        },
        // Capa principal: Focos NPP375 (174,835)
        {
          id: "focos-npp375-clusters",
          type: "circle",
          source: "focosNpp375",
          "source-layer": "clusters",
          maxzoom: 9,
          layout: { visibility: "visible" },
          paint: {
            "circle-color": "#ea580c",
            "circle-opacity": 0.78,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1,
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["get", "point_count"],
              1,
              4,
              20,
              8,
              100,
              13,
              600,
              18,
            ],
          },
        },
        {
          id: "focos-npp375-cluster-labels",
          type: "symbol",
          source: "focosNpp375",
          "source-layer": "clusters",
          maxzoom: 9,
          layout: {
            visibility: "visible",
            "text-field": ["to-string", ["get", "point_count"]],
            "text-font": ["Open Sans Semibold"],
            "text-size": 10,
            "text-allow-overlap": false,
          },
          paint: {
            "text-color": "#ffffff",
          },
          filter: [">=", ["get", "point_count"], 10],
        },
        {
          id: "focos-npp375-points",
          type: "circle",
          source: "focosNpp375",
          "source-layer": "points",
          minzoom: 9,
          layout: { visibility: "visible" },
          paint: {
            "circle-color": "#ea580c",
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 3.2, 14, 6],
            "circle-opacity": 0.86,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 0.8,
          },
        },
      ],
    };

    const map = new maplibregl.Map({
      container,
      style,
      center: BOLIVIA_CENTER,
      zoom: BOLIVIA_ZOOM,
      maxBounds: [
        [-75, -26],
        [-52, -6],
      ],
    });

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");

    // Ajusta el lienzo cuando la tarjeta cambia de altura con el layout
    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    map.on("load", () => {
      setMapReady(true);
      setCurrentZoom(map.getZoom());
    });

    map.on("zoom", () => {
      setCurrentZoom(map.getZoom());
    });

    map.on("error", (ev: { error?: { message?: string } }) => {
      // Ignora fallos puntuales de tiles de mapa base externo; registra errores críticos
      const msg = ev?.error?.message ?? "";
      if (msg && !msg.includes("openstreetmap.org") && !msg.includes("demotiles.maplibre.org")) {
        setMapError(msg);
      }
    });

    const interactiveLayers = [
      "focos-npp375-points",
      "focos-todos-points",
      "focos-npp375-clusters",
      "focos-todos-clusters",
      "municipios-prioritarios-fill",
      "municipios-fill",
    ];

    map.on("mousemove", (e: maplibregl.MapMouseEvent) => {
      const activeIds = interactiveLayers.filter((id) => {
        const layer = map.getLayer(id);
        return layer && map.getLayoutProperty(id, "visibility") !== "none";
      });
      const hits = map.queryRenderedFeatures(e.point, { layers: activeIds });
      map.getCanvas().style.cursor = hits.length > 0 ? "pointer" : "";
    });

    map.on("click", (e: maplibregl.MapMouseEvent) => {
      // 1. Prioridad a puntos individuales de focos si están visibles
      const visiblePointLayers = ["focos-npp375-points", "focos-todos-points"].filter(
        (id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"
      );
      if (visiblePointLayers.length > 0) {
        const pointHits = map.queryRenderedFeatures(e.point, { layers: visiblePointLayers });
        if (pointHits.length > 0) {
          const hit = pointHits[0];
          const props = hit.properties as unknown as HotspotPointProperties;
          const isNpp = hit.layer.id === "focos-npp375-points";
          setSelectedHotspot({
            source: isNpp ? "Focos_2020_NPP375" : "Focos_2020_Todos",
            props,
          });
          setSelectedMunicipality(null);

          popupRef.current?.remove();
          popupRef.current = new maplibregl.Popup({ maxWidth: "280px" })
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0f172a">
                <strong>Foco ${props.SATELITE || ""}</strong><br/>
                <span>Fecha: ${props.DATAHORA || "—"}</span><br/>
                <span>Depto/Muni (foco): ${props.ESTADO || "—"} / ${props.MUNICIPIO || "—"}</span><br/>
                <span>FRP: ${props.FRP ?? "No disponible"} · Riesgo fuego: ${props.RISCOFOGO ?? "—"}</span>
              </div>`
            )
            .addTo(map);
          return;
        }
      }

      // 2. Clusters de focos -> acercar para ver puntos individuales
      const visibleClusterLayers = ["focos-npp375-clusters", "focos-todos-clusters"].filter(
        (id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"
      );
      if (visibleClusterLayers.length > 0) {
        const clusterHits = map.queryRenderedFeatures(e.point, { layers: visibleClusterLayers });
        if (clusterHits.length > 0) {
          const isTodos = clusterHits[0].layer.id === "focos-todos-clusters";
          const targetZoom = Math.max(map.getZoom() + 2.2, isTodos ? 10.3 : 9.4);
          map.flyTo({ center: e.lngLat, zoom: targetZoom, duration: 600 });
          return;
        }
      }

      // 3. Polígonos municipales (prioritarios o riesgo)
      const visiblePolyLayers = ["municipios-prioritarios-fill", "municipios-fill"].filter(
        (id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"
      );
      if (visiblePolyLayers.length > 0) {
        const polyHits = map.queryRenderedFeatures(e.point, { layers: visiblePolyLayers });
        if (polyHits.length > 0) {
          const geocode = Number(polyHits[0].properties?.GEOCODE);
          const found = muniByGeocode.get(geocode);
          if (found) {
            setSelectedMunicipality(found);
            setSelectedHotspot(null);
            setShowAllAttributes(false);
            popupRef.current?.remove();
            popupRef.current = new maplibregl.Popup({ maxWidth: "260px" })
              .setLngLat(e.lngLat)
              .setHTML(
                `<div style="font-family:system-ui,sans-serif;font-size:12px;color:#0f172a">
                  <strong>${found.MUNICIPIO}</strong> (${found.DEPTO})<br/>
                  <span>Nivel: <strong>${found.NIV_RIESGO}</strong> · Índice: ${found.IND_RIESGO.toFixed(2)}</span><br/>
                  <span>Focos NPP-375: ${found.Join_Count.toLocaleString("es-BO")}</span><br/>
                  <span>Población 2024: ${Math.round(found.POB_2024).toLocaleString("es-BO")}</span>
                </div>`
              )
              .addTo(map);
          }
        }
      }
    });

    return () => {
      resizeObserver.disconnect();
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [muniByGeocode, rasterMetadata]);

  // Ajusta la vista del mapa cuando hay ?municipio=GEOCODE en la URL
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const param = searchParams.get("municipio");
    if (!param) return;
    const geocode = Number.parseInt(param, 10);
    const found = muniByGeocode.get(geocode);
    if (found) {
      const [west, south, east, north] = found._bbox;
      map.fitBounds(
        [
          [west, south],
          [east, north],
        ],
        { padding: 56, maxZoom: 10.5, duration: 750 }
      );
    }
  }, [mapReady, searchParams, muniByGeocode]);

  // Sincroniza visibilidad de capas independientes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const setVis = (layerId: string, visible: boolean) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, "visibility", visible ? "visible" : "none");
      }
    };

    setVis("basemap-carto", showBasemap);
    setVis("municipios-fill", layers.municipiosRiesgo);
    setVis("municipios-outline", layers.municipiosRiesgo);
    setVis("municipios-prioritarios-fill", layers.municipiosPrioritarios);
    setVis("municipios-prioritarios-outline", layers.municipiosPrioritarios);
    setVis("focos-npp375-clusters", layers.focosNpp375);
    setVis("focos-npp375-cluster-labels", layers.focosNpp375);
    setVis("focos-npp375-points", layers.focosNpp375);
    setVis("focos-todos-clusters", layers.focosTodos);
    setVis("focos-todos-cluster-labels", layers.focosTodos);
    setVis("focos-todos-points", layers.focosTodos);
    setVis("heatmap-raster-layer", layers.rasterHeatmap);
    setVis("dynamic-heatmap-clusters", layers.dynamicHeatmap);
    setVis("dynamic-heatmap-points", layers.dynamicHeatmap);
  }, [mapReady, layers, showBasemap]);

  // Sincroniza variable temática y opacidad raster
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer("municipios-fill")) {
      map.setPaintProperty(
        "municipios-fill",
        "fill-color",
        buildFillColorExpression(choroplethVar)
      );
    }
    if (map.getLayer("heatmap-raster-layer")) {
      map.setPaintProperty("heatmap-raster-layer", "raster-opacity", rasterOpacity);
    }
  }, [mapReady, choroplethVar, rasterOpacity]);

  // Sincroniza resaltado del municipio seleccionado
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer("municipio-selected-outline")) {
      map.setFilter("municipio-selected-outline", [
        "==",
        ["get", "GEOCODE"],
        selectedMunicipality ? selectedMunicipality.GEOCODE : -1,
      ]);
    }
  }, [mapReady, selectedMunicipality]);

  const toggleLayer = (key: keyof MapLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeLayerCount = Object.values(layers).filter(Boolean).length;

  const resetView = () => {
    mapRef.current?.fitBounds(BOLIVIA_BOUNDS, { padding: 24, duration: 650 });
  };

  return (
    <div className="view-stage mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
      {/* Barra superior */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/70">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
            Visor cartográfico SIG Bolivia
          </h1>
          <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-400">
            Activa o desactiva independientemente las 6 capas: municipios de riesgo, prioritarios,
            NPP-375, todos los focos, raster original y heatmap dinámico complementario.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Centrar Bolivia</span>
          </button>
          <span className="rounded-lg bg-slate-100 px-2.5 py-2 font-mono text-xs tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Zoom: {currentZoom.toFixed(1)}
          </span>
        </div>
      </div>

      {mapError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          Aviso de mapa: {mapError}
        </div>
      )}

      {/* Cuerpo principal: Controles | Mapa | Ficha */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Columna izquierda: Capas, búsqueda y leyenda */}
        <aside
          aria-label="Controles de capas y leyenda"
          className="flex flex-col gap-4 lg:col-span-3"
        >
          {/* Buscador rápido */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
            <label
              htmlFor="map-muni-search"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              Ir a municipio
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="map-muni-search"
                type="search"
                value={muniSearch}
                onChange={(e) => {
                  setMuniSearch(e.target.value);
                  setSearchHighlightIdx(-1);
                }}
                onKeyDown={(e) => {
                  if (filteredSearchOptions.length === 0) return;
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSearchHighlightIdx((prev) =>
                      prev < filteredSearchOptions.length - 1 ? prev + 1 : 0
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSearchHighlightIdx((prev) =>
                      prev > 0 ? prev - 1 : filteredSearchOptions.length - 1
                    );
                  } else if (e.key === "Enter" && searchHighlightIdx >= 0) {
                    e.preventDefault();
                    const picked = filteredSearchOptions[searchHighlightIdx];
                    if (picked) {
                      focusMunicipality(picked);
                      setMuniSearch("");
                      setSearchHighlightIdx(-1);
                    }
                  } else if (e.key === "Escape") {
                    setMuniSearch("");
                    setSearchHighlightIdx(-1);
                  }
                }}
                placeholder="Nombre, depto o GEOCODE..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            {filteredSearchOptions.length > 0 && (
              <ul className="panel-enter mt-2 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950">
                {filteredSearchOptions.map((m, idx) => (
                  <li key={m.GEOCODE}>
                    <button
                      type="button"
                      onClick={() => {
                        focusMunicipality(m);
                        setMuniSearch("");
                        setSearchHighlightIdx(-1);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/50",
                        searchHighlightIdx === idx && "bg-emerald-50 dark:bg-emerald-950/50"
                      )}
                    >
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {m.MUNICIPIO} ({m.DEPTO})
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{m.GEOCODE}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Capas independientes */}
          <div className="rounded-xl border border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mb-3 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-2">
                <Layers
                  className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Capas cartográficas (6)</span>
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                {activeLayerCount}/6
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-950/50",
                  layers.municipiosRiesgo
                    ? "border-emerald-300/80 bg-emerald-50/30 dark:border-emerald-800/70 dark:bg-emerald-950/20"
                    : "border-slate-200 dark:border-slate-800"
                )}
              >
                <input
                  type="checkbox"
                  checked={layers.municipiosRiesgo}
                  onChange={() => toggleLayer("municipiosRiesgo")}
                  className="mt-0.5 accent-emerald-700"
                />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">
                    1. Municipios de riesgo
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    343 polígonos · 46 atributos originales
                  </span>
                </span>
              </label>

              {layers.municipiosRiesgo && (
                <div className="pl-2">
                  <label
                    htmlFor="choropleth-select"
                    className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    Variable temática:
                  </label>
                  <select
                    id="choropleth-select"
                    value={choroplethVar}
                    onChange={(e) => setChoroplethVar(e.target.value as ChoroplethVariable)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {Object.entries(VARIABLE_LABELS).map(([val, meta]) => (
                      <option key={val} value={val}>
                        {meta.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950/50">
                <input
                  type="checkbox"
                  checked={layers.municipiosPrioritarios}
                  onChange={() => toggleLayer("municipiosPrioritarios")}
                  className="mt-0.5 accent-sky-700"
                />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">
                    2. Municipios prioritarios
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    9 municipios independientes (contorno azul)
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950/50">
                <input
                  type="checkbox"
                  checked={layers.focosNpp375}
                  onChange={() => toggleLayer("focosNpp375")}
                  className="mt-0.5 accent-orange-600"
                />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">
                    3. Focos NPP-375 (principal)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    174.835 puntos · clusters &lt; z9, puntos ≥ z9
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950/50">
                <input
                  type="checkbox"
                  checked={layers.focosTodos}
                  onChange={() => toggleLayer("focosTodos")}
                  className="mt-0.5 accent-violet-600"
                />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">
                    4. Todos los focos (14 satélites)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    549.042 puntos · clusters &lt; z10, puntos ≥ z10
                  </span>
                </span>
              </label>

              <div className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={layers.rasterHeatmap}
                    onChange={() => toggleLayer("rasterHeatmap")}
                    className="mt-0.5 accent-red-700"
                  />
                  <span>
                    <span className="block font-semibold text-slate-900 dark:text-slate-100">
                      5. Raster Heatmap original
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Heatmap_Bolivia1.tif (Albers SAD69 → Web)
                    </span>
                  </span>
                </label>
                {layers.rasterHeatmap && (
                  <div className="mt-2 pl-6">
                    <label
                      htmlFor="raster-opacity"
                      className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400"
                    >
                      <span>Opacidad raster</span>
                      <span className="font-mono">{Math.round(rasterOpacity * 100)}%</span>
                    </label>
                    <input
                      id="raster-opacity"
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={rasterOpacity}
                      onChange={(e) => setRasterOpacity(Number(e.target.value))}
                      className="mt-1 w-full accent-red-700"
                    />
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950/50">
                <input
                  type="checkbox"
                  checked={layers.dynamicHeatmap}
                  onChange={() => toggleLayer("dynamicHeatmap")}
                  className="mt-0.5 accent-amber-600"
                />
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">
                    6. Heatmap dinámico adicional
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Capa complementaria desde puntos NPP-375
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-200 px-2.5 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <span>Mapa base claro (OSM)</span>
                <input
                  type="checkbox"
                  checked={showBasemap}
                  onChange={() => setShowBasemap((v) => !v)}
                  className="accent-slate-700"
                />
              </label>
            </div>
          </div>

          {/* Leyenda */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
            <h2 className="mb-2.5 font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Leyenda activa
            </h2>

            {layers.municipiosRiesgo && (
              <div className="mb-3 space-y-1.5">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {VARIABLE_LABELS[choroplethVar].title}
                </p>
                {choroplethVar === "NIV_RIESGO" ? (
                  <ul className="space-y-1">
                    {RISK_LEVEL_ORDER.map((lvl) => (
                      <li key={lvl} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-xs border border-black/15"
                            style={{ backgroundColor: RISK_LEVEL_STYLES[lvl].hex }}
                            aria-hidden="true"
                          />
                          <span>{lvl}</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {RISK_LEVEL_STYLES[lvl].description.replace("IND_RIESGO ", "")}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="space-y-1">
                    <div className="h-2.5 w-full rounded bg-gradient-to-r from-emerald-100 via-amber-400 to-red-800" />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Menor valor</span>
                      <span>Unidad: {VARIABLE_LABELS[choroplethVar].unit}</span>
                      <span>Mayor valor</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {layers.municipiosPrioritarios && (
              <div className="mb-2 flex items-center gap-2">
                <span className="h-3 w-3 rounded-xs border-2 border-sky-700 bg-sky-500/20" />
                <span>Contorno de 9 municipios prioritarios</span>
              </div>
            )}

            {layers.focosNpp375 && (
              <div className="mb-1.5 flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-white bg-orange-600 shadow-xs" />
                <span>
                  NPP-375 ({currentZoom >= 9 ? "puntos individuales" : "clusters agregados"})
                </span>
              </div>
            )}

            {layers.focosTodos && (
              <div className="mb-1.5 flex items-center gap-2">
                <span className="h-3 w-3 rounded-full border border-white bg-violet-600 shadow-xs" />
                <span>
                  Todos los satélites ({currentZoom >= 10 ? "puntos individuales" : "clusters"})
                </span>
              </div>
            )}

            {layers.rasterHeatmap && (
              <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  Raster Heatmap_Bolivia1.tif
                </p>
                <div className="h-2.5 w-full rounded bg-gradient-to-r from-yellow-200 via-orange-500 to-rose-900" />
                <div className="flex justify-between font-mono text-[10px] text-slate-500">
                  <span>{rasterMetadata.minValue.toFixed(2)}</span>
                  <span>densidad (1 km/px)</span>
                  <span>{rasterMetadata.maxValue.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Lienzo central MapLibre */}
        <section
          aria-label="Mapa interactivo de Bolivia"
          className="relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs lg:col-span-6 lg:min-h-[680px] dark:border-slate-800 dark:bg-slate-900"
        >
          <div ref={mapContainerRef} className="h-[540px] w-full lg:h-auto lg:flex-1" />

          {!mapReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 text-sm text-slate-700 dark:bg-slate-950/80 dark:text-slate-300">
              Cargando visor MapLibre GL JS y capas geográficas...
            </div>
          )}

          <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
            <div className="rounded-lg bg-white/90 px-3 py-1.5 text-[11px] text-slate-700 shadow-xs backdrop-blur dark:bg-slate-950/85 dark:text-slate-200">
              Haz clic en un municipio o acércate (zoom ≥ 9 / 10) para inspeccionar focos
              individuales.
            </div>
            {mapReady && (
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-medium text-slate-100 backdrop-blur dark:bg-slate-950/85">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    currentZoom >= 9 ? "bg-emerald-400" : "bg-amber-400"
                  )}
                  aria-hidden="true"
                />
                <span>
                  {currentZoom >= 9
                    ? "Inspección de focos individuales activa"
                    : "Vista agregada · Acércate a z ≥ 9 para focos"}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Columna derecha: Ficha del elemento seleccionado */}
        <aside
          aria-label="Panel de inspección y atributos"
          className="flex flex-col gap-4 lg:col-span-3"
        >
          {selectedHotspot ? (
            <div
              key={`hotspot-${selectedHotspot.props.ID_ORIG}`}
              className="panel-enter rounded-xl border border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-600" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Atributos del foco
                    </h2>
                    <p className="font-mono text-[11px] text-slate-500">{selectedHotspot.source}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHotspot(null)}
                  aria-label="Cerrar ficha de foco"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <dl className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {[
                  ["ID_ORIG", selectedHotspot.props.ID_ORIG],
                  ["DATAHORA", selectedHotspot.props.DATAHORA],
                  ["SATELITE", selectedHotspot.props.SATELITE],
                  ["PAIS", selectedHotspot.props.PAIS],
                  ["ESTADO", selectedHotspot.props.ESTADO],
                  ["MUNICIPIO", selectedHotspot.props.MUNICIPIO],
                  ["BIOMA", selectedHotspot.props.BIOMA || "No especificado"],
                  ["DIASEMCHUV", selectedHotspot.props.DIASEMCHUV ?? "No disponible"],
                  ["PRECIPITAC", selectedHotspot.props.PRECIPITAC ?? "No disponible"],
                  ["RISCOFOGO", selectedHotspot.props.RISCOFOGO ?? "No disponible"],
                  ["FRP", selectedHotspot.props.FRP ?? "No disponible"],
                  ["LATITUDE", selectedHotspot.props.LATITUDE],
                  ["LONGITUDE", selectedHotspot.props.LONGITUDE],
                ].map(([k, v]) => (
                  <div key={String(k)} className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="font-mono text-[11px] text-slate-500">{k}</dt>
                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                      {String(v)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : selectedMunicipality ? (
            <div
              key={`muni-${selectedMunicipality.GEOCODE}`}
              className="panel-enter rounded-xl border border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <RiskBadge level={selectedMunicipality.NIV_RIESGO} />
                    {selectedMunicipality.ES_PRIORITARIO && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                        <Star className="h-3 w-3" aria-hidden="true" />
                        Prioritario
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selectedMunicipality.MUNICIPIO}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedMunicipality.DEPTO} · Prov. {selectedMunicipality.PROVINCIA} · GEOCODE{" "}
                    {selectedMunicipality.GEOCODE}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedMunicipality(null)}
                  aria-label="Cerrar ficha municipal"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950/60">
                <div>
                  <dt className="text-slate-500">Índice de riesgo</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatNumberBo(selectedMunicipality.IND_RIESGO, 2)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Focos NPP-375</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatNumberBo(selectedMunicipality.Join_Count)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Densidad focos</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {formatNumberBo(selectedMunicipality.DENS_FOCOS, 4)} /km²
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Área municipal</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {formatNumberBo(selectedMunicipality.AREA_KM2, 1)} km²
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Población 2024</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {formatNumberBo(Math.round(selectedMunicipality.POB_2024))}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Población 2012</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {formatNumberBo(Math.round(selectedMunicipality.POB_2012))}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Vuln. habitacional</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {formatNumberBo(selectedMunicipality.PCT_VULN, 2)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Pobreza NBI</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200">
                    {formatNumberBo(selectedMunicipality.PCT_POBRE, 2)}%
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-col gap-2">
                <Link
                  href={`/municipios/${selectedMunicipality.GEOCODE}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <span>Abrir ficha municipal completa</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => setShowAllAttributes((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {showAllAttributes ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ocultar atributos shapefile</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ver todos los atributos originales</span>
                    </>
                  )}
                </button>
              </div>

              {showAllAttributes && (
                <dl className="mt-3 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 p-2 text-[11px] dark:divide-slate-800 dark:border-slate-800">
                  {Object.entries(selectedMunicipality)
                    .filter(([key]) => !key.startsWith("_"))
                    .map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-2 py-1">
                        <dt className="font-mono text-slate-500">{k}</dt>
                        <dd className="truncate text-right font-mono text-slate-900 dark:text-slate-100">
                          {String(v)}
                        </dd>
                      </div>
                    ))}
                </dl>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Panel de atributos SIG
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Selecciona cualquier municipio en el mapa (o usa el buscador de la izquierda) para
                ver sus indicadores, fórmula y atributos completos. Al hacer zoom ≥ 9 también puedes
                hacer clic sobre cualquier foco individual.
              </p>
              <div className="mt-4 flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>343 municipios · 9 prioritarios · 723.877 focos totales</span>
              </div>
            </div>
          )}

          {/* Lista rápida de los 9 prioritarios */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <span>Acceso rápido: 9 prioritarios</span>
            </h3>
            <ul className="space-y-1 text-xs">
              {municipalities
                .filter((m) => m.ES_PRIORITARIO)
                .sort((a, b) => b.IND_RIESGO - a.IND_RIESGO)
                .map((m) => (
                  <li key={m.GEOCODE}>
                    <button
                      type="button"
                      onClick={() => focusMunicipality(m)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition-colors",
                        selectedMunicipality?.GEOCODE === m.GEOCODE
                          ? "bg-sky-50 font-semibold text-sky-900 dark:bg-sky-950/60 dark:text-sky-200"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <span className="truncate">
                        {m.MUNICIPIO} <span className="text-slate-400">({m.DEPTO})</span>
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-[11px] text-slate-500">
                        {m.IND_RIESGO.toFixed(1)}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
