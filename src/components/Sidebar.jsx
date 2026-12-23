import {
  Bookmark,
  Clock,
  Navigation,
  Ruler,
  Layers,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Menu,
  X,
  LocateFixed,
  MapPin,
} from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { MAP_LAYERS } from '../services/tileLayers';
import PlaceDetails from './PlaceDetails';
import DirectionsPanel from './DirectionsPanel';
import SavedPlaces from './SavedPlaces';
import RecentSearches from './RecentSearches';
import SearchResultsPanel from './SearchResultsPanel';
import './Sidebar.css';

export default function Sidebar() {
  const {
    activePanel,
    openPanel,
    closeSidebarPanel,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    isDrawerOpen,
    setIsDrawerOpen,
    isMobileSheetExpanded,
    setIsMobileSheetExpanded,
    savedPlaces,
    activeLayerId,
    setActiveLayerId,
    isMeasuring,
    toggleMeasureMode,
    detectUserLocation,
  } = useMapContext();

  const hasOpenPanel = activePanel !== 'none';
  const showDesktopPanel = hasOpenPanel && !isSidebarCollapsed;

  const renderPanelContent = () => {
    switch (activePanel) {
      case 'place':
        return <PlaceDetails />;
      case 'directions':
        return <DirectionsPanel />;
      case 'saved':
        return <SavedPlaces />;
      case 'recents':
        return <RecentSearches />;
      case 'search':
        return <SearchResultsPanel />;
      default:
        return null;
    }
  };

  return (
    <>
      {/* Desktop Slim Icon Rail (Left Edge) */}
      <nav className="gm-rail" aria-label="Main navigation">
        <button
          type="button"
          className="gm-rail__btn"
          onClick={() => setIsDrawerOpen(true)}
          title="Menu"
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>

        <button
          type="button"
          className={`gm-rail__item ${activePanel === 'saved' ? 'gm-rail__item--active' : ''}`}
          onClick={() => openPanel('saved')}
        >
          <Bookmark size={20} />
          <span>Saved</span>
          {savedPlaces.length > 0 && <span className="gm-rail__badge">{savedPlaces.length}</span>}
        </button>

        <button
          type="button"
          className={`gm-rail__item ${activePanel === 'recents' ? 'gm-rail__item--active' : ''}`}
          onClick={() => openPanel('recents')}
        >
          <Clock size={20} />
          <span>Recents</span>
        </button>

        <button
          type="button"
          className={`gm-rail__item ${activePanel === 'directions' ? 'gm-rail__item--active' : ''}`}
          onClick={() => openPanel('directions')}
        >
          <Navigation size={20} />
          <span>Directions</span>
        </button>

        <button
          type="button"
          className={`gm-rail__item ${isMeasuring ? 'gm-rail__item--active' : ''}`}
          onClick={toggleMeasureMode}
        >
          <Ruler size={20} />
          <span>Measure</span>
        </button>
      </nav>

      {/* Main Content Sidebar / Mobile Bottom Sheet */}
      {hasOpenPanel && (
        <aside
          className={`gm-sidebar ${showDesktopPanel ? 'gm-sidebar--open' : 'gm-sidebar--collapsed'} ${
            activePanel === 'directions' ? 'gm-sidebar--full-top' : ''
          } ${isMobileSheetExpanded ? 'gm-sidebar--mobile-expanded' : ''}`}
          aria-label="Map side panel"
        >
          {/* Mobile sheet drag/expand handle */}
          <div className="gm-mobile-sheet-bar">
            <button
              type="button"
              className="gm-mobile-sheet-handle"
              onClick={() => setIsMobileSheetExpanded((prev) => !prev)}
              aria-label={isMobileSheetExpanded ? 'Collapse sheet' : 'Expand sheet'}
            >
              <span className="gm-mobile-sheet-pill" />
              {isMobileSheetExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
          </div>

          <div className="gm-sidebar__content">{renderPanelContent()}</div>

          {/* Desktop Collapse / Expand Side Tab */}
          <button
            type="button"
            className="gm-sidebar__collapse-tab"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            title={isSidebarCollapsed ? 'Expand side panel' : 'Collapse side panel'}
            aria-label={isSidebarCollapsed ? 'Expand side panel' : 'Collapse side panel'}
          >
            {isSidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </aside>
      )}

      {/* Slide-out Navigation Drawer (Hamburger Menu) */}
      {isDrawerOpen && (
        <div
          className="gm-drawer-backdrop"
          onClick={() => setIsDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="gm-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="gm-drawer__header">
              <div className="gm-drawer__brand">
                <MapPin size={22} className="gm-drawer__logo-icon" />
                <span className="gm-drawer__logo-text">
                  <span style={{ color: '#4285F4' }}>G</span>
                  <span style={{ color: '#EA4335' }}>o</span>
                  <span style={{ color: '#FBBC04' }}>o</span>
                  <span style={{ color: '#4285F4' }}>g</span>
                  <span style={{ color: '#34A853' }}>l</span>
                  <span style={{ color: '#EA4335' }}>e</span>
                  <span className="gm-drawer__maps-word"> Maps</span>
                </span>
              </div>
              <button
                type="button"
                className="gm-icon-btn"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="gm-drawer__section">
              <button
                type="button"
                className="gm-drawer__nav-item"
                onClick={() => openPanel('saved')}
              >
                <Bookmark size={18} />
                <span>Saved places</span>
                {savedPlaces.length > 0 && (
                  <span className="gm-drawer__count">{savedPlaces.length}</span>
                )}
              </button>

              <button
                type="button"
                className="gm-drawer__nav-item"
                onClick={() => openPanel('recents')}
              >
                <Clock size={18} />
                <span>Recent searches & places</span>
              </button>

              <button
                type="button"
                className="gm-drawer__nav-item"
                onClick={() => openPanel('directions')}
              >
                <Navigation size={18} />
                <span>Directions</span>
              </button>

              <button
                type="button"
                className="gm-drawer__nav-item"
                onClick={() => {
                  setIsDrawerOpen(false);
                  detectUserLocation();
                }}
              >
                <LocateFixed size={18} />
                <span>Your current location</span>
              </button>

              <button
                type="button"
                className="gm-drawer__nav-item"
                onClick={() => {
                  setIsDrawerOpen(false);
                  toggleMeasureMode();
                }}
              >
                <Ruler size={18} />
                <span>Measure distance</span>
              </button>
            </div>

            <div className="gm-drawer__divider" />

            <div className="gm-drawer__section">
              <div className="gm-drawer__label">
                <Layers size={14} /> Map Type
              </div>
              <div className="gm-drawer__layers">
                {MAP_LAYERS.map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    className={`gm-drawer__layer-btn ${
                      activeLayerId === layer.id ? 'gm-drawer__layer-btn--active' : ''
                    }`}
                    onClick={() => setActiveLayerId(layer.id)}
                  >
                    {layer.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="gm-drawer__footer">
              <p>Powered by OpenStreetMap, Nominatim, Overpass API & OSRM</p>
              {hasOpenPanel && (
                <button
                  type="button"
                  className="gm-drawer__clear-panel"
                  onClick={() => {
                    setIsDrawerOpen(false);
                    closeSidebarPanel();
                  }}
                >
                  Clear active panel
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
