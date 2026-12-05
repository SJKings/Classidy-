import { fetch } from 'expo/fetch';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { API_URL } from './api';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Keeps a live connection to a project while it is on screen and calls
 * `onChange` within about a second whenever anyone joins, leaves, adds or
 * removes an activity.
 *
 * Uses the server's event stream (GET /api/projects/CODE/events). Streams end
 * every few minutes and reconnect on their own; after any reconnect we also
 * call `onChange` once, in case something changed while we were away. The
 * connection is dropped while the app is in the background.
 */
export function useLiveProject(code: string | null, onChange: () => void) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Browsers: EventSource reconnects on its own.
  useEffect(() => {
    if (!code || Platform.OS !== 'web' || typeof EventSource === 'undefined') return;
    let connectedBefore = false;
    let running = false;
    let again = false;
    const notify = async () => {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        do {
          again = false;
          await Promise.resolve(onChangeRef.current());
        } while (again);
      } finally {
        running = false;
      }
    };
    const es = new EventSource(`${API_URL}/api/projects/${code}/events`);
    es.addEventListener('ready', () => {
      if (connectedBefore) void notify(); // catch up on anything missed
      connectedBefore = true;
    });
    es.addEventListener('change', () => void notify());
    return () => es.close();
  }, [code]);

  useEffect(() => {
    if (!code || Platform.OS === 'web') return;
    let stopped = false;
    let ctrl: AbortController | null = null;

    // Coalesce bursts of changes into one refresh at a time.
    let running = false;
    let again = false;
    const notify = async () => {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        do {
          again = false;
          await Promise.resolve(onChangeRef.current());
        } while (again && !stopped);
      } finally {
        running = false;
      }
    };

    const appState = AppState.addEventListener('change', (s) => {
      if (s !== 'active') ctrl?.abort(); // reconnects when we're back
    });

    (async () => {
      let delay = 1000;
      let connectedBefore = false;
      while (!stopped) {
        if (AppState.currentState !== 'active') {
          await sleep(1000);
          continue;
        }
        ctrl = new AbortController();
        try {
          const res = await fetch(`${API_URL}/api/projects/${code}/events`, {
            signal: ctrl.signal,
            headers: { accept: 'text/event-stream' },
          });
          if (res.status === 404) return; // project gone; the screen handles that
          if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buf = '';
          while (!stopped) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            let cut: number;
            while ((cut = buf.indexOf('\n\n')) >= 0) {
              const event = buf.slice(0, cut);
              buf = buf.slice(cut + 2);
              const type = /^event: (\w+)/m.exec(event)?.[1];
              if (type === 'ready') {
                delay = 1000;
                if (connectedBefore) void notify(); // catch up on anything missed
                connectedBefore = true;
              } else if (type === 'change') {
                void notify();
              }
            }
          }
        } catch {
          if (stopped) return;
          await sleep(delay);
          delay = Math.min(delay * 2, 15_000);
        }
      }
    })();

    return () => {
      stopped = true;
      ctrl?.abort();
      appState.remove();
    };
  }, [code]);
}
