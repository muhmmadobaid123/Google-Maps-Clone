import { createRateLimiter, fetchJson, getCached, setCached } from './apiClient.js';
import { buildFormattedAddress, formatPlaceType, normalizeNominatimPlace } from '../utils/formatters.js';
import { parseCoordinateInput } from '../utils/geoUtils.js';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const PHOTON_BASE = 'https://photon.komoot.io';
const enqueueNominatim = createRateLimiter(1050);

function normalizePhotonFeature(feature) {
  const coords = feature?.geometry?.coordinates;
  const props = feature?.properties || {};
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  const addressObj = {
    house_number: props.housenumber,
    road: props.street,
    suburb: props.district,
    city: props.city,
    state: props.state,
    postcode: props.postcode,
    country: props.country,
  };
  const address = buildFormattedAddress(addressObj, props.name || '');

  return {
    id: props.osm_id ? `photon-${props.osm_type || 'N'}-${props.osm_id}` : `photon-${lat}-${lng}`,
    osmId: props.osm_id || null,
    osmType: props.osm_type || null,
    name: props.name || props.street || props.city || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    displayName: [props.name, address].filter(Boolean).join(', '),
    address: address || props.country || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    addressDetails: addressObj,
    lat,
    lng,
    category: props.osm_key || 'place',
    type: props.osm_value || props.type || 'location',
    typeLabel: formatPlaceType(props.osm_value || props.type, props.osm_key),
    boundingBox: Array.isArray(props.extent)
      ? [props.extent[3], props.extent[1], props.extent[0], props.extent[2]]
      : null,
    phone: null,
    website: null,
    openingHours: null,
    rating: null,
    source: 'photon',
  };
}

/**
 * Search places, cities, countries, and addresses using Nominatim.
 * Supports optional viewport bias (`viewbox`) and bounded filtering.
 */
export async function searchPlaces(query, options = {}) {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const { limit = 8, viewbox = null, bounded = false, signal } = options;

  // Handle direct coordinate input ("37.7749, -122.4194") via reverse geocode + direct coordinate match
  const coords = parseCoordinateInput(trimmed);
  if (coords) {
    try {
      const reversed = await reverseGeocode(coords.lat, coords.lng, { signal });
      return reversed ? [reversed] : [];
    } catch {
      return [
        {
          id: `coord-${coords.lat.toFixed(5)}-${coords.lng.toFixed(5)}`,
          name: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          displayName: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          address: `Coordinates: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          lat: coords.lat,
          lng: coords.lng,
          category: 'coordinates',
          type: 'coordinates',
          typeLabel: 'Coordinates',
          source: 'coordinates',
        },
      ];
    }
  }

  const cacheKey = `nom_search:${trimmed.toLowerCase()}:${limit}:${viewbox ? viewbox.join(',') : 'none'}:${bounded}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    addressdetails: '1',
    extratags: '1',
    namedetails: '1',
    limit: String(limit),
    'accept-language': 'en',
  });

  if (Array.isArray(viewbox) && viewbox.length === 4) {
    // Nominatim viewbox order: left,top,right,bottom (west,north,east,south)
    params.set('viewbox', viewbox.join(','));
    if (bounded) params.set('bounded', '1');
  }

  const url = `${NOMINATIM_BASE}/search?${params.toString()}`;

  try {
    const data = await enqueueNominatim(() =>
      fetchJson(url, {
        signal,
        headers: {
          Accept: 'application/json',
        },
      })
    );

    const normalized = Array.isArray(data)
      ? data.map(normalizeNominatimPlace).filter(Boolean)
      : [];

    setCached(cacheKey, normalized, 5 * 60 * 1000);
    return normalized;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;

    // Fallback to OpenStreetMap-based Photon geocoder if Nominatim is temporarily rate-limited
    const photonParams = new URLSearchParams({
      q: trimmed,
      limit: String(limit),
      lang: 'en',
    });
    const photonData = await fetchJson(`${PHOTON_BASE}/api/?${photonParams.toString()}`, {
      signal,
      timeoutMs: 8000,
    });
    const fallbackResults = Array.isArray(photonData?.features)
      ? photonData.features.map(normalizePhotonFeature).filter(Boolean)
      : [];
    setCached(cacheKey, fallbackResults, 3 * 60 * 1000);
    return fallbackResults;
  }
}

/**
 * Reverse geocode coordinates into a structured place object.
 */
export async function reverseGeocode(lat, lng, options = {}) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }

  const roundedLat = lat.toFixed(5);
  const roundedLng = lng.toFixed(5);
  const cacheKey = `nom_rev:${roundedLat},${roundedLng}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'jsonv2',
    addressdetails: '1',
    extratags: '1',
    namedetails: '1',
    zoom: '18',
    'accept-language': 'en',
  });

  const url = `${NOMINATIM_BASE}/reverse?${params.toString()}`;

  const data = await enqueueNominatim(() =>
    fetchJson(url, {
      signal: options.signal,
      headers: {
        Accept: 'application/json',
      },
    })
  );

  if (!data || data.error) {
    return {
      id: `coord-${roundedLat}-${roundedLng}`,
      name: `${roundedLat}, ${roundedLng}`,
      displayName: `${roundedLat}, ${roundedLng}`,
      address: 'Dropped pin',
      lat,
      lng,
      category: 'pin',
      type: 'pin',
      typeLabel: 'Dropped Pin',
      source: 'coordinates',
    };
  }

  const place = normalizeNominatimPlace(data);
  if (place) {
    // Keep exact clicked coordinates while enriching metadata
    place.lat = lat;
    place.lng = lng;
    setCached(cacheKey, place, 10 * 60 * 1000);
  }
  return place;
}
