import { useState, useRef, useEffect } from 'react';
import { Layers, Check, Ruler, Tag } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { MAP_LAYERS, getMapLayerById } from '../services/tileLayers';
import './LayerSelector.css';

export default function LayerSelector({ shiftedLeft = false }) {
  const {
    activeLayerId,
    setActiveLayerId,
    showSatelliteLabels,
    setShowSatelliteLabels,
    isMeasuring,
    toggleMeasureMode,
  } = useMapContext();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const currentLayer = getMapLayerById(activeLayerId);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`gm-layer-selector ${shiftedLeft ? 'gm-layer-selector--shifted' : ''}`}
    >
      {isOpen && (
        <div className="gm-layer-tray" role="menu" aria-label="Map layers">
          <div className="gm-layer-tray__section">
            <div className="gm-layer-tray__heading">Map type</div>
            <div className="gm-layer-tray__grid">
              {MAP_LAYERS.map((layer) => {
                const isSelected = layer.id === activeLayerId;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    className={`gm-layer-option ${isSelected ? 'gm-layer-option--active' : ''}`}
                    onClick={() => setActiveLayerId(layer.id)}
                  >
                    <div
                      className="gm-layer-option__thumb"
                      style={{ background: layer.previewGradient }}
                    >
                      <span
                        className="gm-layer-option__badge"
                        style={{ backgroundColor: layer.accentColor }}
                      />
                      {isSelected && (
                        <span className="gm-layer-option__check">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <span className="gm-layer-option__name">{layer.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="gm-layer-tray__divider" />

          <div className="gm-layer-tray__tools">
            {activeLayerId === 'satellite' && (
              <button
                type="button"
                className={`gm-layer-tool-btn ${showSatelliteLabels ? 'gm-layer-tool-btn--active' : ''}`}
                onClick={() => setShowSatelliteLabels((prev) => !prev)}
              >
                <Tag size={15} />
                <span>Labels</span>
                <span className="gm-layer-tool-btn__state">
                  {showSatelliteLabels ? 'On' : 'Off'}
                </span>
              </button>
            )}

            <button
              type="button"
              className={`gm-layer-tool-btn ${isMeasuring ? 'gm-layer-tool-btn--active' : ''}`}
              onClick={() => {
                toggleMeasureMode();
                setIsOpen(false);
              }}
            >
              <Ruler size={15} />
              <span>Measure distance</span>
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="gm-layer-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Change map layers"
        title="Map layers"
      >
        <div
          className="gm-layer-trigger__preview"
          style={{ background: currentLayer.previewGradient }}
        >
          <span className="gm-layer-trigger__overlay">
            <Layers size={16} />
            <span>Layers</span>
          </span>
        </div>
      </button>
    </div>
  );
}
