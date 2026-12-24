import { test, expect } from '@playwright/test';
import { buildLibraryForest, libraryPathKeys, type LibraryNode } from '../lib/libraryTree';
import type { ItemRecord } from '../types/item';
import type { ItemTemplate } from '../types/template';
import type { CollectionRecord } from '../types/collection';

// The Library tree's groupings (lib/libraryTree.ts), pure.

const tmpl = (id: number, name: string): ItemTemplate => ({ id, name, icon: '📦', description: null, is_system_preset: false });
const item = (id: number, over: Partial<ItemRecord> = {}): ItemRecord => ({ id, name: `Item ${id}`, parent_id: null, attributes: {}, ...over });

const templates = [tmpl(1, 'Zines'), tmpl(2, 'Board games'), tmpl(3, 'Comics')];
const collections: CollectionRecord[] = [
  { id: 10, name: 'Shelf', parent_id: null },
  { id: 11, name: 'Top shelf', parent_id: 10 },
  { id: 20, name: 'Attic', parent_id: null },
];
const items = [
  item(1, { template_id: 2, collection_ids: [10] }),
  item(2, { template_id: 3, parent_id: 1 }), // child of 1: stays in 1's collection and template group
  item(3, { template_id: 1, collection_ids: [10, 20] }), // in two collections: shows in both
  item(4, { template_id: 3, collection_ids: [11] }),
  item(5), // no collection, no template
  item(6, { template_id: 1 }), // no collection
];

const names = (nodes: LibraryNode[]) => nodes.map((node) => node.name);
const find = (nodes: LibraryNode[], name: string) => nodes.find((node) => node.name === name)!;

test('Collection, then Template: collections hold sub-collections, then their items by template', () => {
  const { nodes, items: rootItems } = buildLibraryForest({ groupBy: 'collection-template', collections, items, templates });
  expect(rootItems).toEqual([]);
  expect(names(nodes)).toEqual(['Shelf', 'Attic', 'Not in a collection']);

  const shelf = find(nodes, 'Shelf');
  expect(names(shelf.children)).toEqual(['Top shelf', 'Board games', 'Zines']);
  expect(shelf.items).toEqual([]);
  const boardGames = find(shelf.children, 'Board games');
  expect(boardGames.kind).toBe('template');
  expect(boardGames.templateId).toBe(2);
  expect(boardGames.collectionId).toBe(10);
  expect(boardGames.items[0].children?.[0].id).toBe(2);
  expect(boardGames.itemCount).toBe(2); // the child counts too
  expect(shelf.itemCount).toBe(3);

  // the same template's group in two collections: same id, different keys
  const zinesInAttic = find(find(nodes, 'Attic').children, 'Zines');
  expect(zinesInAttic.id).toBe(find(shelf.children, 'Zines').id);
  expect(zinesInAttic.key).not.toBe(find(shelf.children, 'Zines').key);

  const none = find(nodes, 'Not in a collection');
  expect(none.kind).toBe('no-collection');
  expect(names(none.children)).toEqual(['Zines', 'Uncategorized Items']);
  expect(find(none.children, 'Uncategorized Items').kind).toBe('uncategorized');
});

test('Collection: no template level', () => {
  const { nodes } = buildLibraryForest({ groupBy: 'collection', collections, items, templates });
  const shelf = find(nodes, 'Shelf');
  expect(names(shelf.children)).toEqual(['Top shelf']);
  expect(shelf.items.map((it) => it.id)).toEqual([1, 3]);
  expect(find(nodes, 'Not in a collection').items.map((it) => it.id)).toEqual([5, 6]);
});

test('Template: every template, empty ones too, in name order with Uncategorized last', () => {
  const { nodes } = buildLibraryForest({ groupBy: 'template', collections, items, templates });
  expect(names(nodes)).toEqual(['Board games', 'Comics', 'Zines', 'Uncategorized Items']);
  expect(find(nodes, 'Board games').items[0].children?.[0].id).toBe(2);
  expect(find(nodes, 'Comics').items.map((it) => it.id)).toEqual([4]);
  expect(nodes.every((node) => node.collectionId === null)).toBe(true);

  const empty = buildLibraryForest({ groupBy: 'template', collections, items: [], templates }).nodes;
  expect(names(empty)).toEqual(['Board games', 'Comics', 'Zines']);
});

test('None: just the items', () => {
  const forest = buildLibraryForest({ groupBy: 'none', collections, items, templates });
  expect(forest.nodes).toEqual([]);
  expect(forest.items.map((it) => it.id)).toEqual([1, 3, 4, 5, 6]);
});

test('a collection filter narrows every grouping', () => {
  const byCollection = buildLibraryForest({ groupBy: 'collection-template', collections, items, templates, filterCollectionIds: [11] }).nodes;
  // the path down to the chosen collection shows, without the parent's own items; no "Not in a collection"
  expect(names(byCollection)).toEqual(['Shelf']);
  expect(names(byCollection[0].children)).toEqual(['Top shelf']);
  expect(names(byCollection[0].children[0].children)).toEqual(['Comics']);

  // by template: only the templates the chosen collection's items use (no empty groups); a parent covers its children
  const byTemplate = buildLibraryForest({ groupBy: 'template', collections, items, templates, filterCollectionIds: [10] }).nodes;
  expect(names(byTemplate)).toEqual(['Board games', 'Comics', 'Zines']);

  const flat = buildLibraryForest({ groupBy: 'none', collections, items, templates, filterCollectionIds: [20] }).items;
  expect(flat.map((it) => it.id)).toEqual([3]);
});

test('path keys open every place an item, a template or a collection shows', () => {
  const { nodes } = buildLibraryForest({ groupBy: 'collection-template', collections, items, templates });
  // item 3 is in Shelf and Attic
  expect(libraryPathKeys(nodes, { itemId: 3 })).toEqual(['c10/', 'c10/t1', 'c20/', 'c20/t1']);
  // a nested child item opens its parent's groups
  expect(libraryPathKeys(nodes, { itemId: 2 })).toEqual(['c10/', 'c10/t2']);
  expect(libraryPathKeys(nodes, { templateId: 3 })).toEqual(['c10/', 'c11/', 'c11/t3']);
  expect(libraryPathKeys(nodes, { collectionId: 11 })).toEqual(['c10/', 'c11/']);
});
