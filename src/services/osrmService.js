import { fetchJson, getCached, setCached } from './apiClient.js';
import { formatOsrmStep } from '../utils/geoUtils.js';

/**
 * Travel mode configs mapping UI modes to OSRM routing endpoints.
 * Primary: routing.openstreetmap.de dedicated profile servers (accurate car, foot, bike durations).
 * Fallback: router.project-osrm.org.
 */
export const TRAVEL_MODES = [
  {
    id: 'driving',
    label: 'Driving',
    osrmPrimary: 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
    osrmFallback: 'https://router.project-osrm.org/route/v1/driving',
    color: '#1A73E8',
  },
  {
    id: 'walking',
    label: 'Walking',
    osrmPrimary: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
    osrmFallback: 'https://router.project-osrm.org/route/v1/foot',
    color: '#188038',
  },
  {
    id: 'cycling',
    label: 'Cycling',
    osrmPrimary: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving',
    osrmFallback: 'https://router.project-osrm.org/route/v1/bike',
    color: '#0B8043',
  },
];

function parseOsrmResponse(data, modeId) {
  if (!data || data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error(data?.message || 'No route found between these locations.');
  }

  return data.routes.map((route, idx) => {
    const leg = route.legs?.[0];
    const rawCoords = route.geometry?.coordinates || [];
    // Convert GeoJSON [lng, lat] to Leaflet [lat, lng]
    const coordinates = rawCoords.map(([lng, lat]) => [lat, lng]);
    const steps = Array.isArray(leg?.steps) ? leg.steps.map(formatOsrmStep) : [];

    // Identify major road summary
    const summaryRoads = leg?.summary || (steps.find((s) => s.name)?.name) || `Route ${idx + 1}`;

    return {
      id: `route-${modeId}-${idx}`,
      index: idx,
      mode: modeId,
      summary: summaryRoads,
      distance: route.distance || 0,
      duration: route.duration || 0,
      coordinates,
      steps,
    };
  });
}

/**
 * Fetch routes (including alternative routes) between origin and destination.
 */
export async function fetchDirections({ origin, destination, mode = 'driving', signal }) {
  if (!origin || !destination) {
    throw new Error('Both starting point and destination are required.');
  }

  const modeConfig = TRAVEL_MODES.find((m) => m.id === mode) || TRAVEL_MODES[0];
  const coordPair = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const cacheKey = `osrm:${modeConfig.id}:${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;

  const cached = getCached(cacheKey);
  if (cached) return cached;

  const query = '?overview=full&geometries=geojson&steps=true&alternatives=true';
  const urls = [`${modeConfig.osrmPrimary}/${coordPair}${query}`, `${modeConfig.osrmFallback}/${coordPair}${query}`];

  let lastError = null;
  for (const url of urls) {
    try {
      const data = await fetchJson(url, { timeoutMs: 12000, signal });
      const routes = parseOsrmResponse(data, modeConfig.id);
      setCached(cacheKey, routes, 5 * 60 * 1000);
      return routes;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      lastError = err;
    }
  }

  throw lastError || new Error('Unable to calculate route at this time.');
}
