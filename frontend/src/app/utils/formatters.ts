import { RawNewsStatus } from '../models';

export function formatDate(isoStr?: string | null): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getResonanceClass(score: number): string {
  if (score >= 80) {
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30';
  }
  if (score >= 60) {
    return 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30';
  }
  return 'bg-tile-subtle text-text-secondary border-tile-border';
}

export function getRawStatusBadgeClass(status: RawNewsStatus): string {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30';
    case 'CONVERTING':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30 animate-pulse';
    case 'CONVERTED':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
    case 'FAILED':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30';
    default:
      return 'bg-tile-subtle text-text-secondary border-tile-border';
  }
}

export function getStoryBadgeClass(type: string): string {
  switch (type) {
    case 'NEWS_COLLECTED':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
    case 'NO_UPDATES':
      return 'bg-tile-subtle text-text-secondary border-tile-border';
    case 'FLOW_ERROR':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30';
    case 'PROXY_LOG':
      return 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/30';
    default:
      return 'bg-tile-subtle text-text-secondary border-tile-border';
  }
}

/**
 * Wraps numbers and counts (+29, 30, +9, 54, +3, 10, etc.) in styled colored spans for rich rendering
 */
export function highlightCounts(text: string): string {
  if (!text) return '';
  return text
    // Highlight "+N" counts with emerald green
    .replace(
      /\+(\d+)/g,
      '<strong class="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 px-1 py-0.5 rounded border border-emerald-500/25">+$1</strong>'
    )
    // Highlight "Всего в ленте: N" with amber gold
    .replace(
      /(Всего в ленте:\s*)(\d+)/gi,
      '$1<strong class="font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-400/15 px-1 py-0.5 rounded border border-amber-400/25">$2</strong>'
    )
    // Highlight "Все N публикаций" with amber gold
    .replace(
      /(Все\s*)(\d+)(\s*публикаций)/gi,
      '$1<strong class="font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-400/15 px-1 py-0.5 rounded border border-amber-400/25">$2</strong>$3'
    )
    // Highlight "Получено N новых"
    .replace(
      /(Получено\s*)(\d+)(\s*новых)/gi,
      '$1<strong class="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 px-1 py-0.5 rounded border border-emerald-500/25">$2</strong>$3'
    );
}

export function getChannelBrandDomain(url?: string, title?: string): string {
  const t = (title || '').toLowerCase();
  const u = (url || '').toLowerCase();

  // Known brand mappings for feeds hosted elsewhere (e.g. GitHub RSS, Feedburner, etc.)
  if (t.includes('anthropic') || u.includes('anthropic')) return 'anthropic.com';
  if (t.includes('deepmind') || u.includes('deepmind')) return 'deepmind.google';
  if (t.includes('openai') || u.includes('openai')) return 'openai.com';
  if (t.includes('hugging face') || t.includes('huggingface') || u.includes('huggingface')) return 'huggingface.co';
  if (t.includes('localllama') || u.includes('reddit.com')) return 'reddit.com';
  if (t.includes('krebs') || u.includes('krebsonsecurity')) return 'krebsonsecurity.com';
  if (t.includes('sophos') || u.includes('sophos')) return 'sophos.com';
  if (t.includes('cisa') || u.includes('cisa.gov')) return 'cisa.gov';
  if (t.includes('threatpost') || u.includes('threatpost')) return 'threatpost.com';
  if (t.includes('securitylab') || u.includes('securitylab')) return 'securitylab.ru';
  if (t.includes('хабр') || t.includes('habr') || u.includes('habr.com')) return 'habr.com';
  if (t.includes('tproger') || u.includes('tproger')) return 'tproger.ru';
  if (t.includes('opennet') || u.includes('opennet')) return 'opennet.ru';
  if (t.includes('selectel') || u.includes('selectel')) return 'selectel.ru';
  if (t.includes('proglib') || u.includes('proglib')) return 'proglib.io';
  if (t.includes('servernews') || u.includes('servernews')) return 'servernews.ru';
  if (t.includes('cnews') || u.includes('cnews')) return 'cnews.ru';
  if (t.includes('компьютерра') || t.includes('computerra') || u.includes('computerra')) return 'computerra.ru';
  if (t.includes('тасс') || t.includes('tass') || u.includes('tass.')) return 'tass.ru';
  if (t.includes('риа') || t.includes('ria') || u.includes('ria.ru')) return 'ria.ru';
  if (t.includes('рбк') || t.includes('rbc') || u.includes('rbc.ru')) return 'rbc.ru';
  if (t.includes('3dnews') || u.includes('3dnews')) return '3dnews.ru';
  if (t.includes('verge') || u.includes('theverge')) return 'theverge.com';
  if (t.includes('arstechnica') || u.includes('arstechnica')) return 'arstechnica.com';

  if (!url) return '';
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

export function getFaviconUrl(url?: string, title?: string): string {
  const domain = getChannelBrandDomain(url, title);
  if (!domain) return '';
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

export function isEmoji(str?: string): boolean {
  if (!str) return false;
  const trimmed = str.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:')
  ) {
    return false;
  }
  return trimmed.length <= 4;
}
