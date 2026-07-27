import * as fs from 'fs';
import * as http from 'http';
import * as path from 'path';
import { spawnSync } from 'child_process';
import supertest from 'supertest';
import type * as request from 'supertest';

export interface TestClient {
  post(path: string): request.Test;
  get(path: string): request.Test;
  patch(path: string): request.Test;
  put(path: string): request.Test;
  delete(path: string): request.Test;
  close(): Promise<void>;
}

// Deployed mode: hit a real URL over HTTP
class RemoteClient implements TestClient {
  constructor(private baseUrl: string) {}
  post(p: string) {
    return supertest(this.baseUrl).post(p);
  }
  get(p: string) {
    return supertest(this.baseUrl).get(p);
  }
  patch(p: string) {
    return supertest(this.baseUrl).patch(p);
  }
  put(p: string) {
    return supertest(this.baseUrl).put(p);
  }
  delete(p: string) {
    return supertest(this.baseUrl).delete(p);
  }
  async close() {}
}

const ROOT = path.resolve(__dirname, '..', '..');

/**
 * Local mode: boot the Next.js app in-process (production build) and serve it
 * through a plain node http server. supertest binds it to an ephemeral port,
 * so no port is ever hardcoded.
 */
class LocalClient implements TestClient {
  private server?: http.Server;
  private nextApp?: { prepare(): Promise<void>; getRequestHandler(): http.RequestListener; close?(): Promise<void> };

  async init() {
    this.ensureBuild();

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const next = require('next');
    this.nextApp = next({ dev: false, dir: ROOT });
    await this.nextApp!.prepare();

    const handler = this.nextApp!.getRequestHandler();
    this.server = http.createServer((req, res) => {
      handler(req, res);
    });
  }

  /** Build the app once if there is no usable production build yet. */
  private ensureBuild() {
    const buildId = path.join(ROOT, '.next', 'BUILD_ID');
    const manifest = path.join(ROOT, '.next', 'build-manifest.json');
    if (fs.existsSync(buildId) && fs.existsSync(manifest)) return;

    const result = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['next', 'build'], {
      cwd: ROOT,
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'production' },
    });
    if (result.status !== 0) {
      throw new Error(`"next build" failed with exit code ${result.status}`);
    }
  }

  private get target(): http.Server {
    if (!this.server) throw new Error('LocalClient not initialised - call init() first');
    return this.server;
  }

  post(p: string) {
    return supertest(this.target).post(p);
  }
  get(p: string) {
    return supertest(this.target).get(p);
  }
  patch(p: string) {
    return supertest(this.target).patch(p);
  }
  put(p: string) {
    return supertest(this.target).put(p);
  }
  delete(p: string) {
    return supertest(this.target).delete(p);
  }

  async close() {
    if (this.server && this.server.listening) {
      await new Promise<void>(resolve => this.server!.close(() => resolve()));
    }
    if (this.nextApp && typeof this.nextApp.close === 'function') {
      try {
        await this.nextApp.close();
      } catch {
        /* ignore */
      }
    }
  }
}

export async function createClient(): Promise<TestClient> {
  const appUrl = process.env.APP_URL;
  if (appUrl) {
    console.log(`[test] Running against deployed app: ${appUrl}`);
    return new RemoteClient(appUrl.replace(/\/$/, ''));
  }
  console.log('[test] Running locally with an in-process Next.js server');
  const client = new LocalClient();
  await client.init();
  return client;
}
