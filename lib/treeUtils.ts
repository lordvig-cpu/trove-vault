import { CollectionRecord } from '@/types/collection';
import { ItemRecord } from '@/types/item';
import { DEFAULT_TEMPLATE_ICON, ItemTemplate } from '@/types/template';

/** The Library's "Not in a collection" group's id. */
export const STANDALONE_COLLECTION_ID = 0;
/** The Library's Uncategorized group's id: items with no template (a template's group's id is -templateId). */
// Far below any -templateId, so no real template's group can share it (it was -999: template 999 collided)
export const UNCATEGORIZED_CATEGORY_ID = Number.MIN_SAFE_INTEGER;

/**
 * Traverses parent item relationships upwards to determine all collections
 * an item belongs to (or inherits from parent ancestors).
 */
export function getItemRootCollectionIds(item: ItemRecord, allItems: ItemRecord[], lookup = new Map(allItems.map(item => [item.id, item]))): number[] {
  const visited = new Set<number>();
  let current: ItemRecord | undefined = item;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.collection_ids?.length) return current.collection_ids;
    if (current.collection_id != null) return [current.collection_id];
    current = current.parent_id ? lookup.get(current.parent_id) : undefined;
  }
  return [];
}

/**
 * Traverses upwards to find the top-level root ancestor item of a standalone item.
 */
export function getStandaloneRootItem(item: ItemRecord, allItems: ItemRecord[], lookup = new Map(allItems.map(item => [item.id, item]))): ItemRecord {
  const visited = new Set<number>();
  let current = item;
  while (current.parent_id && !visited.has(current.id)) {
    visited.add(current.id);
    const parent = lookup.get(current.parent_id);
    if (!parent || visited.has(parent.id)) break;
    current = parent;
  }
  return current;
}

/**
 * Resolves the dynamic category definition for an item based strictly
 * on its assigned template_id from the database.
 */
export function detectItemCategory(
  item: ItemRecord,
  templates: ItemTemplate[] = []
): { id: number; name: string; icon: string } {
  // 1. Dynamic Database-Driven Grouping
  if (item.template_id) {
    const matchedTemplate = templates.find((t) => t.id === item.template_id);
    if (matchedTemplate) {
      return {
        id: -matchedTemplate.id, // Negative ID marks virtual category nodes
        name: matchedTemplate.name,
        icon: matchedTemplate.icon || DEFAULT_TEMPLATE_ICON,
      };
    }

    // Fallback if templates array is empty or still fetching
    return { id: -item.template_id, name: `Template #${item.template_id}`, icon: DEFAULT_TEMPLATE_ICON };
  }

  // 2. Generic Fallback for unassigned items
  return { id: UNCATEGORIZED_CATEGORY_ID, name: 'Uncategorized Items', icon: DEFAULT_TEMPLATE_ICON };
}

/**
 * Checks whether an item matches a search string across its name and attributes.
 */
export function itemMatchesQuery(item: ItemRecord, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();

  if (item.name.toLowerCase().includes(q)) return true;

  if (item.attributes) {
    for (const [key, value] of Object.entries(item.attributes)) {
      if (key.toLowerCase().includes(q)) return true;
      if (String(value).toLowerCase().includes(q)) return true;
    }
  }

  return false;
}

/**
 * Builds nested parent-child hierarchies of items based on parent_id.
 */
export function buildItemHierarchy(items: ItemRecord[], parentId: number | null = null, includeOrphans = false): ItemRecord[] {
  const ids = new Set(items.map(item => item.id));
  const children = new Map<number | null, ItemRecord[]>();
  for (const item of items) {
    const parent = includeOrphans && !ids.has(item.parent_id ?? 0) ? null : item.parent_id || null;
    const group = children.get(parent) ?? [];
    group.push(item);
    children.set(parent, group);
  }
  const ancestors = new Set<number>();
  if (parentId !== null) ancestors.add(parentId);
  const build = (parent: number | null): ItemRecord[] => (children.get(parent) ?? []).flatMap(item => {
    if (ancestors.has(item.id)) return [];
    ancestors.add(item.id);
    const nested = build(item.id);
    ancestors.delete(item.id);
    return [{ ...item, children: nested }];
  });
  return build(parentId);
}

/**
 * Checks if collection A is a descendant of collection B.
 */
export function isDescendantOf(collections: CollectionRecord[], candidateId: number, ancestorId: number | null, lookup = new Map(collections.map(collection => [collection.id, collection]))): boolean {
  if (!ancestorId || candidateId <= 0) return false;
  const visited = new Set<number>();
  let current = lookup.get(candidateId);
  while (current?.parent_id && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.parent_id === ancestorId) return true;
    current = lookup.get(current.parent_id);
  }
  return false;
}
