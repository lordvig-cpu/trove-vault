'use client';

import React, { useEffect, useRef } from 'react';
import UnifiedTree, { UnifiedTreeItem } from '@/components/UnifiedTree';
import {
  TreeActionsProvider,
  TreeActionsContextValue,
} from '@/context/TreeActionsContext';
import {
  TreeSelectionProvider,
  TreeSelectionContextValue,
} from '@/context/TreeSelectionContext';
import { ItemRecord } from '@/types/item';
import { CollectionRecord } from '@/types/collection';
import type { LibraryForest, LibraryNode } from '@/lib/libraryTree';
import type { LibraryRevealTarget } from '@/hooks/useLibrary';
import { SearchGlassIcon } from '@/components/icons/TreeIcons';

/* ==========================================================================
   The Library tree view (rendered per dock / flyout): its groups (UnifiedTree), or with grouping 'none' its
   items, plus the selection and gear-menu actions every row reads from context. It has no search of its own:
   the header search finds things, and revealing a result (`revealRequest`) scrolls this tree to it.
   ========================================================================== */

export interface TreeContentProps {
  forest: LibraryForest;
  activeCollectionId: number | null;
  selectedItemId: number | null;
  expandedKeys: Set<string>;
  onToggleNode: (key: string, expand?: boolean) => void;
  onSelectNode: (node: LibraryNode) => void;
  onSelectItem: (item: ItemRecord, collectionId: number | null) => void;
  /** Scrolls the tree to this (its groups are opened by useLibrary.reveal). */
  revealRequest?: LibraryRevealTarget | null;
  onAddSubItem: (collectionId: number | null, parentItemId?: number | null, templateId?: number | null) => void;
  onEditTemplate?: (templateId: number) => void;
  onItemSaved?: (collectionId: number | null) => void;
  onDeleteItem: (item: ItemRecord, collectionId: number | null) => void;
  onRenameCollection?: (id: number, nextName: string) => Promise<void> | void;
  onRenameTemplate?: (id: number, nextName: string) => Promise<void> | void;
  onDeleteCollection?: (collection: CollectionRecord) => void;
  onDeleteTemplate?: (id: number) => Promise<void> | void;
  onEditCollection?: (collection: CollectionRecord) => void;
  onAddSubCollection?: (parentCollectionId: number) => void;
  position?: 'left' | 'right';
  templateIcons?: ReadonlyMap<number, string>;
  templateItemCounts?: ReadonlyMap<number, number>;
}

/** The row a reveal scrolls to. */
function revealSelector(target: LibraryRevealTarget): string {
  if ('itemId' in target) return `[data-tree-item-id="${target.itemId}"]`;
  if ('templateId' in target) return `[data-library-template="${target.templateId}"]`;
  return `[data-library-key="c${target.collectionId}/"]`;
}

/** The nearest ancestor that scrolls vertically (the tree's panel body). */
function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

export default function TreeContent({
  forest,
  activeCollectionId,
  selectedItemId,
  expandedKeys,
  onToggleNode,
  onSelectNode,
  onSelectItem,
  revealRequest,
  onAddSubItem,
  onEditTemplate,
  onItemSaved,
  onDeleteItem,
  onDeleteCollection,
  onRenameCollection,
  onRenameTemplate,
  onDeleteTemplate,
  onEditCollection,
  onAddSubCollection,
  position,
  templateIcons,
  templateItemCounts,
}: TreeContentProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  // After the groups holding a revealed thing have opened (the next frames), bring its first row into view by
  // scrolling the tree's own scroll box only: scrollIntoView would also scroll every scrollable ancestor, the
  // main canvas included (it jumped to its bottom when the Library was docked).
  useEffect(() => {
    if (!revealRequest) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const row = rootRef.current?.querySelector<HTMLElement>(revealSelector(revealRequest));
        const scroller = row && scrollParent(row);
        if (!row || !scroller) return;
        const rowBox = row.getBoundingClientRect();
        const boxBox = scroller.getBoundingClientRect();
        scroller.scrollTop += rowBox.top - boxBox.top - (scroller.clientHeight - rowBox.height) / 2;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [revealRequest]);

  const selectionValue: TreeSelectionContextValue = {
    activeCollectionId,
    selectedItemId,
    expandedKeys,
    onToggleNode,
    onSelectNode,
    onSelectItem,
    position: position ?? 'left',
    templateIcons,
    revealRequest,
  };

  const actionsValue: TreeActionsContextValue = {
    onAddSubItem,
    onEditTemplate,
    onItemSaved,
    onDeleteItem,
    onRenameCollection,
    onRenameTemplate,
    onDeleteCollection,
    onDeleteTemplate,
    onEditCollection,
    onAddSubCollection,
    templateItemCounts,
  };

  const isEmpty = forest.nodes.length === 0 && forest.items.length === 0;

  return (
    <div ref={rootRef} className="flex flex-col w-full min-w-0">
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center h-32 text-center px-4 select-none">
          <SearchGlassIcon className="w-5 h-5 mb-1" />
          <p className="text-xs ui-muted">No collections, templates, or items to show</p>
        </div>
      ) : (
        <TreeActionsProvider value={actionsValue}>
          <TreeSelectionProvider value={selectionValue}>
            {forest.nodes.map((node) => (
              <UnifiedTree key={node.key} node={node} />
            ))}
            {forest.items.map((item) => (
              <UnifiedTreeItem key={`item-${item.id}`} item={item} collectionId={item.collection_id ?? null} depth={0} />
            ))}
          </TreeSelectionProvider>
        </TreeActionsProvider>
      )}
    </div>
  );
}
