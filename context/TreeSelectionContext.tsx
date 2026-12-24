'use client';

import React, { createContext, useContext } from 'react';
import { ItemRecord } from '@/types/item';
import type { LibraryNode } from '@/lib/libraryTree';
import type { LibraryRevealTarget } from '@/hooks/useLibrary';

export interface TreeSelectionContextValue {
  activeCollectionId: number | null;
  selectedItemId: number | null;
  /** The open groups, by node key. */
  expandedKeys: Set<string>;
  onToggleNode: (key: string, expand?: boolean) => void;
  onSelectNode: (node: LibraryNode) => void;
  onSelectItem: (item: ItemRecord, collectionId: number | null) => void;
  position?: 'left' | 'right';
  /** Each template's icon by template id, so an item row can show its template's icon. */
  templateIcons?: ReadonlyMap<number, string>;
  /** The thing a search result asked the tree to show: a group holding that item draws enough rows to include it. */
  revealRequest?: LibraryRevealTarget | null;
}

const TreeSelectionContext = createContext<TreeSelectionContextValue | null>(null);

export function TreeSelectionProvider({
  value,
  children,
}: {
  value: TreeSelectionContextValue;
  children: React.ReactNode;
}) {
  return (
    <TreeSelectionContext.Provider value={value}>
      {children}
    </TreeSelectionContext.Provider>
  );
}

export function useTreeSelection() {
  const context = useContext(TreeSelectionContext);
  if (!context) {
    throw new Error('useTreeSelection must be used within an TreeSelectionProvider');
  }
  return context;
}
