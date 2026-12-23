import { useEffect, useState } from 'react';

/**
 * Debounce any rapidly changing value (e.g. search query) by delayMs.
 */
export function useDebounce(value, delayMs = 450) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
