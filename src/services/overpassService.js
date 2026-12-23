import { fetchJson, getCached, setCached } from './apiClient.js';
import { NEARBY_CATEGORIES } from '../assets/categoryIcons.js';
import { normalizeOverpassElement } from '../utils/formatters.js';
import { calculateDistanceMeters } from '../utils/geoUtils.js';
import { searchPlaces } from './nominatimService.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

/**
 * Fetch nearby places for a given category around (lat, lng) using Overpass API,
 * with automatic mirror fallback and bounded Nominatim fallback.
 */
export async function fetchNearbyPlaces({ lat, lng, categoryId, radiusMeters = 3500, signal }) {
  const category = NEARBY_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) {
    throw new Error(`Unsupported category: ${categoryId}`);
  }

  const cacheKey = `ovp:${categoryId}:${lat.toFixed(3)},${lng.toFixed(3)}:${radiusMeters}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const query = `
    [out:json][timeout:15];
    (
      node${category.overpassQuery}(around:${radiusMeters},${lat},${lng});
      way${category.overpassQuery}(around:${radiusMeters},${lat},${lng});
    );
    out center tags 35;
  `.trim();

  let lastError = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const data = await fetchJson(endpoint, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        timeoutMs: 14000,
        signal,
      });

      const elements = Array.isArray(data?.elements) ? data.elements : [];
      const seenNames = new Set();
      const normalized = elements
        .map((el) => normalizeOverpassElement(el, categoryId))
        .filter(Boolean)
        .map((place) => ({
          ...place,
          distanceMeters: calculateDistanceMeters(lat, lng, place.lat, place.lng),
        }))
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .filter((place) => {
          const key = `${place.name.toLowerCase()}_${place.lat.toFixed(4)}_${place.lng.toFixed(4)}`;
          if (seenNames.has(key)) return false;
          seenNames.add(key);
          return true;
        })
        .slice(0, 25);

      setCached(cacheKey, normalized, 3 * 60 * 1000);
      return normalized;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      lastError = err;
    }
  }

  // Fallback to bounded Nominatim query if Overpass mirrors are busy
  try {
    const degDelta = Math.max(0.02, radiusMeters / 111000);
    const viewbox = [lng - degDelta, lat + degDelta, lng + degDelta, lat - degDelta];
    const nomResults = await searchPlaces(category.nominatimQuery, {
      limit: 15,
      viewbox,
      bounded: true,
      signal,
    });

    const enriched = nomResults
      .map((place) => ({
        ...place,
        category: categoryId,
        distanceMeters: calculateDistanceMeters(lat, lng, place.lat, place.lng),
      }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    setCached(cacheKey, enriched, 2 * 60 * 1000);
    return enriched;
  } catch {
    throw lastError || new Error('Unable to load nearby places right now.');
  }
}
