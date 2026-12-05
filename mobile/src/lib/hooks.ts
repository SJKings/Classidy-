import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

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
  const win = useWindowDimensions();
  if (Platform.OS === 'web') return webLayout(win.width, win.height);
  const { width, height } = win;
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

/** The widest the web app gets: a 10" tablet held sideways. */
export const WEB_MAX_WIDTH = 1280;

/**
 * In a browser the app uses the 10" tablet layouts, chosen by width alone
 * (browser windows are often short): the sidebar layout from 1000px, the
 * upright tablet layout from 700px, and the phone layout on phones.
 */
function webLayout(windowWidth: number, height: number) {
  const width = Math.min(windowWidth, WEB_MAX_WIDTH);
  const tablet = width >= 700;
  const landscape = width >= 1000;
  return {
    width,
    height,
    tablet,
    landscape,
    kind: !tablet ? 'phone' : landscape ? 'tablet-landscape' : 'tablet-portrait',
  } as const;
}
