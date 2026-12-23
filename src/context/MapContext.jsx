import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGeolocation } from '../hooks/useGeolocation';
import { reverseGeocode, searchPlaces } from '../services/nominatimService';
import { fetchNearbyPlaces } from '../services/overpassService';
import { fetchDirections } from '../services/osrmService';
import {
  getMapPreferences,
  getRecentLocations,
  getRecentSearches,
  getSavedPlaces,
  saveMapPreferences,
  saveRecentLocations,
  saveRecentSearches,
  saveSavedPlaces,
} from '../utils/storage';
import { calculatePathDistanceMeters } from '../utils/geoUtils';
import { formatCoords } from '../utils/formatters';

const MapContext = createContext(null);

export function MapProvider({ children }) {
  const navigate = useNavigate();
  const routeLocation = useLocation();

  const initialPrefs = useMemo(() => getMapPreferences(), []);
  const [mapCenter, setMapCenter] = useState(initialPrefs.center || [37.7749, -122.4194]);
  const [mapZoom, setMapZoom] = useState(initialPrefs.zoom || 13);
  const [activeLayerId, setActiveLayerId] = useState(initialPrefs.layerId || 'default');
  const [showSatelliteLabels, setShowSatelliteLabels] = useState(
    initialPrefs.showSatelliteLabels !== undefined ? initialPrefs.showSatelliteLabels : true
  );
  const [flyToTarget, setFlyToTarget] = useState(null);
  const flyCounterRef = useRef(0);
  const mapInstanceRef = useRef(null);
  const mapBoundsRef = useRef(null);

  const [isFullscreen, setIsFullscreen] = useState(false);

  // Panels & navigation
  const [activePanel, setActivePanel] = useState('none');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isMobileSheetExpanded, setIsMobileSheetExpanded] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Nearby Places state
  const [activeNearbyCategory, setActiveNearbyCategory] = useState(null);
  const [nearbyResults, setNearbyResults] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState(null);
  const [nearbyRadius, setNearbyRadius] = useState(3500);
  const [nearbyOnlyContactable, setNearbyOnlyContactable] = useState(false);

  // Selected Place
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  // Directions & Routing
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [travelMode, setTravelMode] = useState('driving');
  const [routes, setRoutes] = useState([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState(null);
  const [activeStepIndex, setActiveStepIndex] = useState(null);
  const [pickingMapTarget, setPickingMapTarget] = useState(null); // 'origin' | 'destination' | null

  // Measurement tool
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurePoints, setMeasurePoints] = useState([]);

  // Saved & Recents
  const [savedPlaces, setSavedPlaces] = useState(() => getSavedPlaces());
  const [recentSearches, setRecentSearches] = useState(() => getRecentSearches());
  const [recentLocations, setRecentLocations] = useState(() => getRecentLocations());

  // Modals & Toasts
  const [shareTargetPlace, setShareTargetPlace] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const {
    location: userLocation,
    loading: geoLoading,
    error: geoError,
    detectLocation,
  } = useGeolocation();

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  // Persist map preferences
  useEffect(() => {
    saveMapPreferences({
      layerId: activeLayerId,
      showSatelliteLabels,
      center: mapCenter,
      zoom: mapZoom,
    });
  }, [activeLayerId, showSatelliteLabels, mapCenter, mapZoom]);

  // Sync URL path changes to panels (back/forward browser navigation support)
  useEffect(() => {
    const path = routeLocation.pathname;
    if (path === '/directions') {
      setActivePanel('directions');
      setIsSidebarCollapsed(false);
    } else if (path === '/saved') {
      setActivePanel('saved');
      setIsSidebarCollapsed(false);
    } else if (path === '/recents') {
      setActivePanel('recents');
      setIsSidebarCollapsed(false);
    } else if (path === '/' && activePanel === 'saved') {
      setActivePanel('none');
    }
    // Note: intentionally only sync explicit route paths so map search state stays fluid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeLocation.pathname]);

  // Parse shareable coordinates query params on initial load (?q=lat,lng&name=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const latParam = Number.parseFloat(params.get('lat'));
    const lngParam = Number.parseFloat(params.get('lng'));
    const nameParam = params.get('name');
    if (!Number.isNaN(latParam) && !Number.isNaN(lngParam)) {
      flyCounterRef.current += 1;
      setFlyToTarget({ center: [latParam, lngParam], zoom: 16, id: flyCounterRef.current });
      reverseGeocode(latParam, lngParam)
        .then((place) => {
          if (place) {
            if (nameParam) place.name = nameParam;
            setSelectedPlace(place);
            setActivePanel('place');
          }
        })
        .catch(() => {});
    }
  }, []);

  // Listen to fullscreen changes
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const triggerFlyTo = useCallback((options) => {
    flyCounterRef.current += 1;
    setFlyToTarget({ ...options, id: flyCounterRef.current });
  }, []);

  const addRecentSearch = useCallback((query, place = null) => {
    const trimmed = (query || '').trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase());
      const updated = [
        {
          id: `rs-${Date.now()}`,
          query: trimmed,
          place: place || null,
          timestamp: Date.now(),
        },
        ...filtered,
      ].slice(0, 15);
      saveRecentSearches(updated);
      return updated;
    });
  }, []);

  const addRecentLocation = useCallback((place) => {
    if (!place || typeof place.lat !== 'number' || typeof place.lng !== 'number') return;
    setRecentLocations((prev) => {
      const filtered = prev.filter(
        (item) =>
          !(Math.abs(item.lat - place.lat) < 0.0002 && Math.abs(item.lng - place.lng) < 0.0002)
      );
      const updated = [{ ...place, visitedAt: Date.now() }, ...filtered].slice(0, 15);
      saveRecentLocations(updated);
      return updated;
    });
  }, []);

  const selectPlace = useCallback(
    (place, options = {}) => {
      if (!place) return;
      const { flyTo = true, recordRecent = true, zoom = 16 } = options;

      setSelectedPlace(place);
      setActivePanel('place');
      setIsSidebarCollapsed(false);
      setIsMobileSheetExpanded(false);

      if (recordRecent) {
        addRecentLocation(place);
      }

      if (flyTo) {
        if (Array.isArray(place.boundingBox) && place.boundingBox.length === 4) {
          const [south, north, west, east] = place.boundingBox;
          const span = Math.max(Math.abs(north - south), Math.abs(east - west));
          if (span > 0.08) {
            triggerFlyTo({
              bounds: [
                [south, west],
                [north, east],
              ],
            });
            return;
          }
        }
        triggerFlyTo({ center: [place.lat, place.lng], zoom });
      }
    },
    [addRecentLocation, triggerFlyTo]
  );

  const runSearch = useCallback(
    async (queryText) => {
      const trimmed = (queryText || '').trim();
      if (!trimmed) {
        setSearchResults([]);
        setSearchError(null);
        return [];
      }

      setIsSearching(true);
      setSearchError(null);
      setActiveNearbyCategory(null);
      setNearbyResults([]);

      try {
        const results = await searchPlaces(trimmed, {
          limit: 10,
          viewbox: mapBoundsRef.current,
        });
        setSearchResults(results);

        if (results.length > 0) {
          addRecentSearch(trimmed, results[0]);
          if (results.length === 1) {
            selectPlace(results[0], { flyTo: true, recordRecent: true });
          } else {
            setSelectedPlace(results[0]);
            setActivePanel('search');
            setIsSidebarCollapsed(false);
            const bounds = results.slice(0, 6).map((r) => [r.lat, r.lng]);
            if (bounds.length > 1) {
              triggerFlyTo({ bounds });
            } else {
              triggerFlyTo({ center: [results[0].lat, results[0].lng], zoom: 14 });
            }
          }
        } else {
          setActivePanel('search');
          setIsSidebarCollapsed(false);
        }
        return results;
      } catch (err) {
        const msg = err?.message || 'Search failed. Please check your connection and try again.';
        setSearchError(msg);
        setActivePanel('search');
        setIsSidebarCollapsed(false);
        showToast(msg, 'error');
        return [];
      } finally {
        setIsSearching(false);
      }
    },
    [addRecentSearch, selectPlace, showToast, triggerFlyTo]
  );

  const dropPinAt = useCallback(
    async (lat, lng) => {
      setIsReverseGeocoding(true);
      const tempPin = {
        id: `pin-${lat.toFixed(5)}-${lng.toFixed(5)}`,
        name: `Dropped Pin`,
        displayName: formatCoords(lat, lng),
        address: `Loading address for ${formatCoords(lat, lng)}...`,
        lat,
        lng,
        category: 'pin',
        type: 'pin',
        typeLabel: 'Dropped Pin',
        source: 'pin',
      };
      setSelectedPlace(tempPin);
      setActivePanel('place');
      setIsSidebarCollapsed(false);

      try {
        const resolved = await reverseGeocode(lat, lng);
        if (resolved) {
          setSelectedPlace(resolved);
          addRecentLocation(resolved);
        }
      } catch {
        setSelectedPlace({
          ...tempPin,
          address: `Coordinates: ${formatCoords(lat, lng)}`,
        });
      } finally {
        setIsReverseGeocoding(false);
      }
    },
    [addRecentLocation]
  );

  const searchNearbyCategory = useCallback(
    async (categoryId, radiusOverride = nearbyRadius) => {
      if (!categoryId) {
        setActiveNearbyCategory(null);
        setNearbyResults([]);
        setNearbyError(null);
        return;
      }

      // Toggle off if clicking already active category without radius change
      if (categoryId === activeNearbyCategory && radiusOverride === nearbyRadius && nearbyResults.length > 0) {
        setActiveNearbyCategory(null);
        setNearbyResults([]);
        setNearbyError(null);
        if (activePanel === 'search') setActivePanel('none');
        return;
      }

      setActiveNearbyCategory(categoryId);
      setNearbyLoading(true);
      setNearbyError(null);
      setActivePanel('search');
      setIsSidebarCollapsed(false);

      const targetCenter = mapInstanceRef.current
        ? [mapInstanceRef.current.getCenter().lat, mapInstanceRef.current.getCenter().lng]
        : mapCenter;

      try {
        const places = await fetchNearbyPlaces({
          lat: targetCenter[0],
          lng: targetCenter[1],
          categoryId,
          radiusMeters: radiusOverride,
        });
        setNearbyResults(places);
        if (places.length > 0) {
          const pts = places.slice(0, 12).map((p) => [p.lat, p.lng]);
          triggerFlyTo({ bounds: pts });
        }
      } catch (err) {
        const msg = err?.message || 'Unable to load nearby places.';
        setNearbyError(msg);
        showToast(msg, 'error');
      } finally {
        setNearbyLoading(false);
      }
    },
    [activeNearbyCategory, activePanel, mapCenter, nearbyRadius, nearbyResults.length, showToast, triggerFlyTo]
  );

  const detectUserLocation = useCallback(async () => {
    try {
      const coords = await detectLocation();
      triggerFlyTo({ center: [coords.lat, coords.lng], zoom: 16 });
      showToast('Current location detected', 'success');
      return coords;
    } catch (err) {
      showToast(err?.message || 'Unable to detect your location.', 'error');
      return null;
    }
  }, [detectLocation, showToast, triggerFlyTo]);

  // Routing calculation
  const calculateRoute = useCallback(
    async (originInput = origin, destInput = destination, modeInput = travelMode) => {
      if (!originInput || !destInput) {
        setRoutes([]);
        setRouteError(null);
        return;
      }

      setRouteLoading(true);
      setRouteError(null);
      setActiveStepIndex(null);

      try {
        const fetchedRoutes = await fetchDirections({
          origin: originInput,
          destination: destInput,
          mode: modeInput,
        });
        setRoutes(fetchedRoutes);
        setSelectedRouteIndex(0);

        if (fetchedRoutes[0]?.coordinates?.length > 1) {
          triggerFlyTo({ bounds: fetchedRoutes[0].coordinates });
        }
      } catch (err) {
        const msg = err?.message || 'No route found between these locations.';
        setRoutes([]);
        setRouteError(msg);
        showToast(msg, 'error');
      } finally {
        setRouteLoading(false);
      }
    },
    [destination, origin, showToast, travelMode, triggerFlyTo]
  );

  // Recalculate automatically whenever origin, destination, or travelMode change while both are present
  useEffect(() => {
    if (activePanel === 'directions' && origin && destination) {
      calculateRoute(origin, destination, travelMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, destination, travelMode, activePanel]);

  const openDirectionsWithPlace = useCallback(
    (place, asOrigin = false) => {
      setActivePanel('directions');
      setIsSidebarCollapsed(false);
      navigate('/directions');

      if (asOrigin) {
        setOrigin(place);
      } else {
        setDestination(place);
        if (!origin && userLocation) {
          setOrigin({
            id: 'user-location',
            name: 'Your location',
            address: formatCoords(userLocation.lat, userLocation.lng),
            lat: userLocation.lat,
            lng: userLocation.lng,
            source: 'geolocation',
          });
        }
      }
    },
    [navigate, origin, userLocation]
  );

  const swapDirectionsLocations = useCallback(() => {
    setOrigin(destination);
    setDestination(origin);
  }, [destination, origin]);

  const clearDirections = useCallback(() => {
    setOrigin(null);
    setDestination(null);
    setRoutes([]);
    setSelectedRouteIndex(0);
    setRouteError(null);
    setActiveStepIndex(null);
    setPickingMapTarget(null);
  }, []);

  const pickMapPointForDirections = useCallback(
    async (lat, lng) => {
      const target = pickingMapTarget;
      if (!target) return;
      setPickingMapTarget(null);

      const fallbackPlace = {
        id: `dir-pin-${lat.toFixed(5)}-${lng.toFixed(5)}`,
        name: formatCoords(lat, lng, 5),
        address: `Coordinates: ${formatCoords(lat, lng, 5)}`,
        lat,
        lng,
        source: 'pin',
      };

      if (target === 'origin') setOrigin(fallbackPlace);
      else setDestination(fallbackPlace);

      try {
        const resolved = await reverseGeocode(lat, lng);
        if (resolved) {
          if (target === 'origin') setOrigin(resolved);
          else setDestination(resolved);
        }
      } catch {
        // Keep coordinate fallback
      }
    },
    [pickingMapTarget]
  );

  // Saved Places
  const isPlaceSaved = useCallback(
    (place) => {
      if (!place) return false;
      return savedPlaces.some(
        (saved) =>
          saved.id === place.id ||
          (Math.abs(saved.lat - place.lat) < 0.00015 && Math.abs(saved.lng - place.lng) < 0.00015)
      );
    },
    [savedPlaces]
  );

  const toggleSavePlace = useCallback(
    (place, label = 'Favorites') => {
      if (!place) return;
      const exists = isPlaceSaved(place);
      if (exists) {
        const next = savedPlaces.filter(
          (saved) =>
            !(
              saved.id === place.id ||
              (Math.abs(saved.lat - place.lat) < 0.00015 && Math.abs(saved.lng - place.lng) < 0.00015)
            )
        );
        setSavedPlaces(next);
        saveSavedPlaces(next);
        showToast(`Removed "${place.name}" from saved places`, 'info');
      } else {
        const newEntry = {
          ...place,
          savedLabel: label,
          savedAt: Date.now(),
        };
        const next = [newEntry, ...savedPlaces];
        setSavedPlaces(next);
        saveSavedPlaces(next);
        showToast(`Saved "${place.name}" to ${label}`, 'success');
      }
    },
    [isPlaceSaved, savedPlaces, showToast]
  );

  const removeSavedPlace = useCallback(
    (placeId) => {
      const next = savedPlaces.filter((p) => p.id !== placeId);
      setSavedPlaces(next);
      saveSavedPlaces(next);
      showToast('Place removed from saved list', 'info');
    },
    [savedPlaces, showToast]
  );

  const removeRecentSearch = useCallback((id) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveRecentSearches(next);
      return next;
    });
  }, []);

  const clearAllRecentSearches = useCallback(() => {
    setRecentSearches([]);
    saveRecentSearches([]);
    showToast('Recent searches cleared', 'info');
  }, [showToast]);

  const clearAllRecentLocations = useCallback(() => {
    setRecentLocations([]);
    saveRecentLocations([]);
    showToast('Recent locations cleared', 'info');
  }, [showToast]);

  // Distance Measurement
  const toggleMeasureMode = useCallback(() => {
    setIsMeasuring((prev) => {
      const next = !prev;
      if (!next) {
        setMeasurePoints([]);
      } else {
        showToast('Click points on the map to measure distance', 'info');
      }
      return next;
    });
  }, [showToast]);

  const addMeasurePoint = useCallback((lat, lng) => {
    setMeasurePoints((prev) => [...prev, { lat, lng }]);
  }, []);

  const undoMeasurePoint = useCallback(() => {
    setMeasurePoints((prev) => prev.slice(0, -1));
  }, []);

  const clearMeasurePoints = useCallback(() => {
    setMeasurePoints([]);
  }, []);

  const measureTotalMeters = useMemo(
    () => calculatePathDistanceMeters(measurePoints),
    [measurePoints]
  );

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen mode is not allowed in this browser context.', 'error');
    }
  }, [showToast]);

  const openPanel = useCallback(
    (panelName) => {
      setActivePanel(panelName);
      setIsSidebarCollapsed(false);
      setIsDrawerOpen(false);
      if (panelName === 'directions') navigate('/directions');
      else if (panelName === 'saved') navigate('/saved');
      else if (panelName === 'recents') navigate('/recents');
      else navigate('/');
    },
    [navigate]
  );

  const closeSidebarPanel = useCallback(() => {
    setActivePanel('none');
    setSearchResults([]);
    setActiveNearbyCategory(null);
    setNearbyResults([]);
    navigate('/');
  }, [navigate]);

  const value = {
    mapCenter,
    setMapCenter,
    mapZoom,
    setMapZoom,
    activeLayerId,
    setActiveLayerId,
    showSatelliteLabels,
    setShowSatelliteLabels,
    flyToTarget,
    triggerFlyTo,
    mapInstanceRef,
    mapBoundsRef,
    isFullscreen,
    toggleFullscreen,
    activePanel,
    setActivePanel,
    openPanel,
    closeSidebarPanel,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    isDrawerOpen,
    setIsDrawerOpen,
    isMobileSheetExpanded,
    setIsMobileSheetExpanded,
    searchQuery,
    setSearchQuery,
    searchResults,
    setSearchResults,
    isSearching,
    searchError,
    runSearch,
    activeNearbyCategory,
    nearbyResults,
    nearbyLoading,
    nearbyError,
    nearbyRadius,
    setNearbyRadius,
    nearbyOnlyContactable,
    setNearbyOnlyContactable,
    searchNearbyCategory,
    selectedPlace,
    setSelectedPlace,
    isReverseGeocoding,
    selectPlace,
    dropPinAt,
    clearSelectedPlace: () => {
      setSelectedPlace(null);
      if (activePanel === 'place') setActivePanel('none');
    },
    userLocation,
    geoLoading,
    geoError,
    detectUserLocation,
    origin,
    setOrigin,
    destination,
    setDestination,
    travelMode,
    setTravelMode,
    routes,
    selectedRouteIndex,
    setSelectedRouteIndex,
    routeLoading,
    routeError,
    activeStepIndex,
    setActiveStepIndex,
    pickingMapTarget,
    setPickingMapTarget,
    pickMapPointForDirections,
    openDirectionsWithPlace,
    swapDirectionsLocations,
    clearDirections,
    calculateRoute,
    isMeasuring,
    measurePoints,
    measureTotalMeters,
    toggleMeasureMode,
    addMeasurePoint,
    undoMeasurePoint,
    clearMeasurePoints,
    savedPlaces,
    isPlaceSaved,
    toggleSavePlace,
    removeSavedPlace,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearAllRecentSearches,
    recentLocations,
    clearAllRecentLocations,
    shareTargetPlace,
    openShareModal: (place) => setShareTargetPlace(place),
    closeShareModal: () => setShareTargetPlace(null),
    toast,
    showToast,
  };

  return <MapContext.Provider value={value}>{children}</MapContext.Provider>;
}

export function useMapContext() {
  const ctx = useContext(MapContext);
  if (!ctx) {
    throw new Error('useMapContext must be used inside MapProvider');
  }
  return ctx;
}
