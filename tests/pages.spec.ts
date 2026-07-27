import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createClient, TestClient } from './utils/client';

/** Routes derived from the pages/ directory. */
const ROUTES = ['/', '/customizeStyle', '/disableOnBlurValidation', '/asyncValidate'];

describe('SSR pages', () => {
  let client: TestClient;

  beforeAll(async () => {
    client = await createClient();
  }, 300_000);

  afterAll(async () => {
    await client.close();
  });

  it('GET / returns 200 with an HTML document', async () => {
    const res = await client.get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toMatch(/<html/i);
    expect(res.text).toMatch(/<\/html>/i);
    expect(res.text.length).toBeGreaterThan(500);
  });

  it('GET / renders the app shell (title + next data)', async () => {
    const res = await client.get('/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('react-multi-email');
    expect(res.text).toContain('__NEXT_DATA__');
    expect(res.text).toMatch(/<div id="__next"/);
  });

  it('GET / server-renders the multi-email widget markup', async () => {
    const res = await client.get('/');

    expect(res.status).toBe(200);
    // the ReactMultiEmail component renders an input with a placeholder
    expect(res.text).toMatch(/<input/);
    expect(res.text).toContain('Input your email');
    expect(res.text).toMatch(/react-multi-email/);
  });

  it.each(ROUTES)('GET %s returns 200 HTML', async route => {
    const res = await client.get(route);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toMatch(/<div id="__next"/);
    expect(res.text).toContain('__NEXT_DATA__');
  });

  it('each page reports its own route in __NEXT_DATA__', async () => {
    for (const route of ROUTES) {
      const res = await client.get(route);
      expect(res.status).toBe(200);

      const match = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(res.text);
      expect(match, `no __NEXT_DATA__ on ${route}`).toBeTruthy();

      const data = JSON.parse(match![1]);
      expect(typeof data.page).toBe('string');
      expect(data.page).toBe(route);
      expect(data).toHaveProperty('buildId');
      expect(typeof data.buildId).toBe('string');
    }
  });

  it('renders the example heading for each demo page', async () => {
    const headings: Record<string, string> = {
      '/': 'Basic',
      '/customizeStyle': 'CustomizeStyle',
      '/disableOnBlurValidation': 'DisableOnBlurValidation',
      '/asyncValidate': 'AsyncValidate',
    };

    for (const [route, heading] of Object.entries(headings)) {
      const res = await client.get(route);
      expect(res.status).toBe(200);
      expect(res.text, `"${heading}" missing on ${route}`).toContain(heading);
    }
  });

  it('serves the nav tabs linking every demo route', async () => {
    const res = await client.get('/');

    expect(res.status).toBe(200);
    for (const label of ['Basic', 'CustomizeStyle', 'DisableOnBlurValidation', 'AsyncValidate']) {
      expect(res.text).toContain(label);
    }
  });

  it('returns 404 for an unknown route', async () => {
    const res = await client.get(`/definitely-not-a-page-${Date.now()}`);

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });
});
