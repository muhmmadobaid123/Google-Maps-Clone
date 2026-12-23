const STORAGE_KEYS = {
  SAVED_PLACES: 'gmaps_clone_saved_places_v1',
  RECENT_SEARCHES: 'gmaps_clone_recent_searches_v1',
  RECENT_LOCATIONS: 'gmaps_clone_recent_locations_v1',
  MAP_PREFERENCES: 'gmaps_clone_map_prefs_v1',
};

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getSavedPlaces() {
  const items = readStorage(STORAGE_KEYS.SAVED_PLACES, []);
  return Array.isArray(items) ? items : [];
}

export function saveSavedPlaces(places) {
  return writeStorage(STORAGE_KEYS.SAVED_PLACES, places);
}

export function getRecentSearches() {
  const items = readStorage(STORAGE_KEYS.RECENT_SEARCHES, []);
  return Array.isArray(items) ? items : [];
}

export function saveRecentSearches(searches) {
  return writeStorage(STORAGE_KEYS.RECENT_SEARCHES, searches.slice(0, 15));
}

export function getRecentLocations() {
  const items = readStorage(STORAGE_KEYS.RECENT_LOCATIONS, []);
  return Array.isArray(items) ? items : [];
}

export function saveRecentLocations(locations) {
  return writeStorage(STORAGE_KEYS.RECENT_LOCATIONS, locations.slice(0, 15));
}

export function getMapPreferences() {
  return readStorage(STORAGE_KEYS.MAP_PREFERENCES, {
    layerId: 'default',
    showSatelliteLabels: true,
    center: [37.7749, -122.4194],
    zoom: 13,
  });
}

export function saveMapPreferences(prefs) {
  return writeStorage(STORAGE_KEYS.MAP_PREFERENCES, prefs);
}

export { STORAGE_KEYS };
