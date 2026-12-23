import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useMapContext } from '../context/MapContext';
import './Toast.css';

export default function Toast() {
  const { toast } = useMapContext();

  if (!toast) return null;

  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

  return (
    <div className={`gm-toast gm-toast--${toast.type}`} role="status" aria-live="polite">
      <Icon size={18} className="gm-toast__icon" />
      <span className="gm-toast__message">{toast.message}</span>
    </div>
  );
}
