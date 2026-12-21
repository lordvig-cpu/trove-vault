'use client';

import React from 'react';
import { UNCATEGORIZED_CATEGORY_ID } from '@/lib/treeUtils';
import { CollectionRecord } from '@/types/collection';
import { useTreeActions } from '@/context/TreeActionsContext';
import { useTreeActionMenu } from '@/hooks/useTreeActionMenu';
import { ActionIcon } from '@/components/icons/LayoutIcons';
import TreeSubMenu, { MenuActionBar } from '@/components/TreeSubMenu';
import { NameProperties } from '@/components/TreeMenuProperties';
import { InboxIcon } from '@/components/icons/GlyphIcons';
import { FileIcon, FolderIcon } from '@/components/icons/ContentIcons';
import { GearIcon } from '@/components/icons/TreeIcons';
import { TrashCanIcon } from '@/components/icons/PanelIcons';

// Both kinds show their actions as an action bar (MenuActionBar). A real collection has its Properties under it; a
// category (virtual, made from a template) has none, so its menu is just the title and the bar.

interface TreeCollectionActionMenuProps {
  collection: CollectionRecord;
  isVirtualCategory: boolean;
  menu: ReturnType<typeof useTreeActionMenu>;
  position?: 'left' | 'right';
}

export default function TreeCollectionActionMenu({
  collection,
  isVirtualCategory,
  menu,
  position,
}: TreeCollectionActionMenuProps) {
  const {
    onAddSubItem,
    onEditTemplate,
    onRenameCollection,
    onDeleteCollection,
    onEditCollection,
    onAddSubCollection,
  } = useTreeActions();

  if (isVirtualCategory) {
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
        title="Category"
        titleIcon={<ActionIcon className="w-4 h-4" />}
        subheader={
          <MenuActionBar
            actions={[
              {
                id: 'new-item',
                label: 'New item',
                caption: 'Add record to this category',
                Icon: FileIcon,
                onClick: () => {
                  onAddSubItem(collection.id, null);
                  menu.closeMenu();
                },
              },
              // Uncategorized has no template behind it to edit
              ...(collection.id !== UNCATEGORIZED_CATEGORY_ID
                ? [
                    {
                      id: 'edit-template',
                      label: 'Edit item template',
                      caption: 'Manage attributes & schema',
                      Icon: GearIcon,
                      onClick: () => {
                        onEditTemplate?.(Math.abs(collection.id));
                        menu.closeMenu();
                      },
                    },
                  ]
                : []),
            ]}
          />
        }
      />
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
