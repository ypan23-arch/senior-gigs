// Fixed fictional WGS84 locations for this prototype, never device geolocation.
export type MapPoint = readonly [latitude: number, longitude: number];
export const auntieSuHome: MapPoint = [31.31944, 120.6187];
export const jobMapPoints: Readonly<Record<string, MapPoint>> = {
  shop: [31.32236, 120.6259],
  beans: [31.3018, 120.6452],
};
export const mapStyleUrl = "/maps/positron.json";

export function directionsUrl(jobId: string, location: string, mode = "walk") {
  const destination = jobMapPoints[jobId];
  const params = new URLSearchParams({
    api: "1",
    origin: auntieSuHome.join(","),
    destination: destination ? destination.join(",") : `苏州 ${location}`,
    travelmode:
      mode === "drive" ? "driving" : mode === "transit" ? "transit" : "walking",
  });
  return `https://www.google.com/maps/dir/?${params}`;
}
