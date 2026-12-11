import { auntieSuHome, type MapPoint } from "../config/maps.ts";

export type RouteResult = {
  distance: number;
  duration: number;
  coordinates: [number, number][]; // GeoJSON longitude, latitude.
};

export function routeApiUrl(destination: MapPoint, mode: "walk" | "drive") {
  // The server prefix selects the actual profile; routed-foot is walking,
  // even though FOSSGIS retains "driving" in the OSRM-compatible path.
  const profile = mode === "drive" ? "car" : "foot";
  const coords = [auntieSuHome, destination]
    .map(([lat, lng]) => `${lng},${lat}`)
    .join(";");
  return `https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=false`;
}

export function parseRouteResponse(data: unknown): RouteResult {
  const response = data as {
    code?: string;
    routes?: {
      distance?: number;
      duration?: number;
      geometry?: { type?: string; coordinates?: unknown };
    }[];
  };
  const route = response?.routes?.[0];
  const coordinates = route?.geometry?.coordinates;
  if (
    response?.code !== "Ok" ||
    !route ||
    !Number.isFinite(route.distance) ||
    !Number.isFinite(route.duration) ||
    route.distance! < 0 ||
    route.duration! < 0 ||
    route.geometry?.type !== "LineString" ||
    !Array.isArray(coordinates) ||
    coordinates.length < 2 ||
    coordinates.length > 50000 ||
    !coordinates.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        Number.isFinite(p[0]) &&
        Number.isFinite(p[1]) &&
        Math.abs(p[0]) <= 180 &&
        Math.abs(p[1]) <= 90,
    )
  ) {
    throw new Error("No usable route returned");
  }
  return { distance: route.distance!, duration: route.duration!, coordinates };
}

const requests = new Map<string, Promise<RouteResult>>();
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

export function getRoute(
  destination: MapPoint,
  mode: "walk" | "drive",
): Promise<RouteResult> {
  const url = routeApiUrl(destination, mode);
  const existing = requests.get(url);
  if (existing) return existing;
  const request = queue.then(async () => {
    const cacheKey = `senior-gigs.route:${url}`;
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null");
      if (cached && Date.now() - cached.at < 3600000)
        return parseRouteResponse(cached.response);
    } catch {
      /* Storage is optional; network results remain usable. */
    }
    const delay = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    lastRequestAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        referrerPolicy: "strict-origin-when-cross-origin",
      });
      if (!response.ok) throw new Error(`Route API ${response.status}`);
      const data: unknown = await response.json();
      const result = parseRouteResponse(data);
      try {
        sessionStorage.setItem(
          cacheKey,
          JSON.stringify({ at: Date.now(), response: data }),
        );
      } catch {
        /* Optional cache. */
      }
      return result;
    } finally {
      clearTimeout(timeout);
    }
  });
  requests.set(url, request);
  queue = request.catch(() => undefined);
  // No automatic retries. A later deliberate visit may try again.
  void request.catch(() => requests.delete(url));
  return request;
}
