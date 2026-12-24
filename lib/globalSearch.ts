import type { CollectionRecord } from '@/types/collection';
import type { ItemRecord } from '@/types/item';
import type { ItemTemplate } from '@/types/template';
import { getItemRootCollectionIds } from '@/lib/treeUtils';

/* ==========================================================================
   The header's global search (pure): what a query finds among the items, collections and templates, in
   sections for the results dropdown (components/GlobalSearch.tsx). Names that start with the query come
   first, then names that contain it, then items that match only by one of their values.
   ========================================================================== */

export type GlobalSearchResult =
  | { kind: 'item'; key: string; title: string; detail: string; icon: string | null; item: ItemRecord }
  | { kind: 'collection'; key: string; title: string; detail: string; icon: null; collection: CollectionRecord }
  | { kind: 'template'; key: string; title: string; detail: string; icon: string; template: ItemTemplate };

export interface GlobalSearchSection {
  id: 'items' | 'collections' | 'templates';
  title: string;
  results: GlobalSearchResult[];
  /** How many matched in all (results holds at most the limit). */
  total: number;
}

interface SearchInput {
  query: string;
  items: ItemRecord[];
  collections: CollectionRecord[];
  templates: ItemTemplate[];
  /** The most results a section lists. */
  limit?: number;
}

/** 0: the name starts with the query, 1: the name contains it, 2: only something else matches, null: no match. */
function nameRank(name: string, q: string): 0 | 1 | null {
  const lower = name.toLowerCase();
  if (lower.startsWith(q)) return 0;
  return lower.includes(q) ? 1 : null;
}

/** The first of an item's stored values that matches, as "Key: value". */
function matchingValue(item: ItemRecord, q: string): string | null {
  for (const [key, value] of Object.entries(item.attributes ?? {})) {
    if (value === null || value === undefined || typeof value === 'object') continue;
    const text = String(value);
    if (key.toLowerCase().includes(q) || text.toLowerCase().includes(q)) return `${key}: ${text}`;
  }
  return null;
}

const byRankThenName = <T extends { rank: number; title: string }>(a: T, b: T) =>
  a.rank - b.rank || a.title.localeCompare(b.title);

export function searchLibrary({ query, items, collections, templates, limit = 6 }: SearchInput): GlobalSearchSection[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const templateById = new Map(templates.map((template) => [template.id, template]));
  const collectionById = new Map(collections.map((collection) => [collection.id, collection]));
  const collectionPath = (collection: CollectionRecord): string => {
    const names: string[] = [];
    const seen = new Set<number>();
    let parentId = collection.parent_id ?? null;
    while (parentId !== null && !seen.has(parentId)) {
      seen.add(parentId);
      const parent = collectionById.get(parentId);
      if (!parent) break;
      names.unshift(parent.name);
      parentId = parent.parent_id ?? null;
    }
    return names.join(' › ');
  };

  const itemMatches = items.flatMap((item) => {
    const rank = nameRank(item.name, q);
    const value = rank === null ? matchingValue(item, q) : null;
    if (rank === null && value === null) return [];
    const template = item.template_id ? templateById.get(item.template_id) : undefined;
    const where = getItemRootCollectionIds(item, items)
      .map((id) => collectionById.get(id)?.name)
      .filter((name): name is string => !!name);
    const detail = value ?? [template?.name ?? 'No template', where.length ? where.join(', ') : 'Not in a collection'].join(' · ');
    const result: GlobalSearchResult = {
      kind: 'item',
      key: `i${item.id}`,
      title: item.name,
      detail,
      icon: template?.icon ?? null,
      item,
    };
    return [{ rank: rank ?? 2, title: item.name, result }];
  });

  const collectionMatches = collections.flatMap((collection) => {
    const rank = nameRank(collection.name, q);
    if (rank === null) return [];
    const result: GlobalSearchResult = {
      kind: 'collection',
      key: `c${collection.id}`,
      title: collection.name,
      detail: collectionPath(collection) || 'Collection',
      icon: null,
      collection,
    };
    return [{ rank, title: collection.name, result }];
  });

  const itemCounts = new Map<number, number>();
  for (const item of items) {
    if (item.template_id) itemCounts.set(item.template_id, (itemCounts.get(item.template_id) ?? 0) + 1);
  }
  const templateMatches = templates.flatMap((template) => {
    const rank = nameRank(template.name, q);
    if (rank === null) return [];
    const count = itemCounts.get(template.id) ?? 0;
    const result: GlobalSearchResult = {
      kind: 'template',
      key: `t${template.id}`,
      title: template.name,
      detail: `Template · ${count} ${count === 1 ? 'item' : 'items'}`,
      icon: template.icon,
      template,
    };
    return [{ rank, title: template.name, result }];
  });

  const sections: GlobalSearchSection[] = [
    { id: 'items', title: 'Items', matches: itemMatches },
    { id: 'collections', title: 'Collections', matches: collectionMatches },
    { id: 'templates', title: 'Templates', matches: templateMatches },
  ].map(({ id, title, matches }) => ({
    id: id as GlobalSearchSection['id'],
    title,
    results: matches.sort(byRankThenName).slice(0, limit).map((match) => match.result),
    total: matches.length,
  }));
  return sections.filter((section) => section.total > 0);
}
