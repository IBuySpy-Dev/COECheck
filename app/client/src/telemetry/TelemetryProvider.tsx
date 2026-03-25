import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import {
  startTelemetry,
  stopTelemetry,
  trackError,
  trackPageView,
  trackAction,
  trackPerformance,
} from './telemetry';

interface TelemetryContextType {
  trackError: typeof trackError;
  trackPageView: typeof trackPageView;
  trackAction: typeof trackAction;
  trackPerformance: typeof trackPerformance;
}

const TelemetryContext = createContext<TelemetryContextType | null>(null);

export function TelemetryProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const prevPath = useRef<string>('');

  // Start/stop the flush timer
  useEffect(() => {
    startTelemetry();
    return () => stopTelemetry();
  }, []);

  // Track route changes
  useEffect(() => {
    const path = location.pathname + location.hash;
    if (path !== prevPath.current) {
      prevPath.current = path;
      trackPageView(path);
    }
  }, [location]);

  // Global unhandled error listeners
  useEffect(() => {
    function onError(event: ErrorEvent) {
      trackError(event.error ?? event.message, {
        source: event.filename ?? 'unknown',
        line: event.lineno ?? 0,
        col: event.colno ?? 0,
        unhandled: true,
      });
    }

    function onRejection(event: PromiseRejectionEvent) {
      const reason = event.reason;
      const error =
        reason instanceof Error
          ? reason
          : new Error(typeof reason === 'string' ? reason : 'Unhandled promise rejection');
      trackError(error, { unhandled: true, type: 'unhandledrejection' });
    }

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  const value: TelemetryContextType = {
    trackError,
    trackPageView,
    trackAction,
    trackPerformance,
  };

  return (
    <TelemetryContext.Provider value={value}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    throw new Error('useTelemetry must be used within a TelemetryProvider');
  }
  return ctx;
}
