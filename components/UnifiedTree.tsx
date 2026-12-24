'use client';

import React, { useState } from 'react';
import { ItemRecord } from '@/types/item';
import { MENU_WIDTH_PX, useTreeActionMenu } from '@/hooks/useTreeActionMenu';
import { useTreeSelection } from '@/context/TreeSelectionContext';
import TreeCollectionActionMenu from '@/components/TreeCollectionActionMenu';
import TreeTemplateActionMenu from '@/components/TreeTemplateActionMenu';
import TreeItemActionMenu from '@/components/TreeItemActionMenu';
import type { LibraryNode } from '@/lib/libraryTree';
import type { LibraryRevealTarget } from '@/hooks/useLibrary';
import { ChevronDownIcon, ChevronRightIcon } from '@/components/icons/PanelIcons';
import { FileIcon, FolderIcon } from '@/components/icons/ContentIcons';
import TreeGearButton from '@/components/TreeGearButton';

/* ==========================================================================
   1. TYPE DEFINITIONS & INTERFACES
   ========================================================================== */

export interface UnifiedTreeProps {
  node: LibraryNode;
  depth?: number;
}

/** What a group row is called in its tooltip. */
const NODE_KIND_LABEL: Record<LibraryNode['kind'], string> = {
  collection: 'Collection',
  template: 'Template',
  uncategorized: 'Group',
  'no-collection': 'Group',
};

/* ==========================================================================
   2. ITEM ROW
   ========================================================================== */

const CHUNK_SIZE = 50;

/** Whether this item is the one with this id, or holds it among its sub-items. */
function holdsItem(item: ItemRecord, itemId: number): boolean {
  return item.id === itemId || (item.children ?? []).some((child) => holdsItem(child, itemId));
}

/** The rows to draw so a revealed item (or the row holding it) is included, rounded up to a chunk; 0 if none. */
function revealLimit(items: ItemRecord[], revealRequest: LibraryRevealTarget | null | undefined): number {
  if (!revealRequest || !('itemId' in revealRequest)) return 0;
  const index = items.findIndex((item) => holdsItem(item, revealRequest.itemId));
  return index < 0 ? 0 : Math.ceil((index + 1) / CHUNK_SIZE) * CHUNK_SIZE;
}

/**
 * How many of a list's rows to draw: CHUNK_SIZE at first, plus a chunk per "Load more". When a search result
 * asks to reveal an item further down the list (or one of its sub-items), the limit grows to the chunk that
 * includes it, during render, so the row is there when the tree scrolls to it.
 */
function useDisplayLimit(items: ItemRecord[], revealRequest: LibraryRevealTarget | null | undefined) {
  // A group the reveal itself opens mounts with the request already set, so the first limit allows for it too
  const [displayLimit, setDisplayLimit] = useState(() => Math.max(CHUNK_SIZE, revealLimit(items, revealRequest)));
  const [seenReveal, setSeenReveal] = useState(revealRequest);
  if (revealRequest !== seenReveal) {
    setSeenReveal(revealRequest);
    const needed = revealLimit(items, revealRequest);
    if (needed > displayLimit) setDisplayLimit(needed);
  }
  const loadMore = () => setDisplayLimit((prev) => prev + CHUNK_SIZE);
  return { displayLimit, loadMore };
}

function TreeLoadMoreNode({
  remainingCount,
  onLoadMore,
}: {
  remainingCount: number;
  onLoadMore: () => void;
}) {
  const nextCount = Math.min(CHUNK_SIZE, remainingCount);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onLoadMore();
      }}
      className="tree-load-more group"
      title={`Load ${nextCount} more items (${remainingCount} remaining)`}
    >
      <span className="text-[11px] font-bold transition-transform duration-200 group-hover:translate-y-0.5 select-none">
        <ChevronDownIcon className="w-3 h-3" />
      </span>
      <span className="truncate">Load {nextCount} more...</span>
      <span className="ml-auto text-[10px] opacity-75 font-mono shrink-0 select-none">
        ({remainingCount} left)
      </span>
    </button>
  );
}

export function UnifiedTreeItem({
  item,
  collectionId,
  depth = 0,
}: {
  item: ItemRecord;
  collectionId: number | null;
  depth: number;
}) {
  const { selectedItemId, onSelectItem, position = 'left', templateIcons, revealRequest } = useTreeSelection();
  const isRightSide = position === 'right';
  const [isOpen, setIsOpen] = useState(true);
  // The item flyout is the two-tab shell (menuShellXWide), which a right-docked panel opens leftward by
  const menu = useTreeActionMenu(`item-${item.id}`, 215, position, MENU_WIDTH_PX.xwide);
  const isSelected = selectedItemId === item.id;
  const effectiveIsOpen = isOpen;
  const childrenList = item.children || [];
  const { displayLimit, loadMore } = useDisplayLimit(childrenList, revealRequest);
  const hasSubItems = childrenList.length > 0;
  const visibleChildren = childrenList.slice(0, displayLimit);
  const remainingChildren = childrenList.length - visibleChildren.length;
  // The item's template icon (user data), or a plain file icon for an item with no template
  const typeIcon = (item.template_id != null && templateIcons?.get(item.template_id)) || <FileIcon className="w-3.5 h-3.5" />;

  const gearElement = (
    <div className={`transition shrink-0 ${isRightSide ? 'absolute left-2' : 'relative ml-auto'}`}>
      <TreeGearButton menu={menu} label="Open actions" />
    </div>
  );

  return (
    <div className="select-none text-[13px] font-sans w-full min-w-0 flex flex-col">
      <div
        onClick={() => onSelectItem(item, collectionId)}
        onContextMenu={menu.handleRowContextMenu}
        title={item.name}
        data-tree-item-id={item.id}
        style={isRightSide ? { paddingLeft: depth * 24.5 + 44 } : undefined}
        className={[
          'group relative flex items-center h-7 px-1.5 gap-1.5 rounded-md cursor-pointer transition w-full min-w-0',
          isSelected
            ? 'tree-item-selected font-medium'
            : 'tree-item',
        ].join(' ')}
      >
        {isRightSide && gearElement}

        <button
          type="button"
          aria-label={effectiveIsOpen ? "Collapse item" : "Expand item"}
          aria-expanded={hasSubItems ? effectiveIsOpen : undefined}
          disabled={!hasSubItems}
          onClick={(event) => {
            event.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className={[
            'flex items-center justify-center w-3.5 h-3.5 shrink-0',
            'text-[9px] tree-muted',
            'cursor-pointer transition select-none',
            !hasSubItems && 'tree-hidden pointer-events-none cursor-default',
          ].filter(Boolean).join(' ')}
          title={effectiveIsOpen ? 'Collapse item' : 'Expand item'}
        >
          {effectiveIsOpen ? <ChevronDownIcon className="w-3 h-3" /> : <ChevronRightIcon className="w-3 h-3" />}
        </button>

        <span className="w-4 h-4 flex items-center justify-center text-xs opacity-80 shrink-0 select-none">
          {typeIcon}
        </span>

        <span className="text-[13px] tracking-tight truncate flex-1 min-w-0 tree-muted">
          {item.name}
        </span>

        {childrenList.length > 0 && (
          <span
            title={`${childrenList.length} sub-items`}
            className={`tree-badge px-1.5 py-0.2 rounded text-[10px] font-mono shrink-0 select-none ${
              isRightSide ? 'ml-auto' : ''
            }`}
          >
            {childrenList.length}
          </span>
        )}

        {!isRightSide && gearElement}
      </div>

      <TreeItemActionMenu
        item={item}
        collectionId={collectionId}
        menu={menu}
        position={position}
      />

      {effectiveIsOpen && hasSubItems && (
        <div className={`tree-branch space-y-0.5 my-0.5 flex flex-col min-w-0 relative ${isRightSide ? '' : 'border-l ml-[13.5px] pl-2.5'}`}>
          {/* Left-docked indents by nesting this wrapper (ml/pl), so its own border-l is the
              continuous guide for this depth -- 16px left of each child row's own chevron (10px
              wrapper pl-2.5 + 6px row px-1.5). Right-docked rows carry their own absolute
              depth-based paddingLeft instead (no nested pl to reuse), so the guide is a full-height
              overlay at that child chevron x minus that same 16px, one continuous line per depth. */}
          {isRightSide && (
            <div
              aria-hidden="true"
              className="tree-branch absolute top-0 bottom-0 border-l pointer-events-none"
              style={{ left: depth * 24.5 + 52.5 }}
            />
          )}
          {visibleChildren.map((child) => (
            <UnifiedTreeItem
              key={`subitem-${child.id}`}
              item={child}
              collectionId={collectionId}
              depth={depth + 1}
            />
          ))}
          {remainingChildren > 0 && (
            <TreeLoadMoreNode
              remainingCount={remainingChildren}
              onLoadMore={loadMore}
            />
          )}
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   3. GROUP ROW: a collection, a template's group, Uncategorized or "Not in a collection"
   ========================================================================== */

export default function UnifiedTree({ node, depth = 0 }: UnifiedTreeProps) {
  const {
    activeCollectionId,
    expandedKeys,
    onToggleNode,
    onSelectNode,
    position = 'left',
    revealRequest,
  } = useTreeSelection();
  const isRightSide = position === 'right';

  const menu = useTreeActionMenu(`node-${node.key}`, 240, position, MENU_WIDTH_PX.xwide);
  const isOpen = expandedKeys.has(node.key);

  const rawItems = node.items;
  const { displayLimit, loadMore } = useDisplayLimit(rawItems, revealRequest);
  const hasChildren = node.children.length > 0 || rawItems.length > 0;
  const visibleItems = rawItems.slice(0, displayLimit);
  const remainingItems = rawItems.length - visibleItems.length;

  const isActiveCollection = node.kind === 'collection' && activeCollectionId === node.id;
  const stickyTop = depth * 28;
  const stickyZIndex = 20 - depth;
  const rowTitle = `${NODE_KIND_LABEL[node.kind]}: ${node.name}`;

  const handleToggle = (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    onToggleNode(node.key, !isOpen);
  };

  const gearElement = (
    <div className={`transition shrink-0 ${isRightSide ? 'absolute left-2' : 'relative ml-auto'}`}>
      <TreeGearButton menu={menu} label="Open actions" />
    </div>
  );

  return (
    <div className="select-none text-[13px] font-sans w-full min-w-0 flex flex-col">
      <div
        onClick={() => onSelectNode(node)}
        onContextMenu={menu.handleRowContextMenu}
        title={rowTitle}
        data-library-key={node.key}
        data-library-template={node.templateId ?? undefined}
        style={{ top: `${stickyTop}px`, zIndex: stickyZIndex, ...(isRightSide ? { paddingLeft: depth * 24.5 + 44 } : {}) }}
        className={[
          'group flex items-center h-8 px-2 gap-1.5 cursor-pointer transition w-full min-w-0 tree-category-sticky-header',
          isActiveCollection
            ? 'tree-category-row-active font-medium'
            : 'tree-category-row',
        ].join(' ')}
      >
        {isRightSide && gearElement}

        <button
          type="button"
          aria-expanded={hasChildren ? isOpen : undefined}
          disabled={!hasChildren}
          onClick={handleToggle}
          className={[
            'flex items-center justify-center w-4 h-4 shrink-0',
            'text-[9px] tree-muted',
            'cursor-pointer transition select-none',
            !hasChildren && 'tree-hidden pointer-events-none cursor-default',
          ].filter(Boolean).join(' ')}
          title={isOpen ? 'Collapse' : 'Expand'}
        >
          {isOpen ? <ChevronDownIcon className="w-3 h-3" /> : <ChevronRightIcon className="w-3 h-3" />}
        </button>

        <span className="w-4 h-4 flex items-center justify-center text-sm tree-category-icon shrink-0 select-none">
          {node.icon || <FolderIcon className="w-3.5 h-3.5" />}
        </span>

        <button
          type="button"
          aria-label={node.name}
          aria-pressed={isActiveCollection}
          onClick={event => { event.stopPropagation(); onSelectNode(node); }}
          title={rowTitle}
          className="text-left cursor-pointer text-[13px] tracking-tight font-medium truncate shrink min-w-0"
        >
          {node.name}
        </button>

        {node.itemCount > 0 && (
          <span
            title={`${node.itemCount} ${node.itemCount === 1 ? 'item' : 'items'}`}
            className={`tree-badge px-2 py-0.5 rounded-full text-[10.5px] font-mono shrink-0 select-none ${
              isRightSide ? 'ml-auto' : ''
            }`}
          >
            {node.itemCount}
          </span>
        )}

        {!isRightSide && gearElement}
      </div>

      {node.kind === 'template' ? (
        <TreeTemplateActionMenu node={node} menu={menu} position={position} />
      ) : (
        <TreeCollectionActionMenu node={node} menu={menu} position={position} />
      )}

      {isOpen && hasChildren && (
        <div className={`tree-branch space-y-0.5 my-0.5 flex flex-col min-w-0 relative ${isRightSide ? '' : 'border-l ml-[13.5px] pl-2.5'}`}>
          {/* See the matching comment in UnifiedTreeItem above. */}
          {isRightSide && (
            <div
              aria-hidden="true"
              className="tree-branch absolute top-0 bottom-0 border-l pointer-events-none"
              style={{ left: depth * 24.5 + 52.5 }}
            />
          )}
          {node.children.map((child) => (
            <UnifiedTree key={child.key} node={child} depth={depth + 1} />
          ))}
          {visibleItems.map((item) => (
            <UnifiedTreeItem
              key={`item-${item.id}`}
              item={item}
              collectionId={node.collectionId}
              depth={depth + 1}
            />
          ))}
          {remainingItems > 0 && (
            <TreeLoadMoreNode
              remainingCount={remainingItems}
              onLoadMore={loadMore}
            />
          )}
        </div>
      )}
    </div>
  );
}
