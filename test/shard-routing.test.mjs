import { describe, it, expect, afterEach } from 'vitest';
import http from 'node:http';
import { CoreCombinatorClient } from '@lemon/core-combinator-sdk';

describe('Lemon-Watchers Core Combinator Shard Resolution', () => {
  const servers = [];

  afterEach(async () => {
    CoreCombinatorClient.clearShardCache();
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
