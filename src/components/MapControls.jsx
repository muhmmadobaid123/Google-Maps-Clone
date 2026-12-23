import {
  Plus,
  Minus,
  LocateFixed,
  Loader2,
  Maximize2,
  Minimize2,
  Compass,
  Ruler,
} from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import './MapControls.css';

export default function MapControls() {
  const {
    mapInstanceRef,
    mapZoom,
    userLocation,
    geoLoading,
    detectUserLocation,
    isFullscreen,
    toggleFullscreen,
    isMeasuring,
    toggleMeasureMode,
    triggerFlyTo,
  } = useMapContext();

  const handleZoomIn = () => {
    const map = mapInstanceRef.current;
    if (map) {
      map.zoomIn();
    }
  };

  const handleZoomOut = () => {
    const map = mapInstanceRef.current;
    if (map) {
      map.zoomOut();
    }
  };

  const handleResetView = () => {
    if (userLocation) {
      triggerFlyTo({ center: [userLocation.lat, userLocation.lng], zoom: 14 });
    } else {
      triggerFlyTo({ center: [37.7749, -122.4194], zoom: 13 });
    }
  };

  return (
    <div className="gm-map-controls" aria-label="Map controls">
      <button
        type="button"
        className={`gm-ctrl-btn ${isMeasuring ? 'gm-ctrl-btn--active' : ''}`}
        onClick={toggleMeasureMode}
        title="Measure distance"
        aria-label="Measure distance"
      >
        <Ruler size={18} />
      </button>

      <button
        type="button"
        className="gm-ctrl-btn"
        onClick={handleResetView}
        title="Reset map view"
        aria-label="Reset map view"
      >
        <Compass size={19} />
      </button>

      <button
        type="button"
        className={`gm-ctrl-btn ${userLocation ? 'gm-ctrl-btn--located' : ''}`}
        onClick={detectUserLocation}
        disabled={geoLoading}
        title="Show your location"
        aria-label="Show your location"
      >
        {geoLoading ? <Loader2 size={19} className="spin-icon" /> : <LocateFixed size={19} />}
      </button>

      <div className="gm-zoom-stack">
        <button
          type="button"
          className="gm-zoom-stack__btn"
          onClick={handleZoomIn}
          disabled={mapZoom >= 19}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <Plus size={19} />
        </button>
        <div className="gm-zoom-stack__divider" />
        <button
          type="button"
          className="gm-zoom-stack__btn"
          onClick={handleZoomOut}
          disabled={mapZoom <= 2}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <Minus size={19} />
        </button>
      </div>

      <button
        type="button"
        className="gm-ctrl-btn"
        onClick={toggleFullscreen}
        title={isFullscreen ? 'Exit full screen' : 'Full screen'}
        aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
      >
        {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
      </button>
    </div>
  );
}
