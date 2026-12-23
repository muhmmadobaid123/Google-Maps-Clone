import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Search,
  X,
  Mic,
  MicOff,
  Loader2,
  CornerUpRight,
} from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { useDebounce } from '../hooks/useDebounce';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { searchPlaces } from '../services/nominatimService';
import SearchSuggestions from './SearchSuggestions';
import './SearchBar.css';

const VOICE_QUICK_SAMPLES = [
  'Golden Gate Bridge, San Francisco',
  'Eiffel Tower, Paris',
  'Tokyo Tower',
  'Central Park, New York',
];

export default function SearchBar() {
  const {
    searchQuery,
    setSearchQuery,
    runSearch,
    isSearching,
    selectPlace,
    addRecentSearch,
    recentSearches,
    removeRecentSearch,
    setIsDrawerOpen,
    openPanel,
    mapBoundsRef,
  } = useMapContext();

  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  const debouncedQuery = useDebounce(searchQuery, 450);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const voice = useVoiceSearch();

  // Fetch autocomplete suggestions as user types
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!isFocused || trimmed.length < 2) {
      setSuggestions([]);
      setSuggestError(null);
      setSuggestLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setSuggestLoading(true);
    setSuggestError(null);

    searchPlaces(trimmed, {
      limit: 6,
      viewbox: mapBoundsRef.current,
      signal: controller.signal,
    })
      .then((res) => {
        setSuggestions(res);
        setHighlightedIndex(-1);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setSuggestError('Unable to load suggestions right now.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setSuggestLoading(false);
        }
      });

    return () => controller.abort();
  }, [debouncedQuery, isFocused, mapBoundsRef]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsFocused(false);
    runSearch(searchQuery);
  };

  const handleSelectSuggestion = (place) => {
    setSearchQuery(place.name);
    setIsFocused(false);
    addRecentSearch(place.name, place);
    selectPlace(place, { flyTo: true, recordRecent: true });
  };

  const handleSelectRecent = (recentItem) => {
    setSearchQuery(recentItem.query);
    setIsFocused(false);
    if (recentItem.place) {
      selectPlace(recentItem.place, { flyTo: true, recordRecent: true });
    } else {
      runSearch(recentItem.query);
    }
  };

  const handleClear = () => {
    setSearchQuery('');
    setSuggestions([]);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    const activeList = searchQuery.trim() ? suggestions : recentSearches.slice(0, 6);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < activeList.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : activeList.length - 1));
    } else if (e.key === 'Escape') {
      setIsFocused(false);
      inputRef.current?.blur();
    } else if (e.key === 'Enter' && highlightedIndex >= 0 && activeList[highlightedIndex]) {
      e.preventDefault();
      if (searchQuery.trim()) {
        handleSelectSuggestion(activeList[highlightedIndex]);
      } else {
        handleSelectRecent(activeList[highlightedIndex]);
      }
    }
  };

  const handleOpenVoiceSearch = () => {
    setShowVoiceModal(true);
    setIsFocused(false);
    voice.startListening((spokenText) => {
      setSearchQuery(spokenText);
      setShowVoiceModal(false);
      runSearch(spokenText);
    });
  };

  const handleCloseVoiceModal = () => {
    voice.closeModal();
    setShowVoiceModal(false);
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`gm-searchbox ${isFocused ? 'gm-searchbox--open' : ''}`}
      >
        <form onSubmit={handleSubmit} className="gm-searchbox__form" role="search">
          <button
            type="button"
            className="gm-searchbox__icon-btn"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open menu"
            title="Menu"
          >
            <Menu size={20} />
          </button>

          <input
            ref={inputRef}
            type="text"
            className="gm-searchbox__input"
            placeholder="Search Google Maps"
            aria-label="Search Google Maps"
            value={searchQuery}
            onFocus={() => setIsFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsFocused(true);
            }}
            onKeyDown={handleKeyDown}
            autoComplete="off"
          />

          {searchQuery && (
            <button
              type="button"
              className="gm-searchbox__icon-btn"
              onClick={handleClear}
              aria-label="Clear search"
              title="Clear search"
            >
              <X size={18} />
            </button>
          )}

          <button
            type="submit"
            className="gm-searchbox__icon-btn"
            aria-label="Search"
            title="Search"
          >
            {isSearching ? (
              <Loader2 size={18} className="spin-icon" />
            ) : (
              <Search size={19} />
            )}
          </button>

          <button
            type="button"
            className={`gm-searchbox__icon-btn ${voice.isListening ? 'gm-searchbox__icon-btn--voice-active' : ''}`}
            onClick={handleOpenVoiceSearch}
            aria-label="Search by voice"
            title="Voice search"
          >
            <Mic size={18} />
          </button>

          <span className="gm-searchbox__vdiv" />

          <button
            type="button"
            className="gm-searchbox__directions-btn"
            onClick={() => openPanel('directions')}
            aria-label="Directions"
            title="Directions"
          >
            <span className="gm-directions-diamond">
              <CornerUpRight size={15} strokeWidth={2.5} />
            </span>
          </button>
        </form>

        {isFocused && (
          <SearchSuggestions
            query={searchQuery}
            suggestions={suggestions}
            loading={suggestLoading}
            error={suggestError}
            recentSearches={recentSearches}
            highlightedIndex={highlightedIndex}
            onSelectSuggestion={handleSelectSuggestion}
            onSelectRecent={handleSelectRecent}
            onRemoveRecent={removeRecentSearch}
            onSubmitQuery={(q) => {
              setIsFocused(false);
              runSearch(q);
            }}
          />
        )}
      </div>

      {/* Voice Search Modal */}
      {showVoiceModal && (
        <div
          className="gm-modal-backdrop"
          onClick={handleCloseVoiceModal}
          role="dialog"
          aria-modal="true"
          aria-label="Voice search"
        >
          <div className="gm-voice-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="gm-voice-modal__close"
              onClick={handleCloseVoiceModal}
              aria-label="Close voice search"
            >
              <X size={20} />
            </button>

            <div className={`gm-voice-pulse ${voice.isListening && !voice.error ? 'gm-voice-pulse--active' : ''}`}>
              {voice.error ? <MicOff size={32} /> : <Mic size={32} />}
            </div>

            <h3 className="gm-voice-modal__title">
              {voice.error ? 'Voice Search Unavailable' : 'Listening...'}
            </h3>

            <p className="gm-voice-modal__subtitle">
              {voice.error
                ? voice.error
                : voice.transcript || 'Speak a city, address, or landmark name'}
            </p>

            <div className="gm-voice-samples">
              <span className="gm-voice-samples__label">Try a quick voice command:</span>
              <div className="gm-voice-samples__chips">
                {VOICE_QUICK_SAMPLES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="gm-voice-chip"
                    onClick={() => {
                      handleCloseVoiceModal();
                      setSearchQuery(sample);
                      runSearch(sample);
                    }}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
