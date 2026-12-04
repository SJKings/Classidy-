import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

/** Current time, refreshed every 30 seconds. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * Layout class for the current window:
 * phone, tablet-portrait (7"/10" upright) or tablet-landscape (sidebar layout).
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const tablet = Math.min(width, height) >= 600;
  const landscape = width > height;
  return {
    width,
    height,
    tablet,
    landscape,
    kind: !tablet ? 'phone' : landscape ? 'tablet-landscape' : 'tablet-portrait',
  } as const;
}
