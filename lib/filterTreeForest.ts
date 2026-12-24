import type { UnifiedCollectionNode } from '@/components/UnifiedTree';
import type { ItemRecord } from '@/types/item';
import type { CollectionRecord } from '@/types/collection';
import { DEFAULT_TEMPLATE_ICON, type ItemTemplate } from '@/types/template';
import {
  detectItemCategory,
  getStandaloneRootItem,
  getItemRootCollectionIds,
  buildItemHierarchy,
  isDescendantOf,
  UNCATEGORIZED_CATEGORY_ID,
} from '@/lib/treeUtils';

export type TreeTab = 'items' | 'collections';

/**
 * The Items tree's groups: one per item template, holding the items that use it (an item's group is its root
 * item's template, so child items stay under their parent), plus Uncategorized Items for those with no template.
 * Groups are in template-name order with Uncategorized last. With `includeEmpty`, a template no item uses gets
 * an empty group too, so it can still be reached (its gear's Template menu: New item, Edit template, ...).
 */
function buildTemplateGroups(
  items: ItemRecord[],
  allItems: ItemRecord[],
  templates: ItemTemplate[],
  includeEmpty: boolean
): UnifiedCollectionNode[] {
  const itemLookup = new Map(allItems.map(item => [item.id, item]));
  const groups = new Map<number, { meta: { id: number; name: string; icon: string }; items: ItemRecord[] }>();

  if (includeEmpty) {
    for (const tmpl of templates) {
      groups.set(-tmpl.id, {
        meta: { id: -tmpl.id, name: tmpl.name, icon: tmpl.icon || DEFAULT_TEMPLATE_ICON },
        items: [],
      });
    }
  }

  for (const item of items) {
    const meta = detectItemCategory(getStandaloneRootItem(item, allItems, itemLookup), templates);
    if (!groups.has(meta.id)) groups.set(meta.id, { meta, items: [] });
    groups.get(meta.id)!.items.push(item);
  }

  const result: UnifiedCollectionNode[] = [];
  groups.forEach(({ meta, items: groupItems }) => {
    const groupTree = buildItemHierarchy(groupItems, null, true);
    if (groupTree.length === 0 && (meta.id === UNCATEGORIZED_CATEGORY_ID || !includeEmpty)) return;
    result.push({
      id: meta.id,
      name: meta.name,
      description: `All ${meta.name}`,
      icon: meta.icon,
      items: groupTree,
      subCollections: [],
    });
  });

  return result.sort((a, b) =>
    a.id === UNCATEGORIZED_CATEGORY_ID ? 1 : b.id === UNCATEGORIZED_CATEGORY_ID ? -1 : a.name.localeCompare(b.name)
  );
}

/**
 * Primary Tree forest filter orchestrator:
 * - Items tab: groups items by template. With collection filters active, only the items in those collections
 *   (and only the templates they use); with none, every template, empty ones included.
 * - Collections tab: returns collection hierarchies, pruning down to selected collections
 *   or showing all collections if no specific filter is checked.
 */
export function filterTreeForest(
  forest: UnifiedCollectionNode[],
  filterCollectionIds: number[],
  activeTab: TreeTab = 'items',
  allItems: ItemRecord[] = [],
  collections: CollectionRecord[] = [],
  templates: ItemTemplate[] = []
): UnifiedCollectionNode[] {
  if (activeTab === 'items') {
    const itemLookup = new Map(allItems.map(item => [item.id, item]));
    const collectionLookup = new Map(collections.map(collection => [collection.id, collection]));
    const isFiltered = filterCollectionIds.length > 0;
    // If specific collection filters are applied, only include items belonging to those collections
    const targetItems = isFiltered
      ? allItems.filter((item) => {
          const colIds = getItemRootCollectionIds(item, allItems, itemLookup);
          if (colIds.length === 0) return false;
          return colIds.some(
            (colId) =>
              filterCollectionIds.includes(colId) ||
              filterCollectionIds.some((fId) => isDescendantOf(collections, colId, fId, collectionLookup))
          );
        })
      : allItems;

    return buildTemplateGroups(targetItems, allItems, templates, !isFiltered);
  }

  // Collections view: if no specific filters are checked, show all collections
  if (filterCollectionIds.length === 0) {
    return forest.filter((node) => node.id > 0);
  }

  const pruneNode = (node: UnifiedCollectionNode): UnifiedCollectionNode | null => {
    const subCollections = (node.subCollections || [])
      .map(pruneNode)
      .filter((child): child is UnifiedCollectionNode => child !== null);
    const isSelected = filterCollectionIds.includes(node.id);

    if (!isSelected && subCollections.length === 0) return null;

    return {
      ...node,
      subCollections,
      items: isSelected ? node.items : [],
    };
  };

  return forest
    .map(pruneNode)
    .filter((node): node is UnifiedCollectionNode => node !== null);
}
