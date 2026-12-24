import { test, expect } from '@playwright/test';
import { fetchAllPages } from '../lib/fetchAllPages';
import { buildItemHierarchy, getItemRootCollectionIds, getStandaloneRootItem } from '../lib/treeUtils';
import type { ItemRecord } from '../types/item';

const item = (id: number, parent_id: number | null = null, collection_ids: number[] = []): ItemRecord => ({ id, parent_id, collection_ids, name: `Item ${id}`, attributes: {} });

test('pagination reads beyond both the usual cap and a smaller server cap', async () => {
  const source = Array.from({ length: 2505 }, (_, id) => ({ id }));
  for (const cap of [1000, 317]) {
    const result = await fetchAllPages((from, to) => Promise.resolve({ data: source.slice(from, Math.min(to + 1, from + cap)), error: null }));
    expect(result).toEqual(source);
  }
});

test('pagination rejects partial results on error or cancellation', async () => {
  let page = 0;
  await expect(fetchAllPages(() => Promise.resolve(++page === 1 ? { data: [1], error: null } : { data: null, error: { message: 'offline' } }))).rejects.toThrow('offline');
  const controller = new AbortController();
  controller.abort();
  await expect(fetchAllPages(() => Promise.resolve({ data: [], error: null }), controller.signal)).rejects.toThrow();
});

test('indexed hierarchy preserves ordering and optionally promotes missing parents', () => {
  const items = [item(3, 1), item(1), item(2, 1), item(4, 99)];
  expect(buildItemHierarchy(items).map(node => node.id)).toEqual([1]);
  expect(buildItemHierarchy(items)[0].children?.map(node => node.id)).toEqual([3, 2]);
  expect(buildItemHierarchy(items, null, true).map(node => node.id)).toEqual([1, 4]);
  expect(buildItemHierarchy(items, 1).map(node => node.id)).toEqual([3, 2]);
});

// The Library's groupings (multi-collection items, children with their root item) are in library-tree.spec.ts
test('membership inheritance: a child item is in its root item\'s collections', () => {
  const items = [item(1, null, [10, 20]), item(2, 1), item(3)];
  expect(getItemRootCollectionIds(items[1], items)).toEqual([10, 20]);
  expect(getItemRootCollectionIds(items[2], items)).toEqual([]);
});

test('malformed parent cycles terminate', () => {
  const items = [item(1, 2), item(2, 1)];
  expect(getItemRootCollectionIds(items[0], items)).toEqual([]);
  expect(getStandaloneRootItem(items[0], items).id).toBe(2);
  expect(buildItemHierarchy(items, 1)).toHaveLength(1);
});
