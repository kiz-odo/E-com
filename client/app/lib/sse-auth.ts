import { auth } from '@/app/lib/firebase';

type SseHandlers = {
  onData?: (rawData: string, eventName?: string) => void;
};

/**
 * Opens an SSE stream with Authorization header (no JWT in query string).
 * Parses minimal SSE framing: optional `event:` + one `data:` line per block.
 */
export function connectAuthenticatedSse(
  url: string,
  handlers: SseHandlers,
  getCachedToken: () => string | null,
  signal: AbortSignal,
): { close: () => void } {
  const ac = new AbortController();
  const onParentAbort = () => ac.abort();
  signal.addEventListener('abort', onParentAbort);

  void (async () => {
    const headers = new Headers({ Accept: 'text/event-stream' });
    let bearer = getCachedToken();
    if (!bearer && auth.currentUser) {
      try {
        bearer = await auth.currentUser.getIdToken();
      } catch {
        bearer = null;
      }
    }
    if (bearer) headers.set('Authorization', `Bearer ${bearer}`);

    try {
      const res = await fetch(url, {
        credentials: 'include',
        headers,
        signal: ac.signal,
        cache: 'no-store',
      });
      if (!res.ok || !res.body) return;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!ac.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sep: number;
        while ((sep = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);

          let eventName: string | undefined;
          const dataLines: string[] = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trimStart());
            }
          }
          if (dataLines.length) {
            handlers.onData?.(dataLines.join('\n'), eventName);
          }
        }
      }
    } catch {
      // Abort is expected on unmount / user change
    }
  })();

  return {
    close: () => {
      signal.removeEventListener('abort', onParentAbort);
      ac.abort();
    },
  };
}
