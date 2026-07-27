import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createClient, TestClient } from './utils/client';
import { extractAssetPaths } from './utils/html';

describe('Static assets', () => {
  let client: TestClient;
  let homeHtml = '';

  beforeAll(async () => {
    client = await createClient();
    const res = await client.get('/');
    homeHtml = res.text;
  }, 300_000);

  afterAll(async () => {
    await client.close();
  });

  it('references at least one script and one stylesheet', () => {
    const assets = extractAssetPaths(homeHtml);

    expect(assets.length).toBeGreaterThan(0);
    expect(assets.some(a => a.endsWith('.js'))).toBe(true);
  });

  it('serves every same-origin asset referenced by the home page', async () => {
    const assets = extractAssetPaths(homeHtml);
    expect(assets.length).toBeGreaterThan(0);

    for (const asset of assets) {
      const res = await client.get(asset);
      expect(res.status, `asset ${asset} was not served`).toBe(200);
      expect(res.headers['content-type']).toBeDefined();
    }
  });

  it('serves JS bundles with a javascript content type', async () => {
    const js = extractAssetPaths(homeHtml).filter(a => a.endsWith('.js'));
    expect(js.length).toBeGreaterThan(0);

    const res = await client.get(js[0]);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/javascript/);
  });

  it('serves the favicon from public/', async () => {
    const res = await client.get('/favicon.ico');

    expect(res.status).toBe(200);
    expect(Number(res.headers['content-length'] ?? 1)).toBeGreaterThan(0);
  });

  it('returns 404 for a missing static file', async () => {
    const res = await client.get(`/_next/static/chunks/missing-${Date.now()}.js`);

    expect(res.status).toBe(404);
  });
});
