import { Car, Footprints, Bike } from 'lucide-react';
import { formatDistance, formatDuration } from '../utils/formatters';
import './RouteSelector.css';

const MODE_META = {
  driving: { label: 'Driving', Icon: Car },
  walking: { label: 'Walking', Icon: Footprints },
  cycling: { label: 'Cycling', Icon: Bike },
};

export default function RouteSelector({
  routes = [],
  selectedRouteIndex = 0,
  onSelectRoute,
  travelMode = 'driving',
}) {
  if (!routes || routes.length === 0) return null;

  const { Icon = Car, label: modeLabel } = MODE_META[travelMode] || MODE_META.driving;

  return (
    <div className="gm-route-selector" role="radiogroup" aria-label="Available routes">
      {routes.map((route, idx) => {
        const isSelected = idx === selectedRouteIndex;
        return (
          <button
            key={route.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            className={`gm-route-card ${isSelected ? 'gm-route-card--selected' : ''}`}
            onClick={() => onSelectRoute(idx)}
          >
            <div className="gm-route-card__left">
              <div className="gm-route-card__title-row">
                <Icon size={16} className="gm-route-card__mode-icon" />
                <span className="gm-route-card__summary">
                  via {route.summary || `${modeLabel} route ${idx + 1}`}
                </span>
              </div>
              <div className="gm-route-card__sub">
                {idx === 0 && <span className="gm-route-badge">Fastest route</span>}
                <span>{formatDistance(route.distance)}</span>
              </div>
            </div>

            <div className="gm-route-card__right">
              <span className="gm-route-card__duration">{formatDuration(route.duration)}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
