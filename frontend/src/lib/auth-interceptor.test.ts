import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthenticatedFetch } from './auth-interceptor';
import { isApiRequest, safeAttachmentUrl } from './api-security';

beforeEach(() => {
  vi.stubGlobal('window', { location: new URL('https://tickets.test/login') });
  vi.stubEnv('VITE_API_URL', 'https://tickets.test/api');
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('API credentials', () => {
  it.each([
    'https://storage.test/storage/v1/object/sign/private/file.txt',
    'https://attacker.test/api/Tickets',
    'https://tickets.test.attacker.test/api/Tickets',
    'https://tickets.test/api-other',
    'https://tickets.test/assets/main.js',
  ])('never injects a token or refreshes on an external/non-API URL: %s', async url => {
    const native = vi.fn().mockResolvedValue(new Response('unauthorized', { status: 401 }));
    const refresh = vi.fn();
    const wrapped = createAuthenticatedFetch({ fetch: native, getToken: () => 'secret', refresh, logout: vi.fn() });
    await wrapped(url);
    expect(native).toHaveBeenCalledWith(url, undefined);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('adds authorization only to the configured API, preserving Request headers and body', async () => {
    const native = vi.fn(async (input: Request) => {
      expect(input.headers.get('Authorization')).toBe('Bearer secret');
      expect(input.headers.get('X-Trace')).toBe('preserved');
      expect(await input.text()).toBe('{"title":"test"}');
      expect(input.redirect).toBe('error');
      return new Response('{}');
    });
    const wrapped = createAuthenticatedFetch({ fetch: native as typeof fetch, getToken: () => 'secret', refresh: vi.fn(), logout: vi.fn() });
    await wrapped(new Request('https://tickets.test/api/Tickets', { method: 'POST', headers: { 'X-Trace': 'preserved' }, body: '{"title":"test"}' }));
  });

  it('retries a POST using the new access token and the original request body', async () => {
    let token = 'old';
    const bodies: string[] = [];
    const headers: string[] = [];
    const native = vi.fn(async (request: Request) => {
      bodies.push(await request.text()); headers.push(request.headers.get('Authorization')!);
      return new Response('{}', { status: headers.length === 1 ? 401 : 200 });
    });
    const refresh = vi.fn(async () => { token = 'new'; return true; });
    const wrapped = createAuthenticatedFetch({ fetch: native as typeof fetch, getToken: () => token, refresh, logout: vi.fn() });
    expect((await wrapped('/api/Tickets', { method: 'POST', body: 'original-body' })).status).toBe(200);
    expect(bodies).toEqual(['original-body', 'original-body']);
    expect(headers).toEqual(['Bearer old', 'Bearer new']);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('does not recursively refresh or inject bearer tokens on session endpoints', async () => {
    const native = vi.fn(async (request: Request) => {
      expect(request.headers.has('Authorization')).toBe(false);
      return new Response('', { status: 401 });
    });
    const refresh = vi.fn();
    const wrapped = createAuthenticatedFetch({ fetch: native as typeof fetch, getToken: () => 'secret', refresh, logout: vi.fn() });
    await wrapped('/api/Auth/Refresh', { method: 'POST' });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('matches the API path on a segment boundary', () => {
    expect(isApiRequest('/api/Tickets')).toBe(true);
    expect(isApiRequest('/api-other')).toBe(false);
    expect(isApiRequest('https://attacker.test/api/Tickets')).toBe(false);
  });
});

describe('attachment URLs', () => {
  it.each(['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'https://attacker.test/file.pdf', 'http://storage.test/file.pdf', 'https://user:secret@storage.test/file.pdf'])('rejects an unsafe preview: %s', url => {
    expect(safeAttachmentUrl(url)).toBeUndefined();
  });
  it('accepts only signed-download routes on the configured API', () => {
    const path = '/api/attachments/11111111-1111-1111-1111-111111111111/content?expires=123&signature=temporary';
    expect(safeAttachmentUrl(path)).toBe('https://tickets.test' + path);
    expect(safeAttachmentUrl('/api/Auth/Refresh')).toBeUndefined();
    expect(safeAttachmentUrl('https://storage.test/file.pdf')).toBeUndefined();
  });
  it('resolves a relative download path against an API hosted on a different origin', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.test/api');
    const path = '/api/attachments/11111111-1111-1111-1111-111111111111/content?expires=123&signature=temporary';
    expect(safeAttachmentUrl(path)).toBe('https://api.test' + path);
    expect(safeAttachmentUrl('https://tickets.test' + path)).toBeUndefined();
  });
});
