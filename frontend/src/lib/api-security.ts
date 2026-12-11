export function apiBaseUrl(): URL {
  const configured = (import.meta.env.VITE_API_URL as string | undefined) || '/api';
  const base = new URL(configured, window.location.origin);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password ||
      (window.location.protocol === 'https:' && base.protocol !== 'https:')) {
    throw new Error('URL da API invalida.');
  }
  base.pathname = base.pathname.replace(/\/$/, '');
  if (!/\/api$/i.test(base.pathname)) base.pathname += '/api';
  base.search = ''; base.hash = '';
  return base;
}

export function isApiRequest(input: RequestInfo | URL): boolean {
  try {
    const raw = input instanceof Request ? input.url : String(input);
    const target = new URL(raw, window.location.href);
    const base = apiBaseUrl();
    return target.origin === base.origin &&
      (target.pathname === base.pathname || target.pathname.startsWith(base.pathname + '/'));
  } catch { return false; }
}

export function safeAttachmentUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const base = apiBaseUrl();
    const url = new URL(raw, base.origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.origin !== base.origin ||
        !url.pathname.startsWith(base.pathname + '/attachments/') ||
        !/^\/attachments\/[0-9a-f-]{36}\/content$/i.test(url.pathname.slice(base.pathname.length)) ||
        (window.location.protocol === 'https:' && url.protocol !== 'https:')) return undefined;
    return url.href;
  } catch { return undefined; }
}
