import { Ruler, Undo2, Trash2, X } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { formatDistance } from '../utils/formatters';
import './MeasureToolBanner.css';

export default function MeasureToolBanner() {
  const {
    isMeasuring,
    measurePoints,
    measureTotalMeters,
    undoMeasurePoint,
    clearMeasurePoints,
    toggleMeasureMode,
  } = useMapContext();

  if (!isMeasuring) return null;

  const miles = (measureTotalMeters / 1609.344).toFixed(2);

  return (
    <div className="gm-measure-banner" role="region" aria-label="Measure distance">
      <div className="gm-measure-banner__top">
        <div className="gm-measure-banner__title-row">
          <Ruler size={18} className="gm-measure-banner__icon" />
          <span className="gm-measure-banner__title">Measure distance</span>
        </div>
        <button
          type="button"
          className="gm-measure-banner__close"
          onClick={toggleMeasureMode}
          aria-label="Close distance measurement"
          title="Close measure distance"
        >
          <X size={18} />
        </button>
      </div>

      <p className="gm-measure-banner__hint">
        {measurePoints.length === 0
          ? 'Click on the map to add your first point'
          : measurePoints.length === 1
          ? 'Click another point on the map to measure distance'
          : `${measurePoints.length} points selected`}
      </p>

      <div className="gm-measure-banner__bottom">
        <div className="gm-measure-banner__stats">
          <span className="gm-measure-banner__label">Total distance:</span>
          <span className="gm-measure-banner__value">
            {formatDistance(measureTotalMeters)}
          </span>
          <span className="gm-measure-banner__miles">({miles} mi)</span>
        </div>

        <div className="gm-measure-banner__actions">
          <button
            type="button"
            className="gm-measure-action"
            onClick={undoMeasurePoint}
            disabled={measurePoints.length === 0}
            title="Undo last point"
          >
            <Undo2 size={14} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            className="gm-measure-action"
            onClick={clearMeasurePoints}
            disabled={measurePoints.length === 0}
            title="Clear all points"
          >
            <Trash2 size={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
}
