const DEFAULT_API_BASE = '/api';
const DEFAULT_LOCAL_DEV_API_BASE = 'http://localhost:5000/api';

const LOCAL_BROWSER_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', 'server']);

const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

const isAbsoluteHttpUrl = (value: string): boolean => /^https?:\/\//i.test(value);

const isLocalBrowserHost = (hostname: string): boolean => LOCAL_BROWSER_HOSTS.has(hostname);

export const getApiBaseUrl = (): string => {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!configured) return DEFAULT_API_BASE;

  const normalized = trimTrailingSlash(configured);

  if (typeof window === 'undefined') {
    return normalized;
  }

  if (!isAbsoluteHttpUrl(normalized)) {
    return normalized.startsWith('/') ? normalized : `/${normalized}`;
  }

  try {
    const parsed = new URL(normalized);

    // Local/dev hosts are often unreachable from the browser in containerized setups.
    if (LOCAL_BROWSER_HOSTS.has(parsed.hostname)) {
      return DEFAULT_API_BASE;
    }

    return trimTrailingSlash(parsed.toString());
  } catch {
    return DEFAULT_API_BASE;
  }
};

export const buildApiUrl = (path: string): string => {
  const endpoint = path.startsWith('/') ? path : `/${path}`;
  const base = trimTrailingSlash(getApiBaseUrl());
  return `${base}${endpoint}`;
};

export const getSseApiBaseUrl = (): string => {
  const base = getApiBaseUrl();

  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') {
    return base;
  }

  if (!isLocalBrowserHost(window.location.hostname)) {
    return base;
  }

  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured && isAbsoluteHttpUrl(configured)) {
    try {
      const parsed = new URL(trimTrailingSlash(configured));
      if (isLocalBrowserHost(parsed.hostname)) {
        return trimTrailingSlash(parsed.toString());
      }
      return base;
    } catch {
      return base;
    }
  }

  if (!configured) {
    return DEFAULT_LOCAL_DEV_API_BASE;
  }

  return base;
};

export const buildSseUrl = (path: string): string => {
  const endpoint = path.startsWith('/') ? path : `/${path}`;
  const base = trimTrailingSlash(getSseApiBaseUrl());
  return `${base}${endpoint}`;
};
