/**
 * Nearby category definitions mapped to Overpass OSM tags, Nominatim fallback terms,
 * and Google Maps inspired colors & Lucide icon names.
 */
export const NEARBY_CATEGORIES = [
  {
    id: 'restaurant',
    label: 'Restaurants',
    icon: 'Utensils',
    color: '#EA4335',
    bgColor: '#FCE8E6',
    overpassQuery: '["amenity"~"restaurant|cafe|fast_food"]',
    nominatimQuery: 'restaurant',
  },
  {
    id: 'hotel',
    label: 'Hotels',
    icon: 'BedDouble',
    color: '#1A73E8',
    bgColor: '#E8F0FE',
    overpassQuery: '["tourism"~"hotel|motel|guest_house|hostel"]',
    nominatimQuery: 'hotel',
  },
  {
    id: 'hospital',
    label: 'Hospitals',
    icon: 'Hospital',
    color: '#D93025',
    bgColor: '#FCE8E6',
    overpassQuery: '["amenity"~"hospital|clinic|doctors|pharmacy"]',
    nominatimQuery: 'hospital',
  },
  {
    id: 'atm',
    label: 'ATMs',
    icon: 'Landmark',
    color: '#188038',
    bgColor: '#E6F4EA',
    overpassQuery: '["amenity"~"atm|bank"]',
    nominatimQuery: 'atm bank',
  },
  {
    id: 'fuel',
    label: 'Petrol Pumps',
    icon: 'Fuel',
    color: '#E37400',
    bgColor: '#FEF7E0',
    overpassQuery: '["amenity"="fuel"]',
    nominatimQuery: 'gas station petrol pump',
  },
  {
    id: 'mall',
    label: 'Shopping Malls',
    icon: 'ShoppingBag',
    color: '#9334E6',
    bgColor: '#F3E8FD',
    overpassQuery: '["shop"~"mall|department_store|supermarket"]',
    nominatimQuery: 'shopping mall',
  },
  {
    id: 'education',
    label: 'Education',
    icon: 'GraduationCap',
    color: '#129EAF',
    bgColor: '#E4F7FB',
    overpassQuery: '["amenity"~"university|college|school|library"]',
    nominatimQuery: 'university school college',
  },
];

export function getCategoryMeta(categoryOrType = '') {
  const normalized = String(categoryOrType).toLowerCase();
  const direct = NEARBY_CATEGORIES.find((c) => c.id === normalized);
  if (direct) return direct;

  if (/restaurant|cafe|fast_food|food|bakery|bar/.test(normalized)) {
    return NEARBY_CATEGORIES[0];
  }
  if (/hotel|motel|hostel|guest_house|resort/.test(normalized)) {
    return NEARBY_CATEGORIES[1];
  }
  if (/hospital|clinic|pharmacy|doctor|medical/.test(normalized)) {
    return NEARBY_CATEGORIES[2];
  }
  if (/atm|bank/.test(normalized)) {
    return NEARBY_CATEGORIES[3];
  }
  if (/fuel|gas|petrol/.test(normalized)) {
    return NEARBY_CATEGORIES[4];
  }
  if (/mall|shop|supermarket|store|market/.test(normalized)) {
    return NEARBY_CATEGORIES[5];
  }
  if (/university|college|school|library|education/.test(normalized)) {
    return NEARBY_CATEGORIES[6];
  }

  return {
    id: 'place',
    label: 'Place',
    icon: 'MapPin',
    color: '#EA4335',
    bgColor: '#FCE8E6',
  };
}
