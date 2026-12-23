import { Bookmark, MapPin, Navigation, Trash2, X } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { formatCoords, formatRelativeTime } from '../utils/formatters';
import './SavedPlaces.css';

export default function SavedPlaces() {
  const {
    savedPlaces,
    selectPlace,
    openDirectionsWithPlace,
    removeSavedPlace,
    closeSidebarPanel,
  } = useMapContext();

  return (
    <div className="gm-panel-list">
      <div className="gm-panel-header">
        <div>
          <h2 className="gm-panel-header__title">Saved places</h2>
          <p className="gm-panel-header__sub">{savedPlaces.length} saved</p>
        </div>
        <button
          type="button"
          className="gm-icon-btn"
          onClick={closeSidebarPanel}
          aria-label="Close saved places"
        >
          <X size={19} />
        </button>
      </div>

      <div className="gm-panel-scroll">
        {savedPlaces.length === 0 ? (
          <div className="gm-empty-state">
            <div className="gm-empty-state__icon">
              <Bookmark size={28} />
            </div>
            <h3>No saved places yet</h3>
            <p>Search for any place or click the map to drop a pin, then press Save to bookmark it here.</p>
          </div>
        ) : (
          <ul className="gm-place-cards">
            {savedPlaces.map((place) => (
              <li key={place.id} className="gm-place-card">
                <button
                  type="button"
                  className="gm-place-card__main"
                  onClick={() => selectPlace(place, { flyTo: true, recordRecent: false })}
                >
                  <span className="gm-place-card__pin">
                    <MapPin size={18} />
                  </span>
                  <span className="gm-place-card__body">
                    <span className="gm-place-card__name">{place.name}</span>
                    <span className="gm-place-card__addr">{place.address}</span>
                    <span className="gm-place-card__meta">
                      {formatCoords(place.lat, place.lng, 4)}
                      {place.savedAt ? ` • Saved ${formatRelativeTime(place.savedAt)}` : ''}
                    </span>
                  </span>
                </button>

                <div className="gm-place-card__actions">
                  <button
                    type="button"
                    className="gm-card-icon-btn gm-card-icon-btn--blue"
                    onClick={() => openDirectionsWithPlace(place, false)}
                    title="Directions"
                    aria-label={`Directions to ${place.name}`}
                  >
                    <Navigation size={15} />
                  </button>
                  <button
                    type="button"
                    className="gm-card-icon-btn gm-card-icon-btn--danger"
                    onClick={() => removeSavedPlace(place.id)}
                    title="Remove from saved"
                    aria-label={`Remove ${place.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
