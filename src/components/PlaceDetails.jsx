import { useEffect, useState } from 'react';
import {
  Navigation,
  Bookmark,
  Share2,
  MapPin,
  Phone,
  Globe,
  Clock,
  Star,
  Copy,
  Check,
  Compass,
  Utensils,
  X,
  ArrowLeft,
  Accessibility,
  Loader2,
} from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { fetchPlaceImage } from '../services/wikimediaService';
import { getCategoryMeta } from '../assets/categoryIcons';
import { formatCoords, formatDMS, formatDistance } from '../utils/formatters';
import { calculateDistanceMeters } from '../utils/geoUtils';
import './PlaceDetails.css';

export default function PlaceDetails() {
  const {
    selectedPlace,
    isReverseGeocoding,
    clearSelectedPlace,
    openDirectionsWithPlace,
    isPlaceSaved,
    toggleSavePlace,
    openShareModal,
    showToast,
    userLocation,
    searchResults,
    nearbyResults,
    setActivePanel,
    searchNearbyCategory,
    triggerFlyTo,
  } = useMapContext();

  const [imageUrl, setImageUrl] = useState(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  useEffect(() => {
    if (!selectedPlace) {
      setImageUrl(null);
      return undefined;
    }

    const controller = new AbortController();
    setImageLoading(true);
    setImageUrl(null);

    fetchPlaceImage(selectedPlace, controller.signal)
      .then((url) => {
        if (!controller.signal.aborted) {
          setImageUrl(url);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setImageLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedPlace]);

  if (!selectedPlace) return null;

  const saved = isPlaceSaved(selectedPlace);
  const categoryMeta = getCategoryMeta(selectedPlace.category || selectedPlace.type);
  const coordsStr = formatCoords(selectedPlace.lat, selectedPlace.lng, 6);
  const dmsStr = formatDMS(selectedPlace.lat, selectedPlace.lng);
  const hasListToGoBack = searchResults.length > 1 || nearbyResults.length > 0;

  const distFromUser =
    userLocation && typeof selectedPlace.lat === 'number'
      ? calculateDistanceMeters(userLocation.lat, userLocation.lng, selectedPlace.lat, selectedPlace.lng)
      : null;

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordsStr);
      setCopiedCoords(true);
      showToast('Coordinates copied to clipboard', 'success');
      setTimeout(() => setCopiedCoords(false), 2000);
    } catch {
      showToast('Unable to copy coordinates', 'error');
    }
  };

  const handleSearchNearbyHere = () => {
    triggerFlyTo({ center: [selectedPlace.lat, selectedPlace.lng], zoom: 15 });
    searchNearbyCategory('restaurant');
  };

  return (
    <div className="gm-place-details">
      {/* Hero Banner / Real Photo or Clean Category Cover */}
      <div
        className="gm-place-hero"
        style={{
          background: imageUrl
            ? '#e8eaed'
            : `linear-gradient(135deg, ${categoryMeta.bgColor} 0%, #f1f3f4 100%)`,
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={selectedPlace.name}
            className="gm-place-hero__img"
            onError={() => setImageUrl(null)}
          />
        ) : (
          <div className="gm-place-hero__placeholder">
            {imageLoading ? (
              <Loader2 size={24} className="spin-icon" style={{ color: categoryMeta.color }} />
            ) : (
              <div
                className="gm-place-hero__badge-icon"
                style={{ backgroundColor: categoryMeta.color }}
              >
                <MapPin size={24} color="#ffffff" />
              </div>
            )}
            <span className="gm-place-hero__coords-tag">{coordsStr}</span>
          </div>
        )}

        <div className="gm-place-hero__top-actions">
          {hasListToGoBack && (
            <button
              type="button"
              className="gm-place-float-btn"
              onClick={() => setActivePanel('search')}
              title="Back to results"
              aria-label="Back to results"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <button
            type="button"
            className="gm-place-float-btn gm-place-float-btn--right"
            onClick={clearSelectedPlace}
            title="Close place details"
            aria-label="Close place details"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main Header */}
      <div className="gm-place-header">
        <h2 className="gm-place-header__title">
          {selectedPlace.name}
          {isReverseGeocoding && <Loader2 size={15} className="spin-icon gm-inline-loader" />}
        </h2>

        <div className="gm-place-header__meta">
          {selectedPlace.rating && (
            <span className="gm-place-rating">
              <span>{selectedPlace.rating}</span>
              <Star size={13} fill="#FBBC04" color="#FBBC04" />
            </span>
          )}
          <span className="gm-place-type">{selectedPlace.typeLabel || categoryMeta.label}</span>
          {distFromUser !== null && (
            <span className="gm-place-dist">&bull; {formatDistance(distFromUser)} away</span>
          )}
        </div>
      </div>

      {/* Primary Action Buttons (Google Maps Icon Ring Bar) */}
      <div className="gm-place-actions">
        <button
          type="button"
          className="gm-place-action-item gm-place-action-item--primary"
          onClick={() => openDirectionsWithPlace(selectedPlace, false)}
        >
          <span className="gm-place-action-circle">
            <Navigation size={18} />
          </span>
          <span className="gm-place-action-label">Directions</span>
        </button>

        <button
          type="button"
          className={`gm-place-action-item ${saved ? 'gm-place-action-item--active' : ''}`}
          onClick={() => toggleSavePlace(selectedPlace)}
        >
          <span className="gm-place-action-circle">
            <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
          </span>
          <span className="gm-place-action-label">{saved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          className="gm-place-action-item"
          onClick={handleSearchNearbyHere}
        >
          <span className="gm-place-action-circle">
            <Utensils size={18} />
          </span>
          <span className="gm-place-action-label">Nearby</span>
        </button>

        <button
          type="button"
          className="gm-place-action-item"
          onClick={() => openShareModal(selectedPlace)}
        >
          <span className="gm-place-action-circle">
            <Share2 size={18} />
          </span>
          <span className="gm-place-action-label">Share</span>
        </button>
      </div>

      <div className="gm-place-divider" />

      {/* Details Rows */}
      <div className="gm-place-info-list">
        <div className="gm-place-info-row">
          <MapPin size={18} className="gm-place-info-row__icon" />
          <div className="gm-place-info-row__content">
            <span className="gm-place-info-row__value">{selectedPlace.address}</span>
          </div>
        </div>

        <div className="gm-place-info-row">
          <Compass size={18} className="gm-place-info-row__icon" />
          <div className="gm-place-info-row__content gm-place-coords-row">
            <div>
              <div className="gm-place-info-row__value gm-mono">{coordsStr}</div>
              <div className="gm-place-info-row__sub">{dmsStr}</div>
            </div>
            <button
              type="button"
              className="gm-copy-inline-btn"
              onClick={handleCopyCoords}
              title="Copy coordinates"
            >
              {copiedCoords ? <Check size={15} /> : <Copy size={15} />}
              <span>{copiedCoords ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {selectedPlace.openingHours && (
          <div className="gm-place-info-row">
            <Clock size={18} className="gm-place-info-row__icon" />
            <div className="gm-place-info-row__content">
              <span className="gm-place-info-row__label">Hours</span>
              <span className="gm-place-info-row__value">{selectedPlace.openingHours}</span>
            </div>
          </div>
        )}

        {selectedPlace.phone && (
          <div className="gm-place-info-row">
            <Phone size={18} className="gm-place-info-row__icon" />
            <div className="gm-place-info-row__content">
              <a href={`tel:${selectedPlace.phone}`} className="gm-place-info-row__link">
                {selectedPlace.phone}
              </a>
            </div>
          </div>
        )}

        {selectedPlace.website && (
          <div className="gm-place-info-row">
            <Globe size={18} className="gm-place-info-row__icon" />
            <div className="gm-place-info-row__content">
              <a
                href={selectedPlace.website}
                target="_blank"
                rel="noopener noreferrer"
                className="gm-place-info-row__link gm-truncate"
              >
                {selectedPlace.website.replace(/^https?:\/\//i, '')}
              </a>
            </div>
          </div>
        )}

        {selectedPlace.cuisine && (
          <div className="gm-place-info-row">
            <Utensils size={18} className="gm-place-info-row__icon" />
            <div className="gm-place-info-row__content">
              <span className="gm-place-info-row__label">Cuisine</span>
              <span className="gm-place-info-row__value">
                {selectedPlace.cuisine.replace(/;/g, ', ')}
              </span>
            </div>
          </div>
        )}

        {selectedPlace.wheelchair && (
          <div className="gm-place-info-row">
            <Accessibility size={18} className="gm-place-info-row__icon" />
            <div className="gm-place-info-row__content">
              <span className="gm-place-info-row__label">Wheelchair access</span>
              <span className="gm-place-info-row__value">{selectedPlace.wheelchair}</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick start-from-here action */}
      <div className="gm-place-footer">
        <button
          type="button"
          className="gm-place-start-btn"
          onClick={() => openDirectionsWithPlace(selectedPlace, true)}
        >
          Set as starting point
        </button>
      </div>
    </div>
  );
}
