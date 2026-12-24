'use client';

import React, { useState } from 'react';
import DeleteTemplateModal from '@/components/DeleteTemplateModal';
import type { LibraryNode } from '@/lib/libraryTree';
import { useTreeActions } from '@/context/TreeActionsContext';
import { useTreeActionMenu } from '@/hooks/useTreeActionMenu';
import TreeSubMenu, { MenuActionBar } from '@/components/TreeSubMenu';
import { NameProperties } from '@/components/TreeMenuProperties';
import { PackageIcon } from '@/components/icons/GlyphIcons';
import { FileIcon } from '@/components/icons/ContentIcons';
import { EditTemplateIcon, TrashCanIcon } from '@/components/icons/PanelIcons';

interface TreeTemplateActionMenuProps {
  /** A template's group (kind 'template'), in a collection or not. */
  node: LibraryNode;
  menu: ReturnType<typeof useTreeActionMenu>;
  position?: 'left' | 'right';
}

export default function TreeTemplateActionMenu({
  node,
  menu,
  position,
}: TreeTemplateActionMenuProps) {
  const {
    onAddSubItem,
    onEditTemplate,
    onRenameTemplate,
    onDeleteTemplate,
    templateItemCounts,
  } = useTreeActions();

  const rawTemplateId = node.templateId ?? Math.abs(node.id);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <>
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
      title="Template"
      titleIcon={<PackageIcon className="w-4 h-4" />}
      subheader={
        <MenuActionBar
          actions={[
            {
              id: 'new-item',
              label: 'New item',
              caption: node.collectionId === null ? 'Create item with this template' : 'Create item with this template, in this collection',
              Icon: FileIcon,
              onClick: () => {
                onAddSubItem(node.collectionId, null, rawTemplateId);
                menu.closeMenu();
              },
            },
            ...(onEditTemplate
              ? [
                  {
                    id: 'edit-template',
                    label: 'Edit template',
                    caption: 'Configure blueprint & fields schema',
                    Icon: EditTemplateIcon,
                    onClick: () => {
                      onEditTemplate(rawTemplateId);
                      menu.closeMenu();
                    },
                  },
                ]
              : []),
            ...(onDeleteTemplate
              ? [
                  {
                    id: 'delete',
                    label: 'Delete',
                    caption: 'Permanently remove',
                    Icon: TrashCanIcon,
                    danger: true,
                    onClick: () => {
                      menu.closeMenu();
                      setConfirmingDelete(true);
                    },
                  },
                ]
              : []),
          ]}
        />
      }
    >
      <NameProperties name={node.name} onSave={(nextName) => onRenameTemplate?.(rawTemplateId, nextName)} />
    </TreeSubMenu>
    {confirmingDelete && onDeleteTemplate && (
      <DeleteTemplateModal
        templateName={node.name}
        itemCount={templateItemCounts?.get(rawTemplateId) ?? 0}
        onConfirm={() => onDeleteTemplate(rawTemplateId)}
        onClose={() => setConfirmingDelete(false)}
      />
    )}
    </>
  );
}

