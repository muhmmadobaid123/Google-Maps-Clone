import { useState } from 'react';
import { Clock, MapPin, Search, Trash2, X } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { formatRelativeTime } from '../utils/formatters';
import './RecentSearches.css';

export default function RecentSearches() {
  const {
    recentSearches,
    recentLocations,
    removeRecentSearch,
    clearAllRecentSearches,
    clearAllRecentLocations,
    setSearchQuery,
    runSearch,
    selectPlace,
    closeSidebarPanel,
  } = useMapContext();

  const [tab, setTab] = useState('searches');

  return (
    <div className="gm-panel-list">
      <div className="gm-panel-header">
        <div>
          <h2 className="gm-panel-header__title">Recents</h2>
          <p className="gm-panel-header__sub">Search history & visited locations</p>
        </div>
        <button
          type="button"
          className="gm-icon-btn"
          onClick={closeSidebarPanel}
          aria-label="Close recents"
        >
          <X size={19} />
        </button>
      </div>

      <div className="gm-recents-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'searches'}
          className={`gm-recents-tab ${tab === 'searches' ? 'gm-recents-tab--active' : ''}`}
          onClick={() => setTab('searches')}
        >
          Searches ({recentSearches.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'locations'}
          className={`gm-recents-tab ${tab === 'locations' ? 'gm-recents-tab--active' : ''}`}
          onClick={() => setTab('locations')}
        >
          Locations ({recentLocations.length})
        </button>
      </div>

      <div className="gm-panel-scroll">
        {tab === 'searches' ? (
          recentSearches.length === 0 ? (
            <div className="gm-empty-state">
              <div className="gm-empty-state__icon">
                <Search size={26} />
              </div>
              <h3>No recent searches</h3>
              <p>Your search queries will appear here for quick one-click access.</p>
            </div>
          ) : (
            <>
              <div className="gm-recents-toolbar">
                <button
                  type="button"
                  className="gm-recents-clear-btn"
                  onClick={clearAllRecentSearches}
                >
                  <Trash2 size={13} />
                  <span>Clear search history</span>
                </button>
              </div>
              <ul className="gm-place-cards">
                {recentSearches.map((item) => (
                  <li key={item.id} className="gm-place-card">
                    <button
                      type="button"
                      className="gm-place-card__main"
                      onClick={() => {
                        setSearchQuery(item.query);
                        if (item.place) {
                          selectPlace(item.place, { flyTo: true, recordRecent: false });
                        } else {
                          runSearch(item.query);
                        }
                      }}
                    >
                      <span className="gm-place-card__pin gm-place-card__pin--clock">
                        <Clock size={16} />
                      </span>
                      <span className="gm-place-card__body">
                        <span className="gm-place-card__name">{item.query}</span>
                        {item.place?.address && (
                          <span className="gm-place-card__addr">{item.place.address}</span>
                        )}
                        <span className="gm-place-card__meta">
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="gm-card-icon-btn gm-card-icon-btn--danger"
                      onClick={() => removeRecentSearch(item.id)}
                      aria-label={`Remove ${item.query}`}
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )
        ) : recentLocations.length === 0 ? (
          <div className="gm-empty-state">
            <div className="gm-empty-state__icon">
              <MapPin size={26} />
            </div>
            <h3>No recent locations</h3>
            <p>Places you inspect or pins you drop on the map appear here.</p>
          </div>
        ) : (
          <>
            <div className="gm-recents-toolbar">
              <button
                type="button"
                className="gm-recents-clear-btn"
                onClick={clearAllRecentLocations}
              >
                <Trash2 size={13} />
                <span>Clear recent locations</span>
              </button>
            </div>
            <ul className="gm-place-cards">
              {recentLocations.map((loc) => (
                <li key={`${loc.id}-${loc.visitedAt}`} className="gm-place-card">
                  <button
                    type="button"
                    className="gm-place-card__main"
                    onClick={() => selectPlace(loc, { flyTo: true, recordRecent: false })}
                  >
                    <span className="gm-place-card__pin">
                      <MapPin size={17} />
                    </span>
                    <span className="gm-place-card__body">
                      <span className="gm-place-card__name">{loc.name}</span>
                      <span className="gm-place-card__addr">{loc.address}</span>
                      <span className="gm-place-card__meta">
                        Visited {formatRelativeTime(loc.visitedAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
