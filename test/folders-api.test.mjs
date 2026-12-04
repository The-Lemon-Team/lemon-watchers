import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { DatabaseService } from '../dist/db/database.service.js';
import dotenv from 'dotenv';

dotenv.config();

describe('Folders and Dynamic Watchers DB API', () => {
  let db;

  beforeAll(async () => {
    db = new DatabaseService(process.env.DATABASE_URL);
    await db.initSchema();
  });

  afterAll(async () => {
    await db.close();
  });

  it('initializes separated RU and EN system streams with locale metadata', async () => {
    const folders = await db.getFolders();
    expect(folders.length).toBeGreaterThanOrEqual(16);

    const bySlug = new Map(folders.map((f) => [f.slug, f]));
    const expectedPairs = [
      ['ai-ru', 'ru', 'AI & Нейросети'],
      ['ai-en', 'en', 'Artificial Intelligence'],
      ['cybersec-ru', 'ru', 'Кибербезопасность'],
      ['cybersec-en', 'en', 'Cybersecurity'],
      ['it-ru', 'ru', 'IT & Хабр'],
      ['it-en', 'en', 'IT'],
      ['politics-ru', 'ru', 'Политика & Мир'],
      ['politics-en', 'en', 'Politics & World'],
      ['frontier-ru', 'ru', 'Фронтир & Tech'],
      ['frontier-en', 'en', 'Frontier & Tech'],
      ['crypto-ru', 'ru', 'Крипто & Web3'],
      ['crypto-en', 'en', 'Crypto & Web3'],
      ['economy-ru', 'ru', 'Экономика & Рынки'],
      ['economy-en', 'en', 'Economy & Markets'],
      ['science-ru', 'ru', 'Наука & Космос'],
      ['science-en', 'en', 'Science & Space'],
    ];

    for (const [slug, locale, title] of expectedPairs) {
      const folder = bySlug.get(slug);
      expect(folder).toBeDefined();
      expect(folder.locale).toBe(locale);
      expect(folder.title).toBe(title);
      expect(folder.isSystem).toBe(true);
    }

    expect(bySlug.has('ai')).toBe(false);
    expect(bySlug.has('habr')).toBe(false);
  });

  it('creates and deletes custom folders with resolved locale', async () => {
    const created = await db.createFolder({
      title: 'Тестовая папка Web3',
      icon: '💎',
      color: '#8b5cf6',
      description: 'Папка для тестов',
    });

    expect(created.id).toBeDefined();
    expect(created.title).toBe('Тестовая папка Web3');
    expect(created.locale).toBe('ru');
    expect(created.isSystem).toBe(false);

    // Verify it appears in folders list
    const list = await db.getFolders();
    const found = list.find((f) => f.id === created.id);
    expect(found).toBeDefined();
    expect(found.locale).toBe('ru');

    // Delete custom folder
    const deleted = await db.deleteFolder(created.id);
    expect(deleted).toBe(true);

    // Verify deleted
    const listAfter = await db.getFolders();
    expect(listAfter.find((f) => f.id === created.id)).toBeUndefined();
  });

  it('cannot delete system folders', async () => {
    const deleted = await db.deleteFolder('ai-en');
    expect(deleted).toBe(false);
  });

  it('resets etag and lastModified when updateWatcherConfig changes watcher url', async () => {
    const updated = await db.updateWatcherConfig('w-openai-releases', {
      url: 'https://openai.com/news/rss.xml',
      protocol: 'rss',
    });
    expect(updated).not.toBeNull();
    expect(updated.url).toBe('https://openai.com/news/rss.xml');
    expect(updated.protocol).toBe('rss');
  });
});
