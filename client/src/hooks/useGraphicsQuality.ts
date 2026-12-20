import { useCallback, useEffect, useState } from 'react';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GraphicsQualityController {
  quality: GraphicsQuality;
  autoAdaptive: boolean;
  setQuality: (next: GraphicsQuality) => void;
  cycleQuality: () => void;
  setAutoAdaptive: (enabled: boolean) => void;
}

const QUALITY_STORAGE_KEY = 'capitalloop_cg_graphics_quality_v1';
const AUTO_STORAGE_KEY = 'capitalloop_cg_graphics_auto_v1';

function detectDefaultQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'medium';

  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'low';
    }
  } catch {
    // Ignore matchMedia failures
  }

  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const isNarrowMobile = window.innerWidth <= 520;

  if (memory <= 2 || cores <= 2) return 'low';
  if (memory <= 4 || cores <= 4 || isNarrowMobile) return 'medium';
  return 'high';
}

function loadSavedQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'medium';
  try {
    const raw = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (raw === 'low' || raw === 'medium' || raw === 'high') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return detectDefaultQuality();
}

function loadSavedAutoAdaptive(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AUTO_STORAGE_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {
    // Ignore storage errors
  }
  return true;
}

export function useGraphicsQuality(): GraphicsQualityController {
  const [quality, setQualityState] = useState<GraphicsQuality>(loadSavedQuality);
  const [autoAdaptive, setAutoAdaptiveState] = useState<boolean>(loadSavedAutoAdaptive);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-graphics', quality);
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, quality);
    } catch {
      // Ignore storage errors
    }
  }, [quality]);

  useEffect(() => {
    try {
      window.localStorage.setItem(AUTO_STORAGE_KEY, String(autoAdaptive));
    } catch {
      // Ignore storage errors
    }
  }, [autoAdaptive]);

  // Lightweight FPS watchdog: steps down quality automatically if sustained FPS drops < 36fps
  useEffect(() => {
    if (!autoAdaptive || quality === 'low' || typeof window === 'undefined') return;

    let rafId = 0;
    let frameCount = 0;
    let windowStart = performance.now();
    let consecutiveLowWindows = 0;

    const sample = (now: number) => {
      if (document.hidden) {
        frameCount = 0;
        windowStart = now;
        rafId = window.requestAnimationFrame(sample);
        return;
      }

      frameCount += 1;
      const elapsed = now - windowStart;

      if (elapsed >= 2000) {
        const fps = (frameCount * 1000) / elapsed;
        if (fps < 36) {
          consecutiveLowWindows += 1;
        } else {
          consecutiveLowWindows = 0;
        }

        if (consecutiveLowWindows >= 2) {
          setQualityState((prev) => (prev === 'high' ? 'medium' : 'low'));
          return;
        }

        frameCount = 0;
        windowStart = now;
      }

      rafId = window.requestAnimationFrame(sample);
    };

    rafId = window.requestAnimationFrame(sample);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [autoAdaptive, quality]);

  const setQuality = useCallback((next: GraphicsQuality) => {
    setAutoAdaptiveState(false);
    setQualityState(next);
  }, []);

  const cycleQuality = useCallback(() => {
    setAutoAdaptiveState(false);
    setQualityState((prev) => (prev === 'low' ? 'medium' : prev === 'medium' ? 'high' : 'low'));
  }, []);

  const setAutoAdaptive = useCallback((enabled: boolean) => {
    setAutoAdaptiveState(enabled);
    if (enabled) {
      setQualityState(detectDefaultQuality());
    }
  }, []);

  return {
    quality,
    autoAdaptive,
    setQuality,
    cycleQuality,
    setAutoAdaptive,
  };
}
