import test from "node:test";
import assert from "node:assert/strict";
import { routeApiUrl, parseRouteResponse } from "../src/services/mapRouting.ts";
import { directionsUrl, jobMapPoints } from "../src/config/maps.ts";

test("route requests use the pedestrian server and longitude-first coordinates", () => {
  const url = new URL(routeApiUrl(jobMapPoints.shop, "walk"));
  assert.equal(url.hostname, "routing.openstreetmap.de");
  assert.match(
    url.pathname,
    /^\/routed-foot\/route\/v1\/driving\/120\.6187,31\.31944;120\.6259,31\.32236$/,
  );
  assert.equal(url.searchParams.get("geometries"), "geojson");
  assert.match(routeApiUrl(jobMapPoints.shop, "drive"), /routed-car/);
  const external = new URL(directionsUrl("shop", "平江街道"));
  assert.equal(external.searchParams.get("origin"), "31.31944,120.6187");
  assert.equal(external.searchParams.get("destination"), "31.32236,120.6259");
  assert.equal(external.searchParams.get("travelmode"), "walking");
});

test("route responses reject service errors and malformed geometry instead of drawing an invented route", () => {
  const response = {
    code: "Ok",
    routes: [
      {
        distance: 900,
        duration: 700,
        geometry: {
          type: "LineString",
          coordinates: [
            [120.61, 31.31],
            [120.62, 31.32],
          ],
        },
      },
    ],
  };
  assert.equal(parseRouteResponse(response).distance, 900);
  for (const invalid of [
    null,
    { code: "NoRoute" },
    { ...response, routes: [] },
    { code: "Ok", routes: [{ ...response.routes[0], duration: -1 }] },
    {
      code: "Ok",
      routes: [
        {
          ...response.routes[0],
          geometry: {
            type: "LineString",
            coordinates: [
              [31, 120],
              [31, 121],
            ],
          },
        },
      ],
    },
  ]) {
    assert.throws(() => parseRouteResponse(invalid));
  }
});
