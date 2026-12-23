import { useMemo } from 'react';
import {
  MapPin,
  Navigation,
  Bookmark,
  Phone,
  Globe,
  Loader2,
  X,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { getCategoryMeta, NEARBY_CATEGORIES } from '../assets/categoryIcons';
import { formatDistance } from '../utils/formatters';
import './SearchResultsPanel.css';

const RADIUS_OPTIONS = [
  { value: 1500, label: '1.5 km' },
  { value: 3500, label: '3.5 km' },
  { value: 7000, label: '7 km' },
];

export default function SearchResultsPanel() {
  const {
    searchQuery,
    searchResults,
    isSearching,
    searchError,
    activeNearbyCategory,
    nearbyResults,
    nearbyLoading,
    nearbyError,
    nearbyRadius,
    setNearbyRadius,
    nearbyOnlyContactable,
    setNearbyOnlyContactable,
    searchNearbyCategory,
    selectPlace,
    openDirectionsWithPlace,
    isPlaceSaved,
    toggleSavePlace,
    closeSidebarPanel,
  } = useMapContext();

  const isNearbyMode = Boolean(activeNearbyCategory);
  const categoryObj = NEARBY_CATEGORIES.find((c) => c.id === activeNearbyCategory);
  const loading = isNearbyMode ? nearbyLoading : isSearching;
  const error = isNearbyMode ? nearbyError : searchError;

  const filteredList = useMemo(() => {
    const raw = isNearbyMode ? nearbyResults : searchResults;
    if (isNearbyMode && nearbyOnlyContactable) {
      return raw.filter((item) => Boolean(item.phone || item.website));
    }
    return raw;
  }, [isNearbyMode, nearbyOnlyContactable, nearbyResults, searchResults]);

  const handleRadiusChange = (newRadius) => {
    setNearbyRadius(newRadius);
    if (activeNearbyCategory) {
      searchNearbyCategory(activeNearbyCategory, newRadius);
    }
  };

  return (
    <div className="gm-results-panel">
      <div className="gm-panel-header">
        <div>
          <h2 className="gm-panel-header__title">
            {isNearbyMode
              ? `Nearby ${categoryObj?.label || 'Places'}`
              : searchQuery
              ? `Results for "${searchQuery}"`
              : 'Search results'}
          </h2>
          {!loading && (
            <p className="gm-panel-header__sub">
              {filteredList.length} {filteredList.length === 1 ? 'place' : 'places'} found
            </p>
          )}
        </div>
        <button
          type="button"
          className="gm-icon-btn"
          onClick={closeSidebarPanel}
          aria-label="Close results"
        >
          <X size={19} />
        </button>
      </div>

      {/* Search Filters Bar for Nearby Search */}
      {isNearbyMode && (
        <div className="gm-filters-bar">
          <div className="gm-filters-bar__group">
            <SlidersHorizontal size={13} className="gm-filters-bar__icon" />
            {RADIUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`gm-filter-chip ${nearbyRadius === opt.value ? 'gm-filter-chip--active' : ''}`}
                onClick={() => handleRadiusChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`gm-filter-chip ${nearbyOnlyContactable ? 'gm-filter-chip--active' : ''}`}
            onClick={() => setNearbyOnlyContactable((prev) => !prev)}
            title="Show only places with phone or website metadata"
          >
            Has contact info
          </button>
        </div>
      )}

      <div className="gm-panel-scroll">
        {loading && (
          <div className="gm-results-state">
            <Loader2 size={24} className="spin-icon" style={{ color: '#1a73e8' }} />
            <span>{isNearbyMode ? 'Finding nearby places...' : 'Searching map...'}</span>
          </div>
        )}

        {!loading && error && (
          <div className="gm-results-state gm-results-state--error">
            <AlertCircle size={22} />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && filteredList.length === 0 && (
          <div className="gm-empty-state">
            <div className="gm-empty-state__icon">
              <MapPin size={26} />
            </div>
            <h3>No places found</h3>
            <p>
              {isNearbyMode
                ? 'Try expanding the search radius or panning the map to a populated area.'
                : 'Try a broader city, street address, or landmark name.'}
            </p>
          </div>
        )}

        {!loading && filteredList.length > 0 && (
          <ul className="gm-results-list">
            {filteredList.map((place) => {
              const meta = getCategoryMeta(place.category || place.type);
              const saved = isPlaceSaved(place);

              return (
                <li key={place.id} className="gm-result-card">
                  <button
                    type="button"
                    className="gm-result-card__main"
                    onClick={() => selectPlace(place, { flyTo: true, recordRecent: true })}
                  >
                    <div className="gm-result-card__header">
                      <span
                        className="gm-result-card__dot"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="gm-result-card__title">{place.name}</span>
                    </div>

                    <div className="gm-result-card__meta">
                      <span>{place.typeLabel || meta.label}</span>
                      {typeof place.distanceMeters === 'number' && (
                        <span> &bull; {formatDistance(place.distanceMeters)}</span>
                      )}
                      {place.openingHours && (
                        <span className="gm-result-card__hours"> &bull; {place.openingHours}</span>
                      )}
                    </div>

                    <div className="gm-result-card__address">{place.address}</div>

                    {(place.phone || place.website) && (
                      <div className="gm-result-card__tags">
                        {place.phone && (
                          <span className="gm-result-tag">
                            <Phone size={11} /> {place.phone}
                          </span>
                        )}
                        {place.website && (
                          <span className="gm-result-tag">
                            <Globe size={11} /> Website
                          </span>
                        )}
                      </div>
                    )}
                  </button>

                  <div className="gm-result-card__actions">
                    <button
                      type="button"
                      className="gm-result-action-btn gm-result-action-btn--blue"
                      onClick={() => openDirectionsWithPlace(place, false)}
                      title="Directions"
                    >
                      <Navigation size={15} />
                      <span>Directions</span>
                    </button>
                    <button
                      type="button"
                      className={`gm-result-action-btn ${saved ? 'gm-result-action-btn--saved' : ''}`}
                      onClick={() => toggleSavePlace(place)}
                      title={saved ? 'Saved' : 'Save place'}
                      aria-label={saved ? 'Saved' : 'Save place'}
                    >
                      <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
