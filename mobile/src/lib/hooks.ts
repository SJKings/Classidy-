import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Current time. Screens refresh every 15 seconds by default; the red "now"
 * line passes 1000 to tick every second. Ticks line up with the wall clock.
 */
export function useNow(everyMs = 15_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      id = setTimeout(tick, everyMs - (Date.now() % everyMs) + 5);
    };
    id = setTimeout(tick, everyMs - (Date.now() % everyMs) + 5);
    return () => clearTimeout(id);
  }, [everyMs]);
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
