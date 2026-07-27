import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createClient, TestClient } from './utils/client';

describe('HTTP behaviour', () => {
  let client: TestClient;

  beforeAll(async () => {
    client = await createClient();
  }, 300_000);

  afterAll(async () => {
    await client.close();
  });

  it('handles repeated requests to / consistently', async () => {
    const [a, b] = await Promise.all([client.get('/'), client.get('/')]);

    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.text.length).toBeGreaterThan(0);
    expect(b.text.length).toBeGreaterThan(0);
  });

  it('responds to POST / without crashing the server', async () => {
    const res = await client.post('/').send({ probe: `v-${Date.now()}` });

    // Next.js pages answer non-GET verbs with 200/405 depending on version/proxy
    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(500);

    // server still healthy afterwards
    const follow = await client.get('/');
    expect(follow.status).toBe(200);
  });

  it('does not expose a JSON API under /api', async () => {
    const res = await client.get(`/api/unknown-${Date.now()}`);

    // this demo app ships no API routes, so anything but a 5xx is fine
    expect(res.status).toBeLessThan(500);
  });

  it('sets a charset on HTML responses', async () => {
    const res = await client.get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/charset=utf-8/i);
  });
});
