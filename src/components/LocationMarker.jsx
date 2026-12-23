import { useMemo } from 'react';
import L from 'leaflet';
import { Marker, Popup, Circle } from 'react-leaflet';
import { Navigation, ExternalLink } from 'lucide-react';
import { getCategoryMeta } from '../assets/categoryIcons';
import { formatCoords, formatDistance } from '../utils/formatters';
import './LocationMarker.css';

function createPinIcon({ color = '#EA4335', scale = 1, badge = null, isSelected = false }) {
  const width = Math.round(30 * scale);
  const height = Math.round(40 * scale);
  const ringColor = isSelected ? '#202124' : '#ffffff';

  const html = badge
    ? `
      <div class="gm-pin-badge" style="background:${color}; width:${Math.round(28 * scale)}px; height:${Math.round(28 * scale)}px; border:2.5px solid #fff;">
        <span>${badge}</span>
      </div>
    `
    : `
      <svg class="gm-pin-svg ${isSelected ? 'gm-pin-svg--selected' : ''}" width="${width}" height="${height}" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 1C7.716 1 1 7.716 1 16C1 26.8 14.32 39.77 15.23 40.63C15.66 41.04 16.34 41.04 16.77 40.63C17.68 39.77 31 26.8 31 16C31 7.716 24.284 1 16 1Z" fill="${color}" stroke="${ringColor}" stroke-width="2"/>
        <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
      </svg>
    `;

  return L.divIcon({
    className: 'gm-custom-div-icon',
    html,
    iconSize: badge ? [28 * scale, 28 * scale] : [width, height],
    iconAnchor: badge ? [14 * scale, 14 * scale] : [width / 2, height - 2],
    popupAnchor: [0, badge ? -14 * scale : -height + 6],
  });
}

function createUserLocationIcon() {
  return L.divIcon({
    className: 'gm-custom-div-icon',
    html: `
      <div class="gm-user-location-wrapper">
        <div class="gm-user-location-pulse"></div>
        <div class="gm-user-location-dot"></div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export function UserLocationMarker({ location }) {
  const icon = useMemo(() => createUserLocationIcon(), []);

  if (!location) return null;

  return (
    <>
      {typeof location.accuracy === 'number' && location.accuracy > 0 && (
        <Circle
          center={[location.lat, location.lng]}
          radius={Math.min(location.accuracy, 500)}
          pathOptions={{
            color: '#1A73E8',
            fillColor: '#4285F4',
            fillOpacity: 0.14,
            weight: 1,
          }}
        />
      )}
      <Marker position={[location.lat, location.lng]} icon={icon} zIndexOffset={900}>
        <Popup>
          <div className="gm-marker-popup">
            <div className="gm-marker-popup__badge gm-marker-popup__badge--blue">Current Location</div>
            <h4 className="gm-marker-popup__title">You are here</h4>
            <p className="gm-marker-popup__coords">{formatCoords(location.lat, location.lng, 5)}</p>
          </div>
        </Popup>
      </Marker>
    </>
  );
}

export default function LocationMarker({
  place,
  isSelected = false,
  badge = null,
  customColor = null,
  onSelect,
  onDirections,
}) {
  const categoryMeta = getCategoryMeta(place?.category || place?.type);
  const color = customColor || (isSelected ? '#EA4335' : categoryMeta.color || '#EA4335');

  const icon = useMemo(
    () =>
      createPinIcon({
        color,
        scale: isSelected ? 1.18 : badge ? 1 : 0.92,
        badge,
        isSelected,
      }),
    [color, isSelected, badge]
  );

  if (!place || typeof place.lat !== 'number' || typeof place.lng !== 'number') {
    return null;
  }

  return (
    <Marker
      position={[place.lat, place.lng]}
      icon={icon}
      zIndexOffset={isSelected ? 800 : badge ? 700 : 300}
      eventHandlers={{
        click: () => {
          if (onSelect) onSelect(place);
        },
      }}
    >
      <Popup>
        <div className="gm-marker-popup">
          <div className="gm-marker-popup__type" style={{ color: categoryMeta.color }}>
            {place.typeLabel || categoryMeta.label}
            {typeof place.distanceMeters === 'number' && (
              <span className="gm-marker-popup__dist"> &bull; {formatDistance(place.distanceMeters)}</span>
            )}
          </div>
          <h4 className="gm-marker-popup__title">{place.name}</h4>
          <p className="gm-marker-popup__address">{place.address}</p>
          <p className="gm-marker-popup__coords">{formatCoords(place.lat, place.lng, 5)}</p>

          <div className="gm-marker-popup__actions">
            {onSelect && (
              <button
                type="button"
                className="gm-popup-btn gm-popup-btn--secondary"
                onClick={() => onSelect(place)}
              >
                <ExternalLink size={13} />
                <span>Details</span>
              </button>
            )}
            {onDirections && (
              <button
                type="button"
                className="gm-popup-btn gm-popup-btn--primary"
                onClick={() => onDirections(place)}
              >
                <Navigation size={13} />
                <span>Directions</span>
              </button>
            )}
          </div>
        </div>
      </Popup>
    </Marker>
  );
}
