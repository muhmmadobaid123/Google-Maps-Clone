export const MAP_LAYERS = [
  {
    id: 'default',
    name: 'Default',
    description: 'Standard OpenStreetMap view',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
    previewGradient: 'linear-gradient(135deg, #e8f0d8 0%, #d2e4f8 50%, #f5efe6 100%)',
    accentColor: '#1A73E8',
  },
  {
    id: 'satellite',
    name: 'Satellite',
    description: 'High-resolution aerial imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    labelsUrl: 'https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png',
    labelsAttribution: '&copy; CARTO',
    maxZoom: 19,
    previewGradient: 'linear-gradient(135deg, #1b3b2b 0%, #244056 50%, #3a4f38 100%)',
    accentColor: '#34A853',
  },
  {
    id: 'terrain',
    name: 'Terrain',
    description: 'Topographic elevation & contours',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap',
    maxZoom: 17,
    previewGradient: 'linear-gradient(135deg, #d7e5c5 0%, #c8b69e 50%, #e7dec8 100%)',
    accentColor: '#E37400',
  },
  {
    id: 'street',
    name: 'Street',
    description: 'Detailed street & transit grid',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 20,
    previewGradient: 'linear-gradient(135deg, #f8f9fa 0%, #fde293 50%, #e2ecfc 100%)',
    accentColor: '#9334E6',
  },
];

export function getMapLayerById(layerId) {
  return MAP_LAYERS.find((layer) => layer.id === layerId) || MAP_LAYERS[0];
}
