import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiBaseUrl, isApiRequest, safeAttachmentUrl } from './api-security';

describe('api-security', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '/api');
    vi.stubGlobal('window', {
      location: {
        origin: 'https://tickets.example.com',
        href: 'https://tickets.example.com/tickets',
        protocol: 'https:',
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('resolves relative /api base URL against current origin', () => {
    const base = apiBaseUrl();
    expect(base.origin).toBe('https://tickets.example.com');
    expect(base.pathname).toBe('/api');
  });

  it('identifies same-origin /api requests and rejects external origins', () => {
    expect(isApiRequest('/api/tickets')).toBe(true);
    expect(isApiRequest('https://tickets.example.com/api/auth/login')).toBe(true);
    expect(isApiRequest('https://evil.example.com/api/tickets')).toBe(false);
    expect(isApiRequest('/assets/logo.png')).toBe(false);
  });

  it('accepts valid same-origin attachment content URLs with UUID', () => {
    const valid = '/api/attachments/123e4567-e89b-12d3-a456-426614174000/content';
    expect(safeAttachmentUrl(valid)).toBe(
      'https://tickets.example.com/api/attachments/123e4567-e89b-12d3-a456-426614174000/content',
    );
  });

  it('rejects unsafe, cross-origin, path-traversal, or malformed attachment URLs', () => {
    expect(safeAttachmentUrl(null)).toBeUndefined();
    expect(safeAttachmentUrl('')).toBeUndefined();
    expect(safeAttachmentUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeAttachmentUrl('https://evil.example.com/api/attachments/123e4567-e89b-12d3-a456-426614174000/content')).toBeUndefined();
    expect(safeAttachmentUrl('/api/attachments/../secret/content')).toBeUndefined();
    expect(safeAttachmentUrl('/api/attachments/not-a-uuid/content')).toBeUndefined();
    expect(safeAttachmentUrl('http://tickets.example.com/api/attachments/123e4567-e89b-12d3-a456-426614174000/content')).toBeUndefined();
  });
});
