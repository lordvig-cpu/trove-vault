'use client';

import React from 'react';
import type { LibraryNode } from '@/lib/libraryTree';
import { useTreeActions } from '@/context/TreeActionsContext';
import { useTreeActionMenu } from '@/hooks/useTreeActionMenu';
import { ActionIcon } from '@/components/icons/LayoutIcons';
import TreeSubMenu, { MenuActionBar } from '@/components/TreeSubMenu';
import { type HintContent } from '@/components/HoverHint';
import { FixedNameProperties, NameProperties } from '@/components/TreeMenuProperties';
import { InboxIcon } from '@/components/icons/GlyphIcons';
import { FileIcon, FolderIcon } from '@/components/icons/ContentIcons';
import { GearIcon } from '@/components/icons/TreeIcons';
import { TrashCanIcon } from '@/components/icons/PanelIcons';

// Every kind shows its actions as an action bar (MenuActionBar) over its Properties. A real collection's name can be
// edited; the Uncategorized group (items with no template) and "Not in a collection" are virtual, so their names are
// fixed and only shown. A group made from a template isn't drawn here: its gear opens the Template menu
// (TreeTemplateActionMenu).

const UNCATEGORIZED_NAME_HINT: HintContent = {
  title: 'Group name',
  description:
    'This group holds the items that have no Item Template, and its name cannot be changed. Choose a Template in an ' +
    "item's Properties to move it into that template's group.",
};
const NO_COLLECTION_NAME_HINT: HintContent = {
  title: 'Group name',
  description:
    'This group holds the items that are in no collection, and its name cannot be changed. Add an item to a ' +
    'collection to move it there.',
};

interface TreeCollectionActionMenuProps {
  /** A collection, the Uncategorized group or "Not in a collection" (not a template's group). */
  node: LibraryNode;
  menu: ReturnType<typeof useTreeActionMenu>;
  position?: 'left' | 'right';
}

export default function TreeCollectionActionMenu({
  node,
  menu,
  position,
}: TreeCollectionActionMenuProps) {
  const {
    onAddSubItem,
    onRenameCollection,
    onDeleteCollection,
    onEditCollection,
    onAddSubCollection,
  } = useTreeActions();

  const { collection } = node;
  if (node.kind !== 'collection' || !collection) {
    const isUncategorized = node.kind === 'uncategorized';
    return (
      <TreeSubMenu
        isOpen={menu.isMenuOpen}
        closeInstantly={menu.closedWithPanel}
        floating={menu.floatingChrome}
        onMouseEnter={menu.handleMenuMouseEnter}
        onMouseLeave={menu.handleMouseLeave}
        top={menu.menuCoords.top}
        left={menu.menuCoords.left}
        position={position}
        splitBody
        className="menuShellXWide"
        title={isUncategorized ? 'Uncategorized' : 'Not in a collection'}
        titleIcon={<ActionIcon className="w-4 h-4" />}
        subheader={
          <MenuActionBar
            actions={[
              {
                id: 'new-item',
                label: 'New item',
                caption: isUncategorized ? 'Create item with no template' : 'Create item in no collection',
                Icon: FileIcon,
                onClick: () => {
                  // Uncategorized: no template (in its collection, if any); "Not in a collection": the usual template
                  onAddSubItem(node.collectionId, null, isUncategorized ? null : undefined);
                  menu.closeMenu();
                },
              },
            ]}
          />
        }
      >
        <FixedNameProperties name={node.name} hint={isUncategorized ? UNCATEGORIZED_NAME_HINT : NO_COLLECTION_NAME_HINT} />
      </TreeSubMenu>
    );
  }

  return (
    <TreeSubMenu
      isOpen={menu.isMenuOpen}
      closeInstantly={menu.closedWithPanel}
      floating={menu.floatingChrome}
      onMouseEnter={menu.handleMenuMouseEnter}
      onMouseLeave={menu.handleMouseLeave}
      top={menu.menuCoords.top}
      left={menu.menuCoords.left}
      position={position}
      splitBody
      className="menuShellXWide"
      title="Collection"
      titleIcon={<FolderIcon className="w-4 h-4" />}
      subheader={
        <MenuActionBar
          actions={[
            {
              id: 'new-item',
              label: 'New item',
              caption: 'Create item in this collection',
              Icon: FileIcon,
              onClick: () => {
                onAddSubItem(collection.id, null);
                menu.closeMenu();
              },
            },
            {
              id: 'add-existing',
              label: 'Add existing item',
              caption: 'Link catalog item here',
              Icon: InboxIcon,
              onClick: () => {
                // Not implemented yet: linking an existing catalog item to a collection.
                menu.closeMenu();
              },
            },
            ...(onEditCollection
              ? [
                  {
                    id: 'edit-settings',
                    label: 'Edit collection settings',
                    caption: 'Manage collection metadata',
                    Icon: GearIcon,
                    onClick: () => {
                      onEditCollection(collection);
                      menu.closeMenu();
                    },
                  },
                ]
              : []),
            ...(onAddSubCollection
              ? [
                  {
                    id: 'new-sub-collection',
                    label: 'New sub-collection',
                    caption: 'Create a nested collection',
                    Icon: FolderIcon,
                    onClick: () => {
                      onAddSubCollection(collection.id);
                      menu.closeMenu();
                    },
                  },
                ]
              : []),
            ...(onDeleteCollection
              ? [
                  {
                    id: 'delete',
                    label: 'Delete',
                    caption: 'Permanently remove',
                    Icon: TrashCanIcon,
                    danger: true,
                    onClick: () => {
                      onDeleteCollection(collection);
                      menu.closeMenu();
                    },
                  },
                ]
              : []),
          ]}
        />
      }
    >
      <NameProperties name={collection.name} onSave={(nextName) => onRenameCollection?.(collection.id, nextName)} />
    </TreeSubMenu>
  );
}
