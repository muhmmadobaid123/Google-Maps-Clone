import { useMapContext } from '../context/MapContext';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import MapView from '../components/MapView';
import MapControls from '../components/MapControls';
import LayerSelector from '../components/LayerSelector';
import MeasureToolBanner from '../components/MeasureToolBanner';
import ShareModal from '../components/ShareModal';
import Toast from '../components/Toast';
import './MainLayout.css';

export default function MainLayout() {
  const { activePanel, isSidebarCollapsed } = useMapContext();
  const isSidebarVisible = activePanel !== 'none' && !isSidebarCollapsed;

  return (
    <div className="gm-app-layout">
      <main className="gm-map-stage">
        <MapView />
      </main>

      <Header />
      <Sidebar />
      <LayerSelector shiftedLeft={isSidebarVisible} />
      <MapControls />
      <MeasureToolBanner />
      <ShareModal />
      <Toast />
    </div>
  );
}
