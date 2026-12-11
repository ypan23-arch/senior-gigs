import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker, LatLngBounds } from "leaflet";
import { getRoute, type RouteResult } from "../services/mapRouting";
import {
  auntieSuHome,
  directionsUrl,
  jobMapPoints,
  mapStyleUrl,
} from "../config/maps";
import { Icon } from "./components";
import { useI18n } from "./I18n";

export function JobMap({
  jobId,
  location,
  mode = "walk",
  showCredits = true,
}: {
  jobId: string;
  location: string;
  mode?: string;
  showCredits?: boolean;
}) {
  const { t, language } = useI18n();
  const container = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLElement[]>([]);
  const [status, setStatus] = useState("loading");
  const mapInstance = useRef<LeafletMap | null>(null);
  const viewBounds = useRef<LatLngBounds | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [routeError, setRouteError] = useState(false);
  const point = jobMapPoints[jobId];
  const homeLabel = t("住处"),
    workLabel = t("工作地点");
  useEffect(() => {
    if (labels.current[0]) labels.current[0].textContent = homeLabel;
    if (labels.current[1]) labels.current[1].textContent = workLabel;
  }, [homeLabel, workLabel]);
  const text = useRef([homeLabel, workLabel]);
  text.current = [homeLabel, workLabel];
  useEffect(() => {
    const node = container.current;
    if (!node || !point) return;
    let disposed = false,
      started = false,
      map: LeafletMap | undefined;
    let resize: ResizeObserver | undefined, timeout: number | undefined;
    const markers: Marker[] = [];
    const start = async () => {
      if (started) return;
      started = true;
      try {
        const [L, { maplibreGL }] = await Promise.all([
          import("leaflet"),
          import("@maplibre/maplibre-gl-leaflet"),
        ]);
        if (disposed) return;
        map = L.map(node, {
          zoomControl: false,
          attributionControl: false,
          dragging: false,
          touchZoom: false,
          doubleClickZoom: false,
          scrollWheelZoom: false,
          boxZoom: false,
          keyboard: false,
          zoomAnimation: false,
          fadeAnimation: false,
          markerZoomAnimation: false,
        });
        mapInstance.current = map;
        const bounds = L.latLngBounds([...auntieSuHome], [...point]);
        viewBounds.current = bounds;
        const fit = () => {
          if (map && node.clientWidth && node.clientHeight) {
            map.invalidateSize({ pan: false });
            map.fitBounds(viewBounds.current ?? bounds, {
              paddingTopLeft: [50, 32],
              paddingBottomRight: [50, 76],
              maxZoom: 16,
              animate: false,
            });
          }
        };
        fit();
        const basemap = maplibreGL({
          style: mapStyleUrl,
          attributionControl: false,
        }).addTo(map);
        const gl = basemap.getMaplibreMap();
        gl.once("load", () => {
          if (!disposed) {
            setStatus("ready");
            window.clearTimeout(timeout);
          }
        });
        gl.on("error", () => {
          if (!disposed && !gl.loaded()) setStatus("error");
        });
        timeout = window.setTimeout(() => {
          if (!disposed && !gl.loaded()) setStatus("error");
        }, 12000);
        [auntieSuHome, point].forEach((position, i) => {
          const el = document.createElement("span");
          el.className = `mapPin ${i ? "mapPinJob" : "mapPinHome"}`;
          const dot = document.createElement("span");
          dot.className = "mapPinDot";
          const label = document.createElement("span");
          label.className = "mapPinLabel";
          label.textContent = text.current[i];
          el.append(dot, label);
          labels.current[i] = label;
          markers.push(
            L.marker([...position], {
              interactive: false,
              keyboard: false,
              icon: L.divIcon({
                html: el,
                className: "mapMarker",
                iconSize: [24, 24],
                iconAnchor: [12, 12],
              }),
            }).addTo(map!),
          );
        });
        resize = new ResizeObserver(fit);
        resize.observe(node);
        setMapReady(true);
      } catch {
        if (!disposed) setStatus("error");
      }
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        void start();
      }
    });
    observer.observe(node);
    return () => {
      disposed = true;
      observer.disconnect();
      resize?.disconnect();
      window.clearTimeout(timeout);
      markers.forEach((m) => m.remove());
      map?.remove();
      mapInstance.current = null;
      labels.current = [];
    };
  }, [point]);
  useEffect(() => {
    const map = mapInstance.current;
    if (!mapReady || !map || !point) return;
    let disposed = false;
    let line: import("leaflet").Polyline | undefined;
    let halo: import("leaflet").Polyline | undefined;
    setRoute(null);
    setRouteError(false);
    if (mode === "transit") return;
    void Promise.all([
      import("leaflet"),
      getRoute(point, mode === "drive" ? "drive" : "walk"),
    ])
      .then(([L, result]) => {
        if (disposed) return;
        const coordinates = result.coordinates.map(
          ([lng, lat]): [number, number] => [lat, lng],
        );
        halo = L.polyline(coordinates, {
          color: "#fffdf4",
          weight: 8,
          interactive: false,
        }).addTo(map);
        line = L.polyline(coordinates, {
          color: "#b37a00",
          weight: 4,
          interactive: false,
        }).addTo(map);
        const bounds = line
          .getBounds()
          .extend([...auntieSuHome])
          .extend([...point]);
        viewBounds.current = bounds;
        map.fitBounds(bounds, {
          paddingTopLeft: [50, 32],
          paddingBottomRight: [50, 76],
          maxZoom: 16,
          animate: false,
        });
        setRoute(result);
      })
      .catch(() => {
        if (!disposed) setRouteError(true);
      });
    return () => {
      disposed = true;
      line?.remove();
      halo?.remove();
    };
  }, [point, mode, mapReady]);
  return (
    <>
      <div className="realJobMap" data-map-status={status}>
        <div ref={container} className="realMapCanvas" aria-hidden="true" />
        <a
          className="realMapOpen"
          href={directionsUrl(jobId, location, mode)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t("查看位置")}：${t(location)}`}
        >
          {(!point || status !== "ready") && (
            <span className="mapLoadStatus" role="status">
              {t(
                !point
                  ? location
                  : status === "error"
                    ? "地图暂时无法加载，仍可打开路线"
                    : "正在加载地图…",
              )}
            </span>
          )}
          <span className="bookingMapAction">
            <Icon name="pin" size={19} />
            {t("查看位置")}
            <Icon name="arrow" size={18} />
          </span>
          {route && (
            <span className="mapRouteSummary">
              <b>
                {language === "zh"
                  ? mode === "drive"
                    ? "驾车 · 约"
                    : "步行 · 约"
                  : mode === "drive"
                    ? "Drive · ~"
                    : "Walk · ~"}
                {Math.max(1, Math.ceil(route.duration / 60))}
                {language === "zh" ? "分钟" : " min"}
              </b>
              <span>
                {(route.distance / 1000).toFixed(1)} {t("公里")}
              </span>
            </span>
          )}
          {routeError && status === "ready" && (
            <span className="mapRouteSummary">
              {t("路线暂不可用，请打开地图")}
            </span>
          )}
        </a>
      </div>
      {showCredits && <MapCredits jobId={jobId} />}
    </>
  );
}

export function MapCredits({ jobId }: { jobId: string }) {
  const { t } = useI18n();
  if (!jobMapPoints[jobId]) return null;
  return (
    <div className="mapCredits">
      <a
        href="https://openmaptiles.org/"
        target="_blank"
        rel="noopener noreferrer"
      >
        © OpenMapTiles
      </a>
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
      >
        © OpenStreetMap
      </a>
      <a
        href="https://www.openstreetmap.org/fixthemap"
        target="_blank"
        rel="noopener noreferrer"
      >
        {t("地图纠错")}
      </a>
    </div>
  );
}
