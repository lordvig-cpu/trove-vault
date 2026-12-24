'use client';

import { useState, useMemo, useCallback } from 'react';

/* ==========================================================================
   A tree's open/closed groups, by node key (the Library tree's: lib/libraryTree.ts). Every group starts open,
   and so does every group of a new set of keys (another grouping); a group added to the same set (a new
   collection, say) opens too. Expand all / Collapse all, and `expandKeys` to open some (revealing a search result).
   ========================================================================== */
export function useTreeExpansion(allKeys: string[]) {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [knownKeys, setKnownKeys] = useState<string[]>([]);

  // Adjusted during render rather than in an effect, per
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  if (allKeys !== knownKeys) {
    const known = new Set(knownKeys);
    const added = allKeys.filter((key) => !known.has(key));
    const isNewSet = knownKeys.length === 0 || added.length === allKeys.length;
    if (isNewSet) setExpandedKeys(new Set(allKeys));
    else if (added.length > 0) setExpandedKeys((prev) => new Set([...prev, ...added]));
    setKnownKeys(allKeys);
  }

  const isAnyExpanded = useMemo(() => expandedKeys.size > 0, [expandedKeys]);

  const toggleKey = useCallback((key: string, expand?: boolean) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (expand ?? !next.has(key)) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setExpandedKeys((prev) => (prev.size > 0 ? new Set() : new Set(allKeys)));
  }, [allKeys]);

  const expandKeys = useCallback((keys: string[]) => {
    if (keys.length) setExpandedKeys((prev) => new Set([...prev, ...keys]));
  }, []);

  return { expandedKeys, isAnyExpanded, toggleKey, toggleAll, expandKeys };
}
