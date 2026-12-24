'use client';

import React, { createContext, useContext } from 'react';
import { CollectionRecord } from '@/types/collection';
import { ItemRecord } from '@/types/item';

/** The Item / Collection / Template mutations the tree rows' gear menus can trigger. Provided once
    above the trees so the menus read what they need instead of receiving it prop by prop. Handlers
    marked optional are only supplied where that action applies (callers use `?.`). */
export interface TreeActionsContextValue {
  /** New item: in a collection (or none), under a parent item, and with a template (a number), none (null) or
      the usual one (undefined: the parent's, else the first). */
  onAddSubItem: (collectionId: number | null, parentItemId?: number | null, templateId?: number | null) => void;
  onEditTemplate?: (templateId: number) => void;
  onDeleteItem: (item: ItemRecord, collectionId: number | null) => void;
  /** After an item flyout's Properties saved the item: refresh the workspace data. */
  onItemSaved?: (collectionId: number | null) => void;
  onRenameCollection?: (id: number, nextName: string) => Promise<void> | void;
  onRenameTemplate?: (id: number, nextName: string) => Promise<void> | void;
  onDeleteCollection?: (collection: CollectionRecord) => void;
  onDeleteTemplate?: (id: number) => Promise<void> | void;
  onEditCollection?: (collection: CollectionRecord) => void;
  onAddSubCollection?: (parentCollectionId: number) => void;
  /** How many items use each template (by template id), counting every item, not only a tree's roots. */
  templateItemCounts?: ReadonlyMap<number, number>;
}

const TreeActionsContext = createContext<TreeActionsContextValue | null>(null);

export function TreeActionsProvider({
  value,
  children,
}: {
  value: TreeActionsContextValue;
  children: React.ReactNode;
}) {
  return (
    <TreeActionsContext.Provider value={value}>
      {children}
    </TreeActionsContext.Provider>
  );
}

export function useTreeActions() {
  const context = useContext(TreeActionsContext);
  if (!context) {
    throw new Error('useTreeActions must be used within an TreeActionsProvider');
  }
  return context;
}
