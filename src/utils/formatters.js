/**
 * Format latitude and longitude as a decimal string.
 */
export function formatCoords(lat, lng, precision = 5) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return '';
  }
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
}

/**
 * Convert decimal degrees to Degrees Minutes Seconds (DMS).
 */
export function formatDMS(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return '';

  const toDMS = (value, posDir, negDir) => {
    const dir = value >= 0 ? posDir : negDir;
    const abs = Math.abs(value);
    const deg = Math.floor(abs);
    const minFloat = (abs - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = ((minFloat - min) * 60).toFixed(1);
    return `${deg}°${String(min).padStart(2, '0')}'${String(sec).padStart(4, '0')}"${dir}`;
  };

  return `${toDMS(lat, 'N', 'S')} ${toDMS(lng, 'E', 'W')}`;
}

/**
 * Format distance in meters to a human-readable string (m / km).
 */
export function formatDistance(meters) {
  if (typeof meters !== 'number' || Number.isNaN(meters) || meters < 0) {
    return '0 m';
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const km = meters / 1000;
  return `${km >= 100 ? Math.round(km) : km.toFixed(1)} km`;
}

/**
 * Format duration in seconds to Google Maps style string ("12 min", "1 hr 25 min").
 */
export function formatDuration(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) {
    return '0 min';
  }
  if (seconds < 60) {
    return '1 min';
  }
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

/**
 * Format relative timestamp for recent searches / saved items.
 */
export function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

/**
 * Build a clean human-readable address from Nominatim or Overpass address tags.
 */
export function buildFormattedAddress(address = {}, fallbackDisplayName = '') {
  if (!address || typeof address !== 'object') {
    return fallbackDisplayName || '';
  }

  const streetPart = [address.house_number, address.road || address.pedestrian || address.street]
    .filter(Boolean)
    .join(' ');
  const areaPart = address.neighbourhood || address.suburb || address.quarter || address.hamlet;
  const cityPart = address.city || address.town || address.village || address.municipality || address.county;
  const statePart = address.state || address.region;
  const postalPart = address.postcode;
  const countryPart = address.country;

  const parts = [streetPart, areaPart, cityPart, [statePart, postalPart].filter(Boolean).join(' '), countryPart]
    .map((p) => (p || '').trim())
    .filter(Boolean);

  // Deduplicate adjacent identical segments
  const deduped = parts.filter((item, idx) => idx === 0 || item.toLowerCase() !== parts[idx - 1].toLowerCase());
  return deduped.length > 0 ? deduped.join(', ') : fallbackDisplayName || '';
}

/**
 * Capitalize and format an OSM category/type string cleanly.
 */
export function formatPlaceType(rawType, rawCategory) {
  const val = rawType || rawCategory || 'Location';
  return val
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Normalize a website URL so external links always have a protocol.
 */
export function normalizeWebsiteUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Normalize a Nominatim search/reverse result into a unified place object.
 * Never fabricates business metadata.
 */
export function normalizeNominatimPlace(item) {
  if (!item) return null;
  const lat = Number.parseFloat(item.lat);
  const lng = Number.parseFloat(item.lon);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  const extratags = item.extratags || {};
  const address = item.address || {};
  const namedetails = item.namedetails || {};

  const firstDisplaySegment = item.display_name ? item.display_name.split(',')[0].trim() : '';
  const streetWithNumber =
    address.house_number && address.road ? `${address.house_number} ${address.road}` : '';

  const primaryName =
    item.name ||
    namedetails['name:en'] ||
    namedetails.name ||
    address.attraction ||
    address.tourism ||
    address.amenity ||
    address.building ||
    address.shop ||
    address.leisure ||
    streetWithNumber ||
    firstDisplaySegment ||
    address.road ||
    address.city ||
    address.town ||
    address.village ||
    address.country ||
    formatCoords(lat, lng);

  const formattedAddress = buildFormattedAddress(address, item.display_name);

  const phone = extratags.phone || extratags['contact:phone'] || extratags['contact:mobile'] || null;
  const website = normalizeWebsiteUrl(
    extratags.website || extratags['contact:website'] || extratags.url || ''
  ) || null;
  const openingHours = extratags.opening_hours || null;
  const starsRaw = extratags.stars || extratags.rating || null;
  const rating = starsRaw ? String(starsRaw) : null;

  return {
    id: item.place_id ? `nom-${item.place_id}` : `coord-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    osmId: item.osm_id || null,
    osmType: item.osm_type || null,
    name: primaryName,
    displayName: item.display_name || formattedAddress || primaryName,
    address: formattedAddress || item.display_name || formatCoords(lat, lng),
    addressDetails: address,
    lat,
    lng,
    category: item.category || item.class || 'place',
    type: item.type || item.addresstype || 'location',
    typeLabel: formatPlaceType(item.type || item.addresstype, item.category || item.class),
    boundingBox: Array.isArray(item.boundingbox) ? item.boundingbox.map(Number) : null,
    phone,
    website,
    openingHours,
    rating,
    cuisine: extratags.cuisine || null,
    wheelchair: extratags.wheelchair || null,
    wikipedia: extratags.wikipedia || null,
    wikidata: extratags.wikidata || null,
    imageTag: extratags.image || extratags.wikimedia_commons || null,
    source: 'nominatim',
  };
}

/**
 * Normalize an Overpass API element into a unified place object.
 * Never fabricates business metadata.
 */
export function normalizeOverpassElement(el, categoryId = '') {
  if (!el) return null;
  const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
  const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  const tags = el.tags || {};
  const rawType =
    tags.amenity ||
    tags.tourism ||
    tags.shop ||
    tags.leisure ||
    tags.healthcare ||
    tags.education ||
    categoryId ||
    'place';

  const name = tags['name:en'] || tags.name || tags.brand || tags.operator || formatPlaceType(rawType);

  const addressObj = {
    house_number: tags['addr:housenumber'],
    road: tags['addr:street'],
    suburb: tags['addr:suburb'] || tags['addr:neighbourhood'],
    city: tags['addr:city'] || tags['addr:town'],
    state: tags['addr:state'],
    postcode: tags['addr:postcode'],
    country: tags['addr:country'],
  };

  const builtAddress = buildFormattedAddress(addressObj, '');
  const address = builtAddress || tags['addr:full'] || `Near ${formatCoords(lat, lng)}`;

  const phone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || null;
  const website = normalizeWebsiteUrl(tags.website || tags['contact:website'] || tags.url || '') || null;
  const openingHours = tags.opening_hours || null;
  const starsRaw = tags.stars || tags.rating || null;
  const rating = starsRaw ? String(starsRaw) : null;

  return {
    id: `ovp-${el.type}-${el.id}`,
    osmId: el.id,
    osmType: el.type,
    name,
    displayName: `${name}${builtAddress ? `, ${builtAddress}` : ''}`,
    address,
    addressDetails: addressObj,
    lat,
    lng,
    category: categoryId || rawType,
    type: rawType,
    typeLabel: formatPlaceType(rawType),
    phone,
    website,
    openingHours,
    rating,
    cuisine: tags.cuisine || null,
    wheelchair: tags.wheelchair || null,
    wikipedia: tags.wikipedia || null,
    wikidata: tags.wikidata || null,
    imageTag: tags.image || tags.wikimedia_commons || null,
    operator: tags.operator || null,
    brand: tags.brand || null,
    source: 'overpass',
  };
}
