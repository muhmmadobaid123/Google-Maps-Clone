import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MapProvider } from './context/MapContext';
import MapPage from './pages/MapPage';

export default function App() {
  return (
    <BrowserRouter>
      <MapProvider>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/directions" element={<MapPage />} />
          <Route path="/saved" element={<MapPage />} />
          <Route path="/recents" element={<MapPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </MapProvider>
    </BrowserRouter>
  );
}
