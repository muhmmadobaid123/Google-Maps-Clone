import { useState } from 'react';
import { X, Copy, Check, Link2, MapPin, Share2 } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { formatCoords, formatDMS } from '../utils/formatters';
import './ShareModal.css';

export default function ShareModal() {
  const { shareTargetPlace, closeShareModal, showToast } = useMapContext();
  const [copiedField, setCopiedField] = useState(null);

  if (!shareTargetPlace) return null;

  const coordsText = formatCoords(shareTargetPlace.lat, shareTargetPlace.lng, 6);
  const dmsText = formatDMS(shareTargetPlace.lat, shareTargetPlace.lng);
  const shareUrl = `${window.location.origin}/?lat=${shareTargetPlace.lat.toFixed(6)}&lng=${shareTargetPlace.lng.toFixed(6)}&name=${encodeURIComponent(shareTargetPlace.name || '')}`;

  const copyValue = async (text, fieldName, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      showToast(`${label} copied to clipboard`, 'success');
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      showToast('Unable to copy to clipboard', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: shareTargetPlace.name || 'Shared Location',
        text: `${shareTargetPlace.name} (${coordsText})`,
        url: shareUrl,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  return (
    <div className="gm-modal-backdrop" onClick={closeShareModal} role="dialog" aria-modal="true" aria-label="Share location">
      <div className="gm-share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="gm-share-modal__header">
          <div>
            <h2 className="gm-share-modal__title">Share</h2>
            <p className="gm-share-modal__place">{shareTargetPlace.name}</p>
          </div>
          <button
            type="button"
            className="gm-icon-btn"
            onClick={closeShareModal}
            aria-label="Close share dialog"
          >
            <X size={20} />
          </button>
        </div>

        <div className="gm-share-modal__body">
          <div className="gm-share-field">
            <label className="gm-share-field__label">
              <Link2 size={14} /> Link to share
            </label>
            <div className="gm-share-field__row">
              <input type="text" readOnly value={shareUrl} className="gm-share-field__input" />
              <button
                type="button"
                className="gm-share-copy-btn"
                onClick={() => copyValue(shareUrl, 'link', 'Share link')}
              >
                {copiedField === 'link' ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedField === 'link' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="gm-share-field">
            <label className="gm-share-field__label">
              <MapPin size={14} /> Coordinates (Decimal)
            </label>
            <div className="gm-share-field__row">
              <input type="text" readOnly value={coordsText} className="gm-share-field__input" />
              <button
                type="button"
                className="gm-share-copy-btn"
                onClick={() => copyValue(coordsText, 'coords', 'Coordinates')}
              >
                {copiedField === 'coords' ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedField === 'coords' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="gm-share-field">
            <label className="gm-share-field__label">DMS Format</label>
            <div className="gm-share-field__row">
              <input type="text" readOnly value={dmsText} className="gm-share-field__input" />
              <button
                type="button"
                className="gm-share-copy-btn"
                onClick={() => copyValue(dmsText, 'dms', 'DMS coordinates')}
              >
                {copiedField === 'dms' ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedField === 'dms' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {typeof navigator !== 'undefined' && navigator.share && (
          <div className="gm-share-modal__footer">
            <button type="button" className="gm-primary-pill-btn" onClick={handleNativeShare}>
              <Share2 size={16} />
              <span>Share via device...</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
