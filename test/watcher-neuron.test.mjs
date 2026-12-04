import { describe, it, expect, vi, afterEach } from 'vitest';
import { WatcherNeuron } from '../dist/neurons/watcher.neuron.js';

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

describe('WatcherNeuron Mutex & Activation Guard', () => {
  it('returns status 409 disabled when poll() is called on paused watcher', async () => {
    const mockDb = {
      recordPing: vi.fn(),
      updateWatcherState: vi.fn(),
    };
    const mockGemini = {};
    const mockBus = {};

    const neuron = new WatcherNeuron({
      config: {
        id: 'test-watcher-1',
        slug: 'test-slug',
        title: 'Test',
        url: 'https://example.com/rss',
        protocol: 'rss',
        category: 'ai',
        pollIntervalSeconds: 60,
        enabled: false,
      },
      initialState: {
        id: 'test-watcher-1',
        slug: 'test-slug',
        enabled: false,
        status: 'PAUSED',
        lastPingAt: null,
        lastSuccessAt: null,
        lastError: null,
        etag: null,
        lastModified: null,
        consecutiveFailures: 0,
        totalPings: 0,
        totalItemsIngested: 0,
        lastLatencyMs: 0,
      },
      db: mockDb,
      gemini: mockGemini,
      busRelay: mockBus,
    });

    const pingResult = await neuron.poll();

    expect(pingResult.statusCode).toBe(409);
    expect(pingResult.error).toContain('Mutex Guard inactive');
    expect(mockDb.recordPing).not.toHaveBeenCalled();
    expect(mockDb.updateWatcherState).not.toHaveBeenCalled();
  });

  it('registers composite neuron with 6 flows in Core Combinator on start()', async () => {
    const ensureCompositeNeuron = vi.fn().mockResolvedValue({
      neuron: { id: 'folder-cybersec-123', path: 'watchers.news.cybersec_feed' },
      flows: {
        context: { id: 'flow-ctx-1' },
        circuitBreaker: { id: 'flow-cb-1' },
        timer: { id: 'flow-timer-1' },
        mutex: { id: 'flow-mutex-1' },
        batch: { id: 'flow-batch-1' },
        observer: { id: 'flow-obs-1' },
      },
    });

    const subscribeMock = vi.fn().mockReturnValue(() => {});

    const mockCombinator = {
      neurons: { ensureCompositeNeuron },
      stream: { subscribe: subscribeMock },
      acquireLease: vi.fn(),
      chronicle: { recordSuccess: vi.fn(), recordFailure: vi.fn(), recordMetric: vi.fn() },
      batch: { pushMany: vi.fn() },
    };

    const neuron = new WatcherNeuron({
      config: {
        id: 'cybersec-1',
        slug: 'cybersec-feed',
        title: 'CyberSec Bulletin',
        url: 'https://example.com/cyber.xml',
        protocol: 'rss',
        category: 'cybersec',
        pollIntervalSeconds: 120,
        enabled: true,
      },
      initialState: {
        id: 'cybersec-1',
        slug: 'cybersec-feed',
        enabled: true,
        status: 'IDLE',
        lastPingAt: null,
        lastSuccessAt: null,
        lastError: null,
        etag: null,
        lastModified: null,
        consecutiveFailures: 0,
        totalPings: 0,
        totalItemsIngested: 0,
        lastLatencyMs: 0,
      },
      db: { recordPing: vi.fn(), updateWatcherState: vi.fn() },
      gemini: {},
      busRelay: {},
      combinator: mockCombinator,
    });

    await neuron.start();

    expect(ensureCompositeNeuron).toHaveBeenCalledTimes(1);
    const callArg = ensureCompositeNeuron.mock.calls[0][0];
    expect(callArg.name).toBe('CyberSec Bulletin');
    expect(callArg.path).toBe('watchers.news.cybersec_feed');
    expect(callArg.flows.circuitBreaker).toBeDefined();
    expect(callArg.flows.mutex.gate).toEqual({ requireCircuitBreaker: 'CLOSED' });
    expect(callArg.flows.timer.intervalSeconds).toBe(120);

    expect(subscribeMock).toHaveBeenCalledWith(
      expect.objectContaining({
        folderId: 'folder-cybersec-123',
        impulseType: 'TIMER_TICK',
      }),
      expect.any(Function),
    );

    neuron.stop();
  });

  it('blocks poll with 423 when Core Combinator Activation Gate rejects lease', async () => {
    const mockLeaseRelease = vi.fn();
    const mockCombinator = {
      neurons: {
        ensureCompositeNeuron: vi.fn().mockResolvedValue({
          neuron: { id: 'folder-ai-1' },
          flows: {
            mutex: { id: 'mutex-flow-ai' },
            circuitBreaker: { id: 'cb-flow-ai' },
          },
        }),
      },
      stream: { subscribe: vi.fn().mockReturnValue(() => {}) },
      acquireLease: vi.fn().mockRejectedValue(
        new Error('Activation Gate blocked flow: expected CLOSED, found OPEN'),
      ),
      chronicle: { recordSuccess: vi.fn(), recordFailure: vi.fn(), recordMetric: vi.fn() },
      batch: { pushMany: vi.fn() },
    };

    const neuron = new WatcherNeuron({
      config: {
        id: 'ai-1',
        slug: 'ai-front',
        title: 'AI Frontier',
        url: 'https://example.com/ai.xml',
        protocol: 'atom',
        category: 'ai',
        pollIntervalSeconds: 60,
        enabled: true,
      },
      initialState: {
        id: 'ai-1',
        slug: 'ai-front',
        enabled: true,
        status: 'IDLE',
        lastPingAt: null,
        lastSuccessAt: null,
        lastError: null,
        etag: null,
        lastModified: null,
        consecutiveFailures: 0,
        totalPings: 0,
        totalItemsIngested: 0,
        lastLatencyMs: 0,
      },
      db: { recordPing: vi.fn(), updateWatcherState: vi.fn() },
      gemini: {},
      busRelay: {},
      combinator: mockCombinator,
    });

    await neuron.start();

    const result = await neuron.poll();

    expect(result.statusCode).toBe(423);
    expect(result.id).toBe('gate-blocked');
    expect(result.error).toContain('Core Combinator Gate blocked');
    expect(mockCombinator.acquireLease).toHaveBeenCalledWith('mutex-flow-ai', expect.any(Object));

    neuron.stop();
  });

  it('enriches missing RSS item imageUrl from article page og:image during poll()', async () => {
    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <item>
          <title>РБК новость без enclosure</title>
          <link>https://www.rbc.ru/rbcfreenews/test-1</link>
          <guid>rbc-test-1</guid>
          <description><![CDATA[Короткий анонс]]></description>
        </item>
      </channel>
    </rss>`;

    global.fetch = vi.fn().mockResolvedValue(
      new Response(rssXml, {
        status: 200,
        headers: { 'content-type': 'application/xml' },
      })
    );

    const insertRawNews = vi.fn().mockImplementation(async (item) => ({
      id: 'raw-rbc-1',
      ...item,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    }));

    const mockDb = {
      isItemAlreadyIngested: vi.fn().mockResolvedValue(false),
      insertRawNews,
      recordPing: vi.fn().mockResolvedValue({
        id: 'ping-1',
        watcherId: 'w-rbc-news',
        statusCode: 200,
        latencyMs: 12,
        itemsFound: 1,
        newItemsCount: 1,
        createdAt: new Date().toISOString(),
      }),
      updateWatcherState: vi.fn().mockResolvedValue(undefined),
    };

    const fetchOriginalImageUrlFromPage = vi
      .fn()
      .mockResolvedValue('https://s0.rbk.ru/v6_top_pics/media/img/0/53/og-poster.jpg');

    const neuron = new WatcherNeuron({
      config: {
        id: 'w-rbc-news',
        slug: 'pub-rbc-news',
        title: 'РБК',
        description: '',
        category: 'politics',
        feedSlug: 'spark-politics',
        url: 'https://rssexport.rbc.ru/rbcnews/news/30/full.rss',
        protocol: 'rss',
        pollIntervalSeconds: 600,
        defaultTags: ['rbc'],
        enabled: true,
      },
      initialState: {
        id: 'w-rbc-news',
        slug: 'pub-rbc-news',
        title: 'РБК',
        category: 'politics',
        feedSlug: 'spark-politics',
        enabled: true,
        status: 'IDLE',
        lastPingAt: null,
        lastSuccessAt: null,
        lastError: null,
        etag: null,
        lastModified: null,
        consecutiveFailures: 0,
        totalPings: 0,
        totalItemsIngested: 0,
        lastLatencyMs: 0,
      },
      db: mockDb,
      gemini: {},
      busRelay: {},
      mediaCover: { fetchOriginalImageUrlFromPage },
    });

    const emittedRaw = [];
    const sub = neuron.rawNewsFlow$.subscribe((item) => emittedRaw.push(item));

    const ping = await neuron.poll();
    sub.unsubscribe();

    expect(ping.statusCode).toBe(200);
    expect(ping.newItemsCount).toBe(1);
    expect(fetchOriginalImageUrlFromPage).toHaveBeenCalledWith(
      'https://www.rbc.ru/rbcfreenews/test-1',
      4500
    );
    expect(insertRawNews).toHaveBeenCalledWith(
      expect.objectContaining({
        guid: 'rbc-test-1',
        imageUrl: 'https://s0.rbk.ru/v6_top_pics/media/img/0/53/og-poster.jpg',
      })
    );
    expect(emittedRaw[0].imageUrl).toBe(
      'https://s0.rbk.ru/v6_top_pics/media/img/0/53/og-poster.jpg'
    );
  });

  it('filters out hard repo SDK changelogs and stale archive items during poll()', async () => {
    const nowIso = new Date().toUTCString();
    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <item>
          <title>v3.60.0</title>
          <link>https://github.com/openai/openai-python/releases/tag/v3.60.0</link>
          <guid>tag:github.com,2008:Repository/openai-python/v3.60.0</guid>
          <author>openai-sdks[bot]</author>
          <pubDate>${nowIso}</pubDate>
          <description><![CDATA[3.60.0 (2026-11-26) Features api: add spend alerts ( #4335 ) ( 4713afd )]]></description>
        </item>
        <item>
          <title>Archive Post from 2020</title>
          <link>https://openai.com/index/old-post-2020</link>
          <guid>openai-old-2020</guid>
          <pubDate>Wed, 15 Jan 2020 12:00:00 GMT</pubDate>
          <description><![CDATA[Historical archive item.]]></description>
        </item>
        <item>
          <title>GPT-6 models demonstrate intrinsic protein-design capabilities</title>
          <link>https://openai.com/index/gpt-6-protein-design</link>
          <guid>openai-gpt6-protein</guid>
          <pubDate>${nowIso}</pubDate>
          <description><![CDATA[GPT-6 models design protein structures and sequences.]]></description>
        </item>
      </channel>
    </rss>`;

    global.fetch = vi.fn().mockResolvedValue(
      new Response(rssXml, {
        status: 200,
        headers: { 'content-type': 'application/xml' },
      })
    );

    const insertRawNews = vi.fn().mockImplementation(async (item) => ({
      id: 'raw-openai-1',
      ...item,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    }));

    const mockDb = {
      isItemAlreadyIngested: vi.fn().mockResolvedValue(false),
      insertRawNews,
      recordPing: vi.fn().mockImplementation(async (p) => ({
        id: 'ping-openai-1',
        ...p,
        createdAt: new Date().toISOString(),
      })),
      updateWatcherState: vi.fn().mockResolvedValue(undefined),
    };

    const neuron = new WatcherNeuron({
      config: {
        id: 'w-openai-releases',
        slug: 'pub-openai-releases',
        title: 'OpenAI Releases & Updates',
        description: '',
        category: 'ai',
        feedSlug: 'spark-ai',
        url: 'https://openai.com/news/rss.xml',
        protocol: 'rss',
        pollIntervalSeconds: 900,
        defaultTags: ['ai', 'openai'],
        enabled: true,
      },
      initialState: {
        id: 'w-openai-releases',
        slug: 'pub-openai-releases',
        title: 'OpenAI Releases & Updates',
        category: 'ai',
        feedSlug: 'spark-ai',
        enabled: true,
        status: 'IDLE',
        lastPingAt: null,
        lastSuccessAt: null,
        lastError: null,
        etag: null,
        lastModified: null,
        consecutiveFailures: 0,
        totalPings: 0,
        totalItemsIngested: 0,
        lastLatencyMs: 0,
      },
      db: mockDb,
      gemini: {},
      busRelay: {},
    });

    const ping = await neuron.poll();
    expect(ping.statusCode).toBe(200);
    expect(ping.itemsFound).toBe(1);
    expect(ping.newItemsCount).toBe(1);
    expect(insertRawNews).toHaveBeenCalledTimes(1);
    expect(insertRawNews).toHaveBeenCalledWith(
      expect.objectContaining({
        guid: 'openai-gpt6-protein',
        title: 'GPT-6 models demonstrate intrinsic protein-design capabilities',
      })
    );
  });
});
