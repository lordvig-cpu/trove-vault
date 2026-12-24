import { test, expect } from '@playwright/test';
import { searchLibrary } from '../lib/globalSearch';
import type { ItemRecord } from '../types/item';
import type { ItemTemplate } from '../types/template';

const tmpl = (id: number, name: string): ItemTemplate => ({ id, name, icon: '📦', description: null, is_system_preset: false });
const item = (id: number, name: string, extra: Partial<ItemRecord> = {}): ItemRecord => ({ id, name, parent_id: null, attributes: {}, ...extra });

const templates = [tmpl(1, 'Board games'), tmpl(2, 'Comics')];
const collections = [{ id: 10, name: 'Shelf', parent_id: null }, { id: 11, name: 'Top shelf', parent_id: 10 }];
const items = [
  item(1, 'Catan', { template_id: 1, collection_ids: [11], attributes: { Publisher: 'Kosmos' } }),
  item(2, 'Catan: Seafarers', { template_id: 1, parent_id: 1 }),
  item(3, 'Ascension', { attributes: { Notes: 'like Catan' } }),
  item(4, 'Scattered cards'),
];

const search = (query: string, limit?: number) => searchLibrary({ query, items, collections, templates, limit });

test('an empty query finds nothing', () => {
  expect(search('  ')).toEqual([]);
});

test('names that start with the query come first, then names containing it, then value matches', () => {
  const [section] = search('cat');
  expect(section.id).toBe('items');
  expect(section.results.map((result) => result.title)).toEqual(['Catan', 'Catan: Seafarers', 'Scattered cards', 'Ascension']);
  expect(section.results[3].detail).toBe('Notes: like Catan');
});

test('an item says its template and where it is; a child item is where its root item is', () => {
  const [section] = search('catan');
  expect(section.results[0].detail).toBe('Board games · Top shelf');
  expect(section.results[1].detail).toBe('Board games · Top shelf');
  expect(search('scattered')[0].results[0].detail).toBe('No template · Not in a collection');
});

test('collections show their parents, templates their item counts; empty sections are left out', () => {
  const sections = search('s');
  expect(sections.map((section) => section.id)).toEqual(['items', 'collections', 'templates']);
  const shelves = sections[1].results;
  expect(shelves.map((result) => [result.title, result.detail])).toEqual([['Shelf', 'Collection'], ['Top shelf', 'Shelf']]);
  expect(sections[2].results.map((result) => result.detail)).toEqual(['Template · 2 items', 'Template · 0 items']);
  expect(search('comic').map((section) => section.id)).toEqual(['templates']);
});

test('a section lists at most the limit and still counts every match', () => {
  const [section] = search('a', 2);
  expect(section.results).toHaveLength(2);
  expect(section.total).toBe(4);
});
