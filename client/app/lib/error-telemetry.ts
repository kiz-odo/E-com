import { buildApiUrl } from './api-url';

type TelemetrySource = 'error-boundary' | 'next-error-page' | 'window-error' | 'unhandledrejection';

type ReportClientErrorOptions = {
  source: TelemetrySource;
  componentStack?: string;
  digest?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  level?: 'error' | 'warning';
};

type NormalizedError = {
  message: string;
  stack?: string;
};

const truncate = (value: string, maxLength: number): string => {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 3)}...`;
};

const normalizeError = (error: unknown): NormalizedError => {
  if (error instanceof Error) {
    return {
      message: truncate(error.message || 'Unknown error', 2000),
      stack: error.stack ? truncate(error.stack, 8000) : undefined,
    };
  }

  if (typeof error === 'string') {
    return { message: truncate(error, 2000) };
  }

  try {
    return {
      message: truncate(JSON.stringify(error) || 'Unknown error', 2000),
    };
  } catch {
    return { message: 'Unknown error' };
  }
};

const sendTelemetry = (payload: Record<string, unknown>): void => {
  const telemetryEndpoint = buildApiUrl('/events/client-error');
  const body = JSON.stringify(payload);

  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([body], { type: 'application/json' });
    const queued = navigator.sendBeacon(telemetryEndpoint, blob);
    if (queued) return;
  }

  void fetch(telemetryEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body,
    credentials: 'include',
    keepalive: true,
    cache: 'no-store',
  }).catch(() => {
    // Intentionally swallow telemetry failures.
  });
};

export const reportClientError = (error: unknown, options: ReportClientErrorOptions): void => {
  if (process.env.NODE_ENV !== 'production') return;
  if (typeof window === 'undefined') return;

  try {
    const normalized = normalizeError(error);

    sendTelemetry({
      source: options.source,
      level: options.level || 'error',
      message: normalized.message,
      stack: normalized.stack,
      componentStack: options.componentStack ? truncate(options.componentStack, 8000) : undefined,
      digest: options.digest ? truncate(options.digest, 256) : undefined,
      filename: options.filename ? truncate(options.filename, 2048) : undefined,
      lineno: options.lineno,
      colno: options.colno,
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
    });
  } catch {
    // Never throw from telemetry path.
  }
};
