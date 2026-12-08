import { useCallback, useEffect, useRef, useState } from 'react';

export type FullscreenMode = 'windowed' | 'fullscreen' | 'expanded';

export function useFullscreen() {
  const [mode, setMode] = useState<FullscreenMode>('windowed');
  const pending = useRef(false);

  useEffect(() => {
    const desktop = window.algDesktop;
    if (desktop?.getFullscreen && desktop.onFullscreenChange) {
      let current = true;
      let notified = false;
      const unsubscribe = desktop.onFullscreenChange((active) => {
        notified = true;
        setMode(active ? 'fullscreen' : 'windowed');
      });
      void desktop.getFullscreen().then((active) => {
        if (current && !notified) setMode(active ? 'fullscreen' : 'windowed');
      }).catch(() => {});
      return () => {
        current = false;
        unsubscribe();
      };
    }

    const update = () => setMode(document.fullscreenElement ? 'fullscreen' : 'windowed');
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const toggle = useCallback(async () => {
    if (pending.current) return;
    if (mode === 'expanded') {
      setMode('windowed');
      return;
    }

    pending.current = true;
    try {
      if (window.algDesktop?.toggleFullscreen) {
        await window.algDesktop.toggleFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        setMode('expanded');
      }
    } catch {
      // Embedded previews can disallow OS/browser full screen.
      if (mode === 'windowed') setMode('expanded');
    } finally {
      pending.current = false;
    }
  }, [mode]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.key === 'F11') {
        event.preventDefault();
        void toggle();
      } else if (event.key === 'Escape' && mode === 'expanded') {
        setMode('windowed');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, toggle]);

  return { mode, toggle };
}