import { useCallback, useState } from 'react';

/**
 * Hook wrapping Browser Geolocation API with status tracking and Promise resolution.
 */
export function useGeolocation() {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const detectLocation = useCallback(() => {
    if (!navigator?.geolocation) {
      const msg = 'Geolocation is not supported by your browser.';
      setError(msg);
      return Promise.reject(new Error(msg));
    }

    setLoading(true);
    setError(null);

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: pos.timestamp,
          };
          setLocation(coords);
          setLoading(false);
          resolve(coords);
        },
        (geoErr) => {
          let message = 'Unable to detect your location.';
          if (geoErr.code === geoErr.PERMISSION_DENIED) {
            message = 'Location access denied. Please allow location permission in your browser.';
          } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
            message = 'Location information is currently unavailable.';
          } else if (geoErr.code === geoErr.TIMEOUT) {
            message = 'Location request timed out. Please try again.';
          }
          setError(message);
          setLoading(false);
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 30000,
        }
      );
    });
  }, []);

  return {
    location,
    loading,
    error,
    detectLocation,
    clearError: () => setError(null),
  };
}
