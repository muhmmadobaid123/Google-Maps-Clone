import {
  Utensils,
  BedDouble,
  Hospital,
  Landmark,
  Fuel,
  ShoppingBag,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import { NEARBY_CATEGORIES } from '../assets/categoryIcons';
import { useMapContext } from '../context/MapContext';
import './NearbyCategoriesBar.css';

const ICON_MAP = {
  Utensils,
  BedDouble,
  Hospital,
  Landmark,
  Fuel,
  ShoppingBag,
  GraduationCap,
};

export default function NearbyCategoriesBar() {
  const { activeNearbyCategory, nearbyLoading, searchNearbyCategory } = useMapContext();

  return (
    <div className="gm-categories-bar" role="toolbar" aria-label="Nearby places categories">
      {NEARBY_CATEGORIES.map((category) => {
        const Icon = ICON_MAP[category.icon] || Utensils;
        const isActive = activeNearbyCategory === category.id;
        const isLoading = isActive && nearbyLoading;

        return (
          <button
            key={category.id}
            type="button"
            className={`gm-category-pill ${isActive ? 'gm-category-pill--active' : ''}`}
            onClick={() => searchNearbyCategory(category.id)}
            aria-pressed={isActive}
          >
            {isLoading ? (
              <Loader2 size={15} className="spin-icon" style={{ color: isActive ? '#fff' : category.color }} />
            ) : (
              <Icon size={15} style={{ color: isActive ? '#fff' : category.color }} />
            )}
            <span>{category.label}</span>
          </button>
        );
      })}
    </div>
  );
}
