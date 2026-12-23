import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  ScaleControl,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { useMapContext } from '../context/MapContext';
import { getMapLayerById } from '../services/tileLayers';
import { formatCoords, formatDistance } from '../utils/formatters';
import { calculateDistanceMeters } from '../utils/geoUtils';
import LocationMarker, { UserLocationMarker } from './LocationMarker';
import './MapView.css';

function MapEventBridge({ onCursorMove }) {
  const map = useMap();
  const {
    mapInstanceRef,
    mapBoundsRef,
    setMapCenter,
    setMapZoom,
    isMeasuring,
    addMeasurePoint,
    dropPinAt,
    pickingMapTarget,
    pickMapPointForDirections,
  } = useMapContext();

  useEffect(() => {
    mapInstanceRef.current = map;
    const updateBounds = () => {
      const b = map.getBounds();
      mapBoundsRef.current = [b.getWest(), b.getNorth(), b.getEast(), b.getSouth()];
    };
    updateBounds();

    // Ensure proper map sizing after layout transitions
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => clearTimeout(timer);
  }, [map, mapBoundsRef, mapInstanceRef]);

  useMapEvents({
    moveend() {
      const c = map.getCenter();
      setMapCenter([c.lat, c.lng]);
      setMapZoom(map.getZoom());
      const b = map.getBounds();
      mapBoundsRef.current = [b.getWest(), b.getNorth(), b.getEast(), b.getSouth()];
    },
    mousemove(e) {
      onCursorMove({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
    click(e) {
      if (isMeasuring) {
        addMeasurePoint(e.latlng.lat, e.latlng.lng);
      } else if (pickingMapTarget) {
        pickMapPointForDirections(e.latlng.lat, e.latlng.lng);
      } else {
        dropPinAt(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  return null;
}

function FlyToController({ hasOpenSidebar }) {
  const map = useMap();
  const { flyToTarget } = useMapContext();

  useEffect(() => {
    if (!flyToTarget) return;

    const isDesktop = window.innerWidth > 900;
    const leftPad = hasOpenSidebar && isDesktop ? 440 : 48;

    if (Array.isArray(flyToTarget.bounds) && flyToTarget.bounds.length > 0) {
      const bounds = L.latLngBounds(flyToTarget.bounds);
      if (bounds.isValid()) {
        map.flyToBounds(bounds, {
          paddingTopLeft: [leftPad, 88],
          paddingBottomRight: [60, 60],
          maxZoom: 16,
          duration: 0.85,
        });
      }
      return;
    }

    if (Array.isArray(flyToTarget.center)) {
      map.flyTo(flyToTarget.center, flyToTarget.zoom || map.getZoom(), {
        duration: 0.85,
      });
    }
  }, [flyToTarget, hasOpenSidebar, map]);

  return null;
}

export default function MapView() {
  const {
    mapCenter,
    mapZoom,
    activeLayerId,
    showSatelliteLabels,
    userLocation,
    selectedPlace,
    searchResults,
    nearbyResults,
    activeNearbyCategory,
    nearbyOnlyContactable,
    selectPlace,
    openDirectionsWithPlace,
    activePanel,
    isSidebarCollapsed,
    origin,
    destination,
    routes,
    selectedRouteIndex,
    setSelectedRouteIndex,
    activeStepIndex,
    isMeasuring,
    measurePoints,
    pickingMapTarget,
  } = useMapContext();

  const [cursorCoords, setCursorCoords] = useState(null);
  const currentLayer = getMapLayerById(activeLayerId);
  const hasOpenSidebar = activePanel !== 'none' && !isSidebarCollapsed;

  // Combine visible search or nearby markers cleanly
  const displayMarkers = useMemo(() => {
    if (activePanel === 'directions' && routes.length > 0) {
      return [];
    }
    let list = activeNearbyCategory ? nearbyResults : searchResults;
    if (activeNearbyCategory && nearbyOnlyContactable) {
      list = list.filter((item) => Boolean(item.phone || item.website));
    }
    return list;
  }, [
    activeNearbyCategory,
    activePanel,
    nearbyOnlyContactable,
    nearbyResults,
    routes.length,
    searchResults,
  ]);

  const activeRoute = routes[selectedRouteIndex] || null;
  const highlightedStep =
    activeRoute && typeof activeStepIndex === 'number'
      ? activeRoute.steps[activeStepIndex]
      : null;

  // Cumulative segment distances for measure tool tooltips
  const measureSegments = useMemo(() => {
    let running = 0;
    return measurePoints.map((pt, idx) => {
      if (idx > 0) {
        running += calculateDistanceMeters(
          measurePoints[idx - 1].lat,
          measurePoints[idx - 1].lng,
          pt.lat,
          pt.lng
        );
      }
      return { ...pt, cumulativeMeters: running };
    });
  }, [measurePoints]);

  return (
    <div className={`gm-map-view ${isMeasuring || pickingMapTarget ? 'gm-measuring-cursor' : ''}`}>
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        zoomControl={false}
        attributionControl={true}
        minZoom={2}
        maxZoom={19}
        scrollWheelZoom={true}
        className="gm-leaflet-root"
      >
        <MapEventBridge onCursorMove={setCursorCoords} />
        <FlyToController hasOpenSidebar={hasOpenSidebar} />
        <ScaleControl position="bottomright" imperial={true} metric={true} />

        {/* Base Tile Layer */}
        <TileLayer
          key={currentLayer.id}
          url={currentLayer.url}
          attribution={currentLayer.attribution}
          maxZoom={currentLayer.maxZoom}
        />

        {/* Satellite Labels Overlay */}
        {currentLayer.id === 'satellite' && showSatelliteLabels && currentLayer.labelsUrl && (
          <TileLayer
            key="satellite-labels"
            url={currentLayer.labelsUrl}
            attribution={currentLayer.labelsAttribution}
            maxZoom={currentLayer.maxZoom}
            pane="overlayPane"
          />
        )}

        {/* User Current Location */}
        <UserLocationMarker location={userLocation} />

        {/* Search & Nearby Result Markers */}
        {displayMarkers.map((place) => {
          const isSelected =
            selectedPlace &&
            (selectedPlace.id === place.id ||
              (Math.abs(selectedPlace.lat - place.lat) < 0.00005 &&
                Math.abs(selectedPlace.lng - place.lng) < 0.00005));
          if (isSelected) return null; // Rendered as elevated primary marker below
          return (
            <LocationMarker
              key={place.id}
              place={place}
              isSelected={false}
              onSelect={(p) => selectPlace(p, { flyTo: true, recordRecent: true })}
              onDirections={(p) => openDirectionsWithPlace(p, false)}
            />
          );
        })}

        {/* Primary Selected Place / Dropped Pin Marker */}
        {selectedPlace && activePanel !== 'directions' && (
          <LocationMarker
            key={`selected-${selectedPlace.id}`}
            place={selectedPlace}
            isSelected={true}
            onSelect={(p) => selectPlace(p, { flyTo: false, recordRecent: false })}
            onDirections={(p) => openDirectionsWithPlace(p, false)}
          />
        )}

        {/* Alternative Routes (unselected) */}
        {routes.map((route, idx) => {
          if (idx === selectedRouteIndex || !route.coordinates?.length) return null;
          return (
            <Polyline
              key={`alt-${route.id}`}
              positions={route.coordinates}
              pathOptions={{
                color: '#70757a',
                weight: 6,
                opacity: 0.72,
              }}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e);
                  setSelectedRouteIndex(idx);
                },
              }}
            />
          );
        })}

        {/* Active Route Casing + Fill */}
        {activeRoute && activeRoute.coordinates?.length > 0 && (
          <>
            <Polyline
              key={`casing-${activeRoute.id}`}
              positions={activeRoute.coordinates}
              pathOptions={{
                color: '#1557B0',
                weight: 9,
                opacity: 0.9,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              key={`fill-${activeRoute.id}`}
              positions={activeRoute.coordinates}
              pathOptions={{
                color: '#4285F4',
                weight: 6,
                opacity: 1,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </>
        )}

        {/* Highlighted Turn-by-Turn Step Node */}
        {highlightedStep?.location && (
          <CircleMarker
            center={highlightedStep.location}
            radius={9}
            pathOptions={{
              color: '#ffffff',
              weight: 3,
              fillColor: '#FBBC04',
              fillOpacity: 1,
            }}
          >
            <Tooltip permanent direction="top" offset={[0, -8]}>
              {highlightedStep.instruction}
            </Tooltip>
          </CircleMarker>
        )}

        {/* Directions Origin (A) & Destination (B) Markers */}
        {activePanel === 'directions' && origin && (
          <LocationMarker
            place={origin}
            badge="A"
            customColor="#188038"
            onSelect={(p) => selectPlace(p, { flyTo: true, recordRecent: false })}
          />
        )}
        {activePanel === 'directions' && destination && (
          <LocationMarker
            place={destination}
            badge="B"
            customColor="#EA4335"
            onSelect={(p) => selectPlace(p, { flyTo: true, recordRecent: false })}
          />
        )}

        {/* Distance Measurement Polyline & Points */}
        {measurePoints.length > 1 && (
          <Polyline
            positions={measurePoints.map((p) => [p.lat, p.lng])}
            pathOptions={{
              color: '#202124',
              weight: 3,
              dashArray: '8, 6',
            }}
          />
        )}
        {measureSegments.map((pt, idx) => (
          <CircleMarker
            key={`measure-${idx}-${pt.lat}-${pt.lng}`}
            center={[pt.lat, pt.lng]}
            radius={6}
            pathOptions={{
              color: '#202124',
              weight: 2.5,
              fillColor: '#ffffff',
              fillOpacity: 1,
            }}
          >
            {idx > 0 && (
              <Tooltip permanent direction="top" offset={[0, -8]}>
                {formatDistance(pt.cumulativeMeters)}
              </Tooltip>
            )}
          </CircleMarker>
        ))}
      </MapContainer>

      {/* Subtle Live Coordinates & Zoom Pill */}
      {cursorCoords && (
        <div className="gm-coord-pill" aria-hidden="true">
          <span>{formatCoords(cursorCoords.lat, cursorCoords.lng, 5)}</span>
          <span className="gm-coord-pill__sep">|</span>
          <span>Zoom {mapZoom}</span>
        </div>
      )}
    </div>
  );
}
