import { describe, it, expect, vi, afterEach } from 'vitest';
import http from 'node:http';
import { CoreCombinatorClient } from '@lemon/core-combinator-sdk';
import { WatchersEngine } from '../dist/orchestrator/watchers-engine.js';

const originalFetch = global.fetch;

function createBaseConfig(overrides = {}) {
  return {
    port: 3040,
    databaseUrl: 'postgresql://lemon:lemon_secret@127.0.0.1:5437/lemon_watchers',
    lemonBusUrl: 'http://127.0.0.1:3030',
    geminiApiKey: '',
    geminiModel: 'gemini-2.5-flash',
    deviceId: 'test-watchers',
    defaultPollIntervalSeconds: 900,
    enableAiEnrichment: false,
    coreCombinatorUrl: 'http://127.0.0.1:3000/api',
    coreShardProjectSlug: 'lemon-watchers',
    shardDiscoveryUrl: 'http://127.0.0.1:3000/api',
    enableCoreCombinator: true,
    aiServiceUrl: 'http://127.0.0.1:3006',
    aiServiceApiKey: 'test',
    enableAiService: false,
    mediaHubUrl: 'http://127.0.0.1:3005',
    mediaHubApiKey: 'test',
    enableMediaHub: false,
    enableCoverGeneration: false,
    projectariumUrl: 'http://127.0.0.1:3000/api',
    enableProjectarium: false,
    frontendPort: 4200,
    busModerationMode: true,
    rawNewsTtlHours: 72,
    ...overrides,
  };
}

describe('WatchersEngine Project Shard Routing', () => {
  afterEach(() => {
    global.fetch = originalFetch;
    CoreCombinatorClient.clearShardCache();
  });

  it('resolves and attaches dedicated lemon-watchers shard via Projectarium', async () => {
    global.fetch = vi.fn(async (url) => {
      if (String(url).includes('/projectarium/shards/resolve?projectSlug=lemon-watchers')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            projectSlug: 'lemon-watchers',
            mode: 'dedicated-shard',
            apiBaseUrl: 'http://192.168.1.100:4326/api',
            shard: {
              shardId: 'shard-lemon-watchers-01',
              tier: 'dedicated',
              status: 'ONLINE',
            },
            resolvedAt: '2026-11-28T12:00:00.000Z',
          }),
        };
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });

    const engine = new WatchersEngine(createBaseConfig());
    expect(engine.combinator).toBeDefined();

    await engine.combinator.resolveAndAttachShard({
      projectSlug: 'lemon-watchers',
      projectariumUrl: 'http://127.0.0.1:3000/api',
      fallbackBaseUrl: 'http://127.0.0.1:3000/api',
      forceRefresh: true,
    });

    const status = engine.getCombinatorStatus();
    expect(status.enabled).toBe(true);
    expect(status.projectSlug).toBe('lemon-watchers');
    expect(status.shardMode).toBe('dedicated-shard');
    expect(status.shardId).toBe('shard-lemon-watchers-01');
    expect(status.baseUrl).toBe('http://192.168.1.100:4326/api');
  });

  it('falls back to shared-logical Main Shard when Projectarium is unreachable', async () => {
    global.fetch = vi.fn(async () => {
      throw new Error('ECONNREFUSED');
    });

    const engine = new WatchersEngine(createBaseConfig());
    await engine.combinator.resolveAndAttachShard({
      projectSlug: 'lemon-watchers',
      projectariumUrl: 'http://127.0.0.1:3000/api',
      fallbackBaseUrl: 'http://127.0.0.1:3000/api',
      forceRefresh: true,
    });

    const status = engine.getCombinatorStatus();
    expect(status.shardMode).toBe('shared-logical');
    expect(status.shardId).toBeNull();
    expect(status.baseUrl).toBe('http://127.0.0.1:3000/api');
  });
});

describe('Lemon-Watchers Core Combinator Shard Resolution', () => {
  const servers = [];

  afterEach(async () => {
    CoreCombinatorClient.clearShardCache();
    global.fetch = originalFetch;
    while (servers.length > 0) {
      const srv = servers.pop();
      await new Promise((resolve) => srv.close(() => resolve()));
    }
  });

  it('retargets CoreCombinatorClient to dedicated lemon-watchers shard via resolveAndAttachShard', async () => {
    let shardHit = false;
    let projectHeader = '';

    const shardServer = http.createServer((req, res) => {
      if (req.url === '/api/flows/stream/metrics') {
        shardHit = true;
        projectHeader = String(req.headers['x-project-slug'] || '');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ totalImpulsesReceived: 7, overallReductionRate: 50 }));
        return;
      }
      res.writeHead(404);
      res.end();
    });
    servers.push(shardServer);
    await new Promise((resolve) => shardServer.listen(0, '127.0.0.1', () => resolve()));
    const shardPort = shardServer.address().port;

    const projectariumServer = http.createServer((req, res) => {
      if (req.url?.startsWith('/api/projectarium/shards/resolve')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            projectSlug: 'lemon-watchers',
            mode: 'dedicated-shard',
            apiBaseUrl: `http://127.0.0.1:${shardPort}/api`,
            shard: { shardId: 'shard-lemon-watchers-01', tier: 'dedicated' },
            resolvedAt: new Date().toISOString(),
          })
        );
        return;
      }
      res.writeHead(404);
      res.end();
    });
    servers.push(projectariumServer);
    await new Promise((resolve) => projectariumServer.listen(0, '127.0.0.1', () => resolve()));
    const projPort = projectariumServer.address().port;

    const client = new CoreCombinatorClient({
      baseUrl: `http://127.0.0.1:${projPort}/api`,
      projectSlug: 'lemon-watchers',
    });

    const res = await client.resolveAndAttachShard({
      projectSlug: 'lemon-watchers',
      projectariumUrl: `http://127.0.0.1:${projPort}/api`,
      fallbackBaseUrl: `http://127.0.0.1:${projPort}/api`,
    });

    expect(res.mode).toBe('dedicated-shard');
    expect(client.baseUrl).toBe(`http://127.0.0.1:${shardPort}/api`);

    const metrics = await client.getOptimizationMetrics();
    expect(shardHit).toBe(true);
    expect(projectHeader).toBe('lemon-watchers');
    expect(metrics.totalImpulsesReceived).toBe(7);
  });
});
