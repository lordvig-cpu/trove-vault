'use client';

import React from 'react';
import { UNCATEGORIZED_CATEGORY_ID } from '@/lib/treeUtils';
import { CollectionRecord } from '@/types/collection';
import { useTreeActions } from '@/context/TreeActionsContext';
import { useTreeActionMenu } from '@/hooks/useTreeActionMenu';
import { ActionIcon } from '@/components/icons/LayoutIcons';
import TreeSubMenu, { MenuActionBar } from '@/components/TreeSubMenu';
import { HintRef, type HintContent } from '@/components/HoverHint';
import { FixedNameProperties, NameProperties } from '@/components/TreeMenuProperties';
import { InboxIcon } from '@/components/icons/GlyphIcons';
import { FileIcon, FolderIcon } from '@/components/icons/ContentIcons';
import { GearIcon } from '@/components/icons/TreeIcons';
import { EditTemplateIcon, TrashCanIcon } from '@/components/icons/PanelIcons';

// Both kinds show their actions as an action bar (MenuActionBar) over their Properties. A real collection's name can be
// edited; a category is virtual, made from a template, so its name is the template's and only shown.

const CATEGORY_NAME_HINT: HintContent = {
  title: 'Category name',
  description: (
    <>
      Categories are defined by the Item Template and cannot be changed here. Use the{' '}
      <HintRef icon={<EditTemplateIcon />}>Edit Item Template</HintRef> function instead to change the Item Template
      name.
    </>
  ),
};
const UNCATEGORIZED_NAME_HINT: HintContent = {
  title: 'Category name',
  description: 'This category holds the items that have no Item Template. Its name cannot be changed.',
};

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
    const isUncategorized = collection.id === UNCATEGORIZED_CATEGORY_ID;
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
              ...(!isUncategorized
                ? [
                    {
                      id: 'edit-template',
                      label: 'Edit item template',
                      caption: 'Manage attributes & schema',
                      Icon: EditTemplateIcon,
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
      >
        <FixedNameProperties name={collection.name} hint={isUncategorized ? UNCATEGORIZED_NAME_HINT : CATEGORY_NAME_HINT} />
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
