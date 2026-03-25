import { API_BASE } from '@/config/api';

export type TelemetryEventType = 'error' | 'pageView' | 'action' | 'performance';

export interface TelemetryEvent {
  type: TelemetryEventType;
  name: string;
  properties?: Record<string, string | number | boolean | null>;
  timestamp: string;
}

const FLUSH_INTERVAL_MS = 10_000;
const MAX_BATCH_SIZE = 25;

let buffer: TelemetryEvent[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;

function enqueue(event: TelemetryEvent) {
  buffer.push(event);
  if (buffer.length >= MAX_BATCH_SIZE) {
    flush();
  }
}

async function flush() {
  if (buffer.length === 0) return;

  const batch = buffer.splice(0, MAX_BATCH_SIZE);

  try {
    const res = await fetch(`${API_BASE}/telemetry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
    });
    if (!res.ok) {
      // Re-enqueue on server error (drop if buffer is growing too large)
      if (buffer.length < MAX_BATCH_SIZE * 4) {
        buffer.unshift(...batch);
      }
    }
  } catch {
    // Network error — silently drop to avoid cascading failures
  }
}

export function startTelemetry() {
  if (flushTimer) return;
  flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);

  // Flush remaining events when the tab is closing
  if (typeof window !== 'undefined') {
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }
}

export function stopTelemetry() {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  flush();
}

export function trackError(
  error: Error | string,
  context?: Record<string, string | number | boolean | null>,
) {
  const err = typeof error === 'string' ? new Error(error) : error;
  enqueue({
    type: 'error',
    name: err.message,
    properties: {
      stack: err.stack ?? '',
      ...context,
    },
    timestamp: new Date().toISOString(),
  });
}

export function trackPageView(pageName: string, properties?: Record<string, string | number | boolean | null>) {
  enqueue({
    type: 'pageView',
    name: pageName,
    properties: {
      url: window.location.hash,
      ...properties,
    },
    timestamp: new Date().toISOString(),
  });
}

export function trackAction(actionName: string, properties?: Record<string, string | number | boolean | null>) {
  enqueue({
    type: 'action',
    name: actionName,
    properties,
    timestamp: new Date().toISOString(),
  });
}

export function trackPerformance(metric: string, durationMs: number, properties?: Record<string, string | number | boolean | null>) {
  enqueue({
    type: 'performance',
    name: metric,
    properties: {
      durationMs,
      ...properties,
    },
    timestamp: new Date().toISOString(),
  });
}
