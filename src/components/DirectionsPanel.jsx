import { useEffect, useState } from 'react';
import {
  Car,
  Footprints,
  Bike,
  ArrowUpDown,
  X,
  LocateFixed,
  Loader2,
  MapPin,
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  RotateCw,
  Flag,
  Navigation,
  Undo2,
  AlertCircle,
  Crosshair,
  Bookmark,
} from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { useDebounce } from '../hooks/useDebounce';
import { searchPlaces } from '../services/nominatimService';
import { TRAVEL_MODES } from '../services/osrmService';
import { formatCoords, formatDistance, formatDuration } from '../utils/formatters';
import RouteSelector from './RouteSelector';
import './DirectionsPanel.css';

const MODE_ICONS = {
  driving: Car,
  walking: Footprints,
  cycling: Bike,
};

function StepIcon({ type }) {
  switch (type) {
    case 'turn-left':
      return <CornerUpLeft size={16} />;
    case 'turn-right':
      return <CornerUpRight size={16} />;
    case 'roundabout':
      return <RotateCw size={16} />;
    case 'uturn':
      return <Undo2 size={16} />;
    case 'arrive':
      return <Flag size={16} />;
    case 'depart':
      return <Navigation size={16} />;
    default:
      return <ArrowUp size={16} />;
  }
}

function LocationField({
  placeholder,
  valuePlace,
  onSelectPlace,
  onUseCurrentLocation,
  onChooseOnMap,
  isPickingOnMap,
  detectingLocation,
  dotType,
  savedPlaces = [],
}) {
  const { mapBoundsRef } = useMapContext();
  const [text, setText] = useState(valuePlace?.name || '');
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const debouncedText = useDebounce(text, 400);

  useEffect(() => {
    setText(valuePlace?.name || '');
  }, [valuePlace]);

  useEffect(() => {
    const trimmed = debouncedText.trim();
    if (!focused || trimmed.length < 2 || trimmed === valuePlace?.name) {
      setSuggestions([]);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    searchPlaces(trimmed, {
      limit: 5,
      viewbox: mapBoundsRef.current,
      signal: controller.signal,
    })
      .then((res) => setSuggestions(res))
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedText, focused, mapBoundsRef, valuePlace?.name]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      const results = await searchPlaces(text.trim(), { limit: 1, viewbox: mapBoundsRef.current });
      if (results[0]) {
        onSelectPlace(results[0]);
        setFocused(false);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gm-dir-field-wrap">
      <form
        onSubmit={handleSubmit}
        className={`gm-dir-input-box ${isPickingOnMap ? 'gm-dir-input-box--picking' : ''}`}
      >
        <span className={`gm-dir-dot gm-dir-dot--${dotType}`} />
        <input
          type="text"
          className="gm-dir-input"
          placeholder={isPickingOnMap ? 'Click anywhere on the map...' : placeholder}
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          onChange={(e) => setText(e.target.value)}
        />
        {loading && <Loader2 size={15} className="spin-icon gm-dir-input-spinner" />}
        {text && !loading && (
          <button
            type="button"
            className="gm-dir-clear-btn"
            onClick={() => {
              setText('');
              onSelectPlace(null);
            }}
            aria-label={`Clear ${placeholder}`}
          >
            <X size={14} />
          </button>
        )}
      </form>

      {focused && (
        <div className="gm-dir-dropdown">
          {onUseCurrentLocation && (
            <button
              type="button"
              className="gm-dir-dropdown__item gm-dir-dropdown__item--blue"
              onMouseDown={(e) => {
                e.preventDefault();
                setFocused(false);
                onUseCurrentLocation();
              }}
            >
              {detectingLocation ? <Loader2 size={15} className="spin-icon" /> : <LocateFixed size={15} />}
              <span>Your location</span>
            </button>
          )}

          {onChooseOnMap && (
            <button
              type="button"
              className="gm-dir-dropdown__item gm-dir-dropdown__item--blue"
              onMouseDown={(e) => {
                e.preventDefault();
                setFocused(false);
                onChooseOnMap();
              }}
            >
              <Crosshair size={15} />
              <span>Choose on map</span>
            </button>
          )}

          {suggestions.length === 0 && savedPlaces.slice(0, 3).map((saved) => (
            <button
              key={`saved-${saved.id}`}
              type="button"
              className="gm-dir-dropdown__item"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectPlace(saved);
                setText(saved.name);
                setFocused(false);
              }}
            >
              <Bookmark size={15} className="gm-dir-dropdown__pin" />
              <div className="gm-dir-dropdown__text">
                <div className="gm-dir-dropdown__name">{saved.name}</div>
                <div className="gm-dir-dropdown__addr">{saved.address}</div>
              </div>
            </button>
          ))}

          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              className="gm-dir-dropdown__item"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectPlace(item);
                setText(item.name);
                setFocused(false);
              }}
            >
              <MapPin size={15} className="gm-dir-dropdown__pin" />
              <div className="gm-dir-dropdown__text">
                <div className="gm-dir-dropdown__name">{item.name}</div>
                <div className="gm-dir-dropdown__addr">{item.address}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DirectionsPanel() {
  const {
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
    swapDirectionsLocations,
    clearDirections,
    closeSidebarPanel,
    detectUserLocation,
    geoLoading,
    triggerFlyTo,
    pickingMapTarget,
    setPickingMapTarget,
    savedPlaces,
    showToast,
  } = useMapContext();

  const activeRoute = routes[selectedRouteIndex] || null;

  const handleUseMyLocationForOrigin = async () => {
    const coords = await detectUserLocation();
    if (coords) {
      setOrigin({
        id: 'user-location',
        name: 'Your location',
        address: formatCoords(coords.lat, coords.lng),
        lat: coords.lat,
        lng: coords.lng,
        source: 'geolocation',
      });
    }
  };

  const handleStepClick = (step, idx) => {
    setActiveStepIndex(idx);
    if (step.location) {
      triggerFlyTo({ center: step.location, zoom: 17 });
    }
  };

  return (
    <div className="gm-directions">
      {/* Blue/White Header Bar */}
      <div className="gm-directions__top">
        <div className="gm-directions__modes" role="tablist" aria-label="Travel mode">
          {TRAVEL_MODES.map((mode) => {
            const Icon = MODE_ICONS[mode.id] || Car;
            const isSelected = travelMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`gm-mode-btn ${isSelected ? 'gm-mode-btn--active' : ''}`}
                onClick={() => setTravelMode(mode.id)}
                title={mode.label}
              >
                <Icon size={18} />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="gm-directions__close"
          onClick={() => {
            clearDirections();
            closeSidebarPanel();
          }}
          title="Close directions"
          aria-label="Close directions"
        >
          <X size={19} />
        </button>
      </div>

      {/* Origin / Destination Inputs */}
      <div className="gm-directions__inputs-row">
        <div className="gm-directions__inputs-col">
          <LocationField
            placeholder="Choose starting point"
            valuePlace={origin}
            onSelectPlace={(p) => {
              setPickingMapTarget(null);
              setOrigin(p);
            }}
            onUseCurrentLocation={handleUseMyLocationForOrigin}
            onChooseOnMap={() => {
              setPickingMapTarget('origin');
              showToast('Click anywhere on the map to set starting point', 'info');
            }}
            isPickingOnMap={pickingMapTarget === 'origin'}
            detectingLocation={geoLoading}
            dotType="origin"
            savedPlaces={savedPlaces}
          />
          <LocationField
            placeholder="Choose destination"
            valuePlace={destination}
            onSelectPlace={(p) => {
              setPickingMapTarget(null);
              setDestination(p);
            }}
            onChooseOnMap={() => {
              setPickingMapTarget('destination');
              showToast('Click anywhere on the map to set destination', 'info');
            }}
            isPickingOnMap={pickingMapTarget === 'destination'}
            dotType="destination"
            savedPlaces={savedPlaces}
          />
        </div>

        <button
          type="button"
          className="gm-swap-btn"
          onClick={swapDirectionsLocations}
          title="Swap starting point and destination"
          aria-label="Swap starting point and destination"
        >
          <ArrowUpDown size={17} />
        </button>
      </div>

      {/* Body: Loading / Error / Routes / Steps */}
      <div className="gm-directions__body">
        {routeLoading && (
          <div className="gm-directions__status">
            <Loader2 size={20} className="spin-icon" />
            <span>Finding best routes...</span>
          </div>
        )}

        {!routeLoading && routeError && (
          <div className="gm-directions__error">
            <AlertCircle size={18} />
            <span>{routeError}</span>
          </div>
        )}

        {!routeLoading && !routeError && (!origin || !destination) && (
          <div className="gm-directions__empty">
            <p>Select a starting point and destination to calculate routes, travel time, and turn-by-turn directions.</p>
          </div>
        )}

        {!routeLoading && routes.length > 0 && (
          <>
            <RouteSelector
              routes={routes}
              selectedRouteIndex={selectedRouteIndex}
              onSelectRoute={(idx) => {
                setSelectedRouteIndex(idx);
                setActiveStepIndex(null);
              }}
              travelMode={travelMode}
            />

            {activeRoute && (
              <div className="gm-steps-section">
                <div className="gm-steps-section__header">
                  <span>
                    Directions ({formatDuration(activeRoute.duration)} &bull;{' '}
                    {formatDistance(activeRoute.distance)})
                  </span>
                </div>

                <ol className="gm-steps-list">
                  {activeRoute.steps.map((step, idx) => {
                    const isActive = idx === activeStepIndex;
                    return (
                      <li key={`step-${idx}`}>
                        <button
                          type="button"
                          className={`gm-step-item ${isActive ? 'gm-step-item--active' : ''}`}
                          onClick={() => handleStepClick(step, idx)}
                        >
                          <span className="gm-step-item__icon">
                            <StepIcon type={step.iconType} />
                          </span>
                          <span className="gm-step-item__content">
                            <span className="gm-step-item__text">{step.instruction}</span>
                            {step.distance > 0 && (
                              <span className="gm-step-item__meta">
                                {formatDistance(step.distance)}
                                {step.duration > 0 ? ` (${formatDuration(step.duration)})` : ''}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
