import { describe, it, expect } from 'vitest';
import { ALL_VERIFIED_SOURCES } from '../dist/sources/sources-catalog.js';

const EXPECTED_CATEGORIES = [
  'ai-ru',
  'ai-en',
  'cybersec-ru',
  'cybersec-en',
  'it-ru',
  'it-en',
  'politics-ru',
  'politics-en',
  'frontier-ru',
  'frontier-en',
  'crypto-ru',
  'crypto-en',
  'economy-ru',
  'economy-en',
  'science-ru',
  'science-en',
];

describe('Sources Catalog Invariants', () => {
  it('has unique ids, slugs, and urls without GitHub release/report feeds', () => {
    const ids = new Set();
    const slugs = new Set();
    const urls = new Set();

    for (const src of ALL_VERIFIED_SOURCES) {
      expect(ids.has(src.id), `Duplicate id: ${src.id}`).toBe(false);
      expect(slugs.has(src.slug), `Duplicate slug: ${src.slug}`).toBe(false);
      expect(urls.has(src.url), `Duplicate url: ${src.url}`).toBe(false);
      ids.add(src.id);
      slugs.add(src.slug);
      urls.add(src.url);

      // No GitHub release/commit/report feeds
      expect(src.url).not.toMatch(/github\.com\/.*\/(?:releases|commits|issues|pull)/i);
      expect(EXPECTED_CATEGORIES).toContain(src.category);
    }
  });

  it('populates every RU and EN stream category with news feeds', () => {
    for (const cat of EXPECTED_CATEGORIES) {
      const items = ALL_VERIFIED_SOURCES.filter((s) => s.category === cat && s.enabled);
      expect(items.length, `Expected enabled sources in ${cat}`).toBeGreaterThanOrEqual(3);
    }
  });
});
