import { Bookmark, Clock } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import SearchBar from './SearchBar';
import NearbyCategoriesBar from './NearbyCategoriesBar';
import './Header.css';

export default function Header() {
  const { activePanel, isSidebarCollapsed, savedPlaces, openPanel } = useMapContext();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const hideSearchBar = !isMobile && activePanel === 'directions' && !isSidebarCollapsed;

  return (
    <header className="gm-header">
      {!hideSearchBar && (
        <div className="gm-header__search-wrap">
          <SearchBar />
        </div>
      )}

      <div
        className={`gm-header__categories-wrap ${
          activePanel !== 'none' && !isSidebarCollapsed ? 'gm-header__categories-wrap--shifted' : ''
        }`}
      >
        <NearbyCategoriesBar />
      </div>

      <div className="gm-header__quick-actions">
        <button
          type="button"
          className={`gm-header-chip ${activePanel === 'saved' ? 'gm-header-chip--active' : ''}`}
          onClick={() => openPanel('saved')}
          title="Saved places"
        >
          <Bookmark size={15} />
          <span>Saved</span>
          {savedPlaces.length > 0 && <span className="gm-header-chip__count">{savedPlaces.length}</span>}
        </button>

        <button
          type="button"
          className={`gm-header-chip ${activePanel === 'recents' ? 'gm-header-chip--active' : ''}`}
          onClick={() => openPanel('recents')}
          title="Recent searches and places"
        >
          <Clock size={15} />
          <span>Recents</span>
        </button>
      </div>
    </header>
  );
}
