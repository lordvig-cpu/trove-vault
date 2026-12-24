import type { CollectionRecord } from '@/types/collection';
import type { ItemRecord } from '@/types/item';
import { DEFAULT_TEMPLATE_ICON, type ItemTemplate } from '@/types/template';
import {
  STANDALONE_COLLECTION_ID,
  UNCATEGORIZED_CATEGORY_ID,
  buildItemHierarchy,
  detectItemCategory,
  getItemRootCollectionIds,
  getStandaloneRootItem,
  isDescendantOf,
} from '@/lib/treeUtils';

/* ==========================================================================
   The Library tree (pure): collections, templates and items as one tree, grouped one of four ways.
   - 'collection-template': each collection (nested as in the database) holds its sub-collections, then its items
     grouped by template; items in no collection sit in a "Not in a collection" group, also split by template.
   - 'collection': the same without the template level.
   - 'template': every template (empty ones too, while no collection filter is on), Uncategorized last.
   - 'none': no groups, just the items.
   An item's template group is its root item's (a child stays with its parent); an item in several collections
   shows in each. A node's `key` is unique in the tree (a template's group repeats across collections, so ids
   can't be): expansion state, React keys and gear menus use it.
   ========================================================================== */

export type LibraryGroupBy = 'collection-template' | 'collection' | 'template' | 'none';

export const LIBRARY_GROUP_BY_OPTIONS: { value: LibraryGroupBy; label: string }[] = [
  { value: 'collection-template', label: 'Collection, then Template' },
  { value: 'collection', label: 'Collection' },
  { value: 'template', label: 'Template' },
  { value: 'none', label: 'None (all items)' },
];

export const DEFAULT_LIBRARY_GROUP_BY: LibraryGroupBy = 'collection-template';

export function isLibraryGroupBy(value: unknown): value is LibraryGroupBy {
  return LIBRARY_GROUP_BY_OPTIONS.some((option) => option.value === value);
}

/** A collection, a template's group, the Uncategorized group (no template) or "Not in a collection". */
export type LibraryNodeKind = 'collection' | 'template' | 'uncategorized' | 'no-collection';

export interface LibraryNode {
  key: string;
  kind: LibraryNodeKind;
  /** A collection's id; a template group's -templateId; UNCATEGORIZED_CATEGORY_ID; or STANDALONE_COLLECTION_ID. */
  id: number;
  name: string;
  icon: string | null;
  /** The template a template group is made from (else null). */
  templateId: number | null;
  /** The real collection this node is, or is inside (null outside every collection): where its New item goes. */
  collectionId: number | null;
  /** A collection node's record, for its menu. */
  collection?: CollectionRecord;
  /** The node's own root items (each with its children), shown after `children`. */
  items: ItemRecord[];
  /** Sub-collections, then template / Uncategorized groups. */
  children: LibraryNode[];
  /** Every item this node holds itself, nested ones included (not its sub-collections' items). */
  itemCount: number;
}

export interface LibraryForest {
  nodes: LibraryNode[];
  /** Grouping 'none' only: the items themselves, at the root. */
  items: ItemRecord[];
}

/** The "select none" collection filter: an id no collection has (see useTreePanels). */
export const NONE_COLLECTION_FILTER_ID = -1;

interface LibraryInput {
  groupBy: LibraryGroupBy;
  collections: CollectionRecord[];
  items: ItemRecord[];
  templates: ItemTemplate[];
  /** Empty = no filter (everything); otherwise only these collections (see each grouping for what that keeps). */
  filterCollectionIds?: number[];
}

const NO_COLLECTION_NAME = 'Not in a collection';

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

/** Counts items including their nested children. */
function countItems(items: ItemRecord[]): number {
  return items.reduce((sum, item) => sum + 1 + countItems(item.children ?? []), 0);
}

/**
 * Splits items into template groups (by their root item's template) under `keyPrefix`. With `allTemplates`, a
 * template no item uses gets an empty group too. Groups are in name order, Uncategorized last.
 */
function templateGroups(
  items: ItemRecord[],
  allItems: ItemRecord[],
  itemLookup: Map<number, ItemRecord>,
  templates: ItemTemplate[],
  keyPrefix: string,
  collectionId: number | null,
  allTemplates: boolean
): LibraryNode[] {
  const groups = new Map<number, { meta: { id: number; name: string; icon: string }; items: ItemRecord[] }>();
  if (allTemplates) {
    for (const template of templates) {
      groups.set(-template.id, {
        meta: { id: -template.id, name: template.name, icon: template.icon || DEFAULT_TEMPLATE_ICON },
        items: [],
      });
    }
  }
  for (const item of items) {
    const meta = detectItemCategory(getStandaloneRootItem(item, allItems, itemLookup), templates);
    if (!groups.has(meta.id)) groups.set(meta.id, { meta, items: [] });
    groups.get(meta.id)!.items.push(item);
  }

  const nodes: LibraryNode[] = [];
  groups.forEach(({ meta, items: groupItems }) => {
    const isUncategorized = meta.id === UNCATEGORIZED_CATEGORY_ID;
    if (groupItems.length === 0 && (isUncategorized || !allTemplates)) return;
    const roots = buildItemHierarchy(groupItems, null, true);
    nodes.push({
      key: `${keyPrefix}${isUncategorized ? 'u' : `t${-meta.id}`}`,
      kind: isUncategorized ? 'uncategorized' : 'template',
      id: meta.id,
      name: meta.name,
      icon: meta.icon,
      templateId: isUncategorized ? null : -meta.id,
      collectionId,
      items: roots,
      children: [],
      itemCount: countItems(roots),
    });
  });
  return nodes.sort((a, b) => (a.kind === 'uncategorized' ? 1 : b.kind === 'uncategorized' ? -1 : byName(a, b)));
}

export function buildLibraryForest({
  groupBy,
  collections,
  items,
  templates,
  filterCollectionIds = [],
}: LibraryInput): LibraryForest {
  const itemLookup = new Map(items.map((item) => [item.id, item]));
  const collectionLookup = new Map(collections.map((collection) => [collection.id, collection]));
  const isFiltered = filterCollectionIds.length > 0;
  const memberships = new Map(items.map((item) => [item.id, getItemRootCollectionIds(item, items, itemLookup)]));

  // Grouping by template or not at all: a collection filter keeps the items in a chosen collection or below it
  if (groupBy === 'template' || groupBy === 'none') {
    const inFilter = (item: ItemRecord) =>
      (memberships.get(item.id) ?? []).some(
        (id) =>
          filterCollectionIds.includes(id) ||
          filterCollectionIds.some((filterId) => isDescendantOf(collections, id, filterId, collectionLookup))
      );
    const targetItems = isFiltered ? items.filter(inFilter) : items;
    if (groupBy === 'none') {
      return { nodes: [], items: buildItemHierarchy(targetItems, null, true) };
    }
    return { nodes: templateGroups(targetItems, items, itemLookup, templates, '', null, !isFiltered), items: [] };
  }

  // Grouping by collection: each collection's own items (an item is in its root item's collections)
  const itemsByCollection = new Map<number, ItemRecord[]>();
  const standaloneItems: ItemRecord[] = [];
  for (const item of items) {
    const ids = memberships.get(item.id) ?? [];
    if (ids.length === 0) standaloneItems.push(item);
    for (const id of new Set(ids)) {
      const group = itemsByCollection.get(id) ?? [];
      group.push(item);
      itemsByCollection.set(id, group);
    }
  }
  const collectionsByParent = new Map<number | null, CollectionRecord[]>();
  for (const collection of collections) {
    const parent = collection.parent_id || null;
    const group = collectionsByParent.get(parent) ?? [];
    group.push(collection);
    collectionsByParent.set(parent, group);
  }

  const withTemplates = groupBy === 'collection-template';
  const ancestors = new Set<number>();
  const buildCollections = (parent: number | null): LibraryNode[] =>
    (collectionsByParent.get(parent) ?? [])
      .filter((collection) => !ancestors.has(collection.id))
      .map((collection) => {
        ancestors.add(collection.id);
        const subCollections = buildCollections(collection.id);
        ancestors.delete(collection.id);
        const own = itemsByCollection.get(collection.id) ?? [];
        const key = `c${collection.id}/`;
        const groups = withTemplates
          ? templateGroups(own, items, itemLookup, templates, key, collection.id, false)
          : [];
        const roots = withTemplates ? [] : buildItemHierarchy(own, null);
        return {
          key,
          kind: 'collection' as const,
          id: collection.id,
          name: collection.name,
          icon: collection.icon ?? null,
          templateId: null,
          collectionId: collection.id,
          collection,
          items: roots,
          children: [...subCollections, ...groups],
          itemCount: withTemplates ? groups.reduce((sum, group) => sum + group.itemCount, 0) : countItems(roots),
        };
      });

  let nodes = buildCollections(null);

  if (isFiltered) {
    // Keep the chosen collections (with the path down to them); a chosen collection keeps only its chosen
    // sub-collections, and an unchosen one on the path shows none of its own items
    const prune = (node: LibraryNode): LibraryNode | null => {
      if (node.kind !== 'collection') return node;
      const isChosen = filterCollectionIds.includes(node.id);
      const subCollections = node.children
        .filter((child) => child.kind === 'collection')
        .map(prune)
        .filter((child): child is LibraryNode => child !== null);
      if (!isChosen && subCollections.length === 0) return null;
      const ownGroups = isChosen ? node.children.filter((child) => child.kind !== 'collection') : [];
      return {
        ...node,
        children: [...subCollections, ...ownGroups],
        items: isChosen ? node.items : [],
        itemCount: isChosen ? node.itemCount : 0,
      };
    };
    nodes = nodes.map(prune).filter((node): node is LibraryNode => node !== null);
  } else if (standaloneItems.length > 0) {
    // Items in no collection: their own group, last
    const roots = withTemplates ? [] : buildItemHierarchy(standaloneItems, null, true);
    const groups = withTemplates
      ? templateGroups(standaloneItems, items, itemLookup, templates, 'nc/', null, false)
      : [];
    nodes.push({
      key: 'nc/',
      kind: 'no-collection',
      id: STANDALONE_COLLECTION_ID,
      name: NO_COLLECTION_NAME,
      icon: null,
      templateId: null,
      collectionId: null,
      items: roots,
      children: groups,
      itemCount: withTemplates ? groups.reduce((sum, group) => sum + group.itemCount, 0) : countItems(roots),
    });
  }

  return { nodes, items: [] };
}

/** Every node key in the forest (for expand all). */
export function allLibraryKeys(nodes: LibraryNode[]): string[] {
  return nodes.flatMap((node) => [node.key, ...allLibraryKeys(node.children)]);
}

/** Whether an item (or one of its nested children) is the given one. */
function holdsItem(items: ItemRecord[], itemId: number): boolean {
  return items.some((item) => item.id === itemId || holdsItem(item.children ?? [], itemId));
}

/**
 * The keys of the nodes to open to show something: an item (every place it appears), every group of a
 * template, or a collection. Returned in tree order, the node itself last for a collection or template.
 */
export function libraryPathKeys(
  nodes: LibraryNode[],
  target: { itemId: number } | { templateId: number } | { collectionId: number }
): string[] {
  const keys: string[] = [];
  const visit = (node: LibraryNode, path: string[]): boolean => {
    const here = [...path, node.key];
    const isTarget =
      ('itemId' in target && holdsItem(node.items, target.itemId)) ||
      ('templateId' in target && node.kind === 'template' && node.templateId === target.templateId) ||
      ('collectionId' in target && node.kind === 'collection' && node.id === target.collectionId);
    let found = isTarget;
    for (const child of node.children) if (visit(child, here)) found = true;
    if (isTarget) for (const key of here) if (!keys.includes(key)) keys.push(key);
    return found;
  };
  for (const node of nodes) visit(node, []);
  return keys;
}
