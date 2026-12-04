export type WatcherLocale = 'ru' | 'en';

export type WatcherCategory =
  | 'ai-ru'
  | 'ai-en'
  | 'cybersec-ru'
  | 'cybersec-en'
  | 'it-ru'
  | 'it-en'
  | 'politics-ru'
  | 'politics-en'
  | 'frontier-ru'
  | 'frontier-en'
  | 'crypto-ru'
  | 'crypto-en'
  | 'economy-ru'
  | 'economy-en'
  | 'science-ru'
  | 'science-en'
  | string;

const TOPIC_TO_FEED_SLUG: Record<string, string> = {
  ai: 'spark-ai',
  cybersec: 'spark-cyber-security',
  it: 'spark-habr',
  habr: 'spark-habr',
  politics: 'spark-politics',
  frontier: 'spark-news-and-frontier',
  crypto: 'spark-crypto',
  economy: 'spark-economy',
  science: 'spark-science',
};

export function resolveFolderLocaleFromMeta(
  slug?: string | null,
  title?: string | null,
  explicitLocale?: string | null
): WatcherLocale {
  const normLocale = (explicitLocale || '').trim().toLowerCase();
  if (normLocale === 'ru' || normLocale === 'en') {
    return normLocale;
  }
  const normSlug = (slug || '').trim().toLowerCase();
  if (normSlug.endsWith('-ru') || normSlug.endsWith('_ru') || normSlug === 'habr') {
    return 'ru';
  }
  if (normSlug.endsWith('-en') || normSlug.endsWith('_en')) {
    return 'en';
  }
  if (/[а-яёА-ЯЁ]/.test(title || '')) {
    return 'ru';
  }
  return 'en';
}

export function resolveDefaultFeedSlugForCategory(category?: string | null): string {
  const raw = (category || 'general').trim().toLowerCase();
  const base = raw.replace(/[-_](ru|en)$/i, '');
  return TOPIC_TO_FEED_SLUG[base] || `spark-${base || 'general'}`;
}

export type WatcherProtocol = 'rss' | 'atom' | 'json_api' | 'sse';

export type WatcherNeuronStatus =
  | 'IDLE'
  | 'POLLING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'ERROR'
  | 'PAUSED';

export interface WatcherFolder {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  locale: WatcherLocale;
  isSystem: boolean;
  watchersCount?: number;
  createdAt: string;
}

export interface WatcherConfig {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: WatcherCategory;
  feedSlug: string;
  url: string;
  protocol: WatcherProtocol;
  pollIntervalSeconds: number;
  cronExpression?: string;
  defaultTags: string[];
  isPrimary?: boolean;
  enabled: boolean;
  icon?: string;
}

export interface WatcherState {
  id: string;
  slug: string;
  title: string;
  description?: string;
  category: WatcherCategory;
  feedSlug: string;
  status: WatcherNeuronStatus;
  lastPingAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  etag: string | null;
  lastModified: string | null;
  consecutiveFailures: number;
  totalPings: number;
  totalItemsIngested: number;
  lastLatencyMs: number;
  url?: string;
  protocol?: WatcherProtocol;
  pollIntervalSeconds?: number;
  isPrimary?: boolean;
  enabled?: boolean;
  icon?: string;
}

export interface RawFeedItem {
  guid: string;
  url: string;
  title: string;
  summary: string;
  contentHtml?: string;
  rawText?: string;
  pubDate: string; // ISO 8601 string
  author?: string;
  categories?: string[];
  imageUrl?: string;
  contentOrigin?: 'feed' | 'scraped' | 'ai_generated';
}
