import {
  MapPin,
  Clock,
  Search,
  Loader2,
  X,
  Building2,
  Utensils,
  Globe,
} from 'lucide-react';
import { formatRelativeTime } from '../utils/formatters';
import './SearchSuggestions.css';

function getSuggestionIcon(item) {
  const cat = (item?.category || item?.type || '').toLowerCase();
  if (/restaurant|cafe|food/.test(cat)) return Utensils;
  if (/city|country|state|administrative/.test(cat)) return Globe;
  if (/building|office|hotel|hospital/.test(cat)) return Building2;
  return MapPin;
}

export default function SearchSuggestions({
  query,
  suggestions,
  loading,
  error,
  recentSearches,
  highlightedIndex,
  onSelectSuggestion,
  onSelectRecent,
  onRemoveRecent,
  onSubmitQuery,
}) {
  const trimmed = (query || '').trim();

  return (
    <div className="gm-suggestions" role="listbox" aria-label="Search suggestions">
      <div className="gm-suggestions__divider" />

      {trimmed ? (
        <>
          {loading && (
            <div className="gm-suggestions__status">
              <Loader2 size={16} className="spin-icon" />
              <span>Searching places...</span>
            </div>
          )}

          {!loading && error && (
            <div className="gm-suggestions__status gm-suggestions__status--error">
              <span>{error}</span>
            </div>
          )}

          {!loading && suggestions.length > 0 && (
            <ul className="gm-suggestions__list">
              {suggestions.map((item, idx) => {
                const Icon = getSuggestionIcon(item);
                const isActive = idx === highlightedIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`gm-suggestion-item ${isActive ? 'gm-suggestion-item--active' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectSuggestion(item);
                      }}
                    >
                      <span className="gm-suggestion-item__icon">
                        <Icon size={18} />
                      </span>
                      <span className="gm-suggestion-item__text">
                        <span className="gm-suggestion-item__primary">{item.name}</span>
                        <span className="gm-suggestion-item__secondary">{item.address}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {!loading && !error && suggestions.length === 0 && (
            <div className="gm-suggestions__status">
              <span>No instant matches. Press Enter to search "{trimmed}".</span>
            </div>
          )}

          <button
            type="button"
            className="gm-suggestion-search-all"
            onMouseDown={(e) => {
              e.preventDefault();
              onSubmitQuery(trimmed);
            }}
          >
            <Search size={16} />
            <span>Search all results for "{trimmed}"</span>
          </button>
        </>
      ) : (
        <>
          {recentSearches.length > 0 ? (
            <div className="gm-suggestions__recents">
              <div className="gm-suggestions__section-label">Recent</div>
              <ul className="gm-suggestions__list">
                {recentSearches.slice(0, 6).map((item, idx) => (
                  <li key={item.id} className="gm-suggestion-recent-row">
                    <button
                      type="button"
                      role="option"
                      aria-selected={idx === highlightedIndex}
                      className={`gm-suggestion-item ${idx === highlightedIndex ? 'gm-suggestion-item--active' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectRecent(item);
                      }}
                    >
                      <span className="gm-suggestion-item__icon gm-suggestion-item__icon--muted">
                        <Clock size={17} />
                      </span>
                      <span className="gm-suggestion-item__text">
                        <span className="gm-suggestion-item__primary">{item.query}</span>
                        {item.place?.address && (
                          <span className="gm-suggestion-item__secondary">{item.place.address}</span>
                        )}
                      </span>
                      <span className="gm-suggestion-item__time">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="gm-suggestion-remove"
                      title="Remove recent search"
                      aria-label={`Remove ${item.query}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onRemoveRecent(item.id);
                      }}
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="gm-suggestions__status">
              <span>Search cities, addresses, landmarks, or coordinates (e.g. 48.8584, 2.2945)</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
