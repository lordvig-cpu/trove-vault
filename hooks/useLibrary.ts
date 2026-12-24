'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTreeExpansion } from '@/hooks/useTreeExpansion';
import {
  DEFAULT_LIBRARY_GROUP_BY,
  NONE_COLLECTION_FILTER_ID,
  allLibraryKeys,
  buildLibraryForest,
  isLibraryGroupBy,
  libraryPathKeys,
  type LibraryGroupBy,
} from '@/lib/libraryTree';
import type { CollectionRecord } from '@/types/collection';
import type { ItemRecord } from '@/types/item';
import type { ItemTemplate } from '@/types/template';

/* ==========================================================================
   The Library tree's state: how it is grouped (remembered across visits), its collection filter, the
   tree it builds (lib/libraryTree.ts), which groups are open, and revealing something in it (a search
   result). One state for the Library wherever it shows (its header pulldown or a side panel).
   ========================================================================== */

const GROUP_BY_STORAGE_KEY = 'uc_library_group_by';

export type LibraryRevealTarget = { itemId: number } | { templateId: number } | { collectionId: number };

interface LibraryData {
  allItems: ItemRecord[];
  allCollections: CollectionRecord[];
  templates: ItemTemplate[];
}

export function useLibrary({ allItems, allCollections, templates }: LibraryData) {
  const [groupBy, setGroupByState] = useState<LibraryGroupBy>(DEFAULT_LIBRARY_GROUP_BY);
  const [filterCollectionIds, setFilterCollectionIds] = useState<number[]>([]);
  /** The last thing revealed (a new object each time, so the tree scrolls to it again). */
  const [revealRequest, setRevealRequest] = useState<LibraryRevealTarget | null>(null);

  // Read after mounting, so the server render and the first client render agree
  useEffect(() => {
    const saved = window.localStorage.getItem(GROUP_BY_STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a one-time read of a saved preference
    if (isLibraryGroupBy(saved)) setGroupByState(saved);
  }, []);

  const setGroupBy = useCallback((next: LibraryGroupBy) => {
    setGroupByState(next);
    window.localStorage.setItem(GROUP_BY_STORAGE_KEY, next);
  }, []);

  const forest = useMemo(
    () => buildLibraryForest({ groupBy, collections: allCollections, items: allItems, templates, filterCollectionIds }),
    [groupBy, allCollections, allItems, templates, filterCollectionIds]
  );
  const allKeys = useMemo(() => allLibraryKeys(forest.nodes), [forest]);
  const { expandedKeys, isAnyExpanded, toggleKey, toggleAll, expandKeys } = useTreeExpansion(allKeys);

  // An empty filter means "nothing excluded" -- shown as every box checked, since that's what it matches.
  // Toggling treats empty as "all selected" and unchecks one; getting back to all collapses to empty again.
  const toggleFilterCollection = useCallback(
    (id: number) => {
      setFilterCollectionIds((prev) => {
        const allIds = allCollections.map((collection) => collection.id);
        const effective = prev.length === 0 ? allIds : prev;
        const next = effective.includes(id) ? effective.filter((value) => value !== id) : [...effective, id];
        return next.length === allIds.length ? [] : next;
      });
    },
    [allCollections]
  );
  const clearCollectionFilters = useCallback(() => setFilterCollectionIds([]), []);
  // "Select none": an id no collection has keeps the array non-empty (distinct from "show all") yet matches nothing
  const selectNoneCollectionFilter = useCallback(() => setFilterCollectionIds([NONE_COLLECTION_FILTER_ID]), []);

  /** Opens the groups holding an item, a template's groups or a collection, and asks the tree to scroll to it.
   *  When the collection filter hides it, the filter is cleared so it can show. */
  const reveal = useCallback(
    (target: LibraryRevealTarget) => {
      let nodes = forest.nodes;
      if (filterCollectionIds.length > 0 && groupBy !== 'none' && libraryPathKeys(nodes, target).length === 0) {
        setFilterCollectionIds([]);
        nodes = buildLibraryForest({ groupBy, collections: allCollections, items: allItems, templates, filterCollectionIds: [] }).nodes;
      }
      expandKeys(libraryPathKeys(nodes, target));
      setRevealRequest({ ...target });
    },
    [forest, filterCollectionIds, groupBy, allCollections, allItems, templates, expandKeys]
  );

  return {
    groupBy,
    setGroupBy,
    filterCollectionIds,
    toggleFilterCollection,
    clearCollectionFilters,
    selectNoneCollectionFilter,
    forest,
    expandedKeys,
    isAnyExpanded,
    toggleKey,
    toggleAll,
    reveal,
    revealRequest,
  };
}
