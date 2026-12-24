'use client';

import { useMemo } from 'react';
import { ItemRecord } from '@/types/item';
import { DEFAULT_TEMPLATE_ICON } from '@/types/template';
import { DockContent } from '@/hooks/usePanelDockDrag';
import type { LibraryNode } from '@/lib/libraryTree';
import { PackageIcon } from '@/components/icons/GlyphIcons';
import { useCollections } from '@/hooks/useCollections';
import { useModals } from '@/hooks/useModals';
import { useLibrary } from '@/hooks/useLibrary';
import { useHierarchyState } from '@/hooks/useHierarchyState';
import { useTemplateEditor } from '@/hooks/useTemplateEditor';
import TreeContent from '@/components/TreeContent';
import { TreePanelContext } from '@/context/TreePanelContext';
import TemplateBlueprintTree from '@/components/TemplateBlueprintTree';
import { BLUEPRINT_GROUPS, blueprintGroupCounts, blueprintGroupOf } from '@/lib/blueprintGroups';
import { contentTargetName } from '@/lib/layoutNavigation';
import TemplateHierarchyTree from '@/components/TemplateHierarchyTree';
import { FlexContainerNode, FlexComponentNode } from '@/types/layout';
import type { FieldType } from '@/types/field';
import { hierarchyNodeCategory } from '@/lib/hierarchyFilterMetas';

type CollectionsApi = ReturnType<typeof useCollections>;
type ModalsApi = ReturnType<typeof useModals>;
type LibraryApi = ReturnType<typeof useLibrary>;
type HierarchyApi = ReturnType<typeof useHierarchyState>;
type TemplateEditorApi = ReturnType<typeof useTemplateEditor>;

interface UsePanelRenderersOptions {
  collections: CollectionsApi;
  modals: ModalsApi;
  library: LibraryApi;
  hierarchy: HierarchyApi;
  templateEditor: TemplateEditorApi;
  isPinned: boolean;
  isSecondaryPinned: boolean;
  /** Opens or closes the Library's header pulldown. */
  setIsLibraryFlyoutOpen: (open: boolean) => void;
  /** Runs `next` after leaving the template editor, asking about unsaved layout changes first
      (useLeaveTemplateEditorGuard); just runs it when the editor isn't open. */
  leaveEditorThen: (next: () => void, options?: { closeEditor?: boolean }) => void;
  /** Deletes a container, first confirming when it holds anything (useConfirmRemoveContainer). */
  requestRemoveContainer: (containerId: string) => void;
}

/**
 * The workspace's tree/template panel renderers: how a docked or flyout panel's body is chosen
 * and wired up (`renderTreePanel`, `renderPanelBody`), and the header props every panel variant
 * needs (`treeHeaderProps`). Split out of app/page.tsx, which only composes the result.
 */
export function usePanelRenderers({
  collections,
  modals,
  library,
  hierarchy,
  templateEditor,
  isPinned,
  isSecondaryPinned,
  setIsLibraryFlyoutOpen,
  leaveEditorThen,
  requestRemoveContainer,
}: UsePanelRenderersOptions) {
  const {
    activeCollectionId,
    setActiveCollectionId,
    selectedItem,
    selectItemWithChildren,
    renameCollection,
    renameTemplate,
    deleteTemplate,
    fetchAllData,
  } = collections;
  const { openCreateItem, openCreateCollection, openTemplateManager, openDeleteCollection, openEditItem, openDeleteItem } = modals;
  const {
    hierarchyExpandedIds,
    hierarchyNodeCount,
    isAllHierarchyExpanded,
    toggleAllHierarchy,
    toggleHierarchyExpand,
    showAllEyes,
    toggleShowAllEyes,
    handleOpenProperties,
    handlePlaceField,
    handlePlaceBuiltin,
    handleAddContainer,
  } = hierarchy;

  const templateIcons = useMemo(
    () => new Map(collections.templates.map((t) => [t.id, t.icon || DEFAULT_TEMPLATE_ICON])),
    [collections.templates]
  );

  // For the Template menu's delete confirmation: how many items deleting each template affects
  const templateItemCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of collections.allItems) {
      if (item.template_id) counts.set(item.template_id, (counts.get(item.template_id) ?? 0) + 1);
    }
    return counts;
  }, [collections.allItems]);

  const handleTriggerEditItem = (item: ItemRecord, collectionId: number | null) => {
    setActiveCollectionId(collectionId);
    openEditItem(item, collectionId);
  };

  const handleTriggerDeleteItem = (item: ItemRecord, collectionId: number | null) => {
    setActiveCollectionId(collectionId);
    openDeleteItem(item, collectionId);
  };

  // A collection's row makes it the active collection (and closes the pulldown, like picking an item); any other
  // group's row (a template's, Uncategorized, "Not in a collection") just opens or closes it.
  const handleSelectNode = (node: LibraryNode) => {
    if (node.kind === 'collection') {
      setActiveCollectionId(node.id);
      setIsLibraryFlyoutOpen(false);
    } else {
      library.toggleKey(node.key);
    }
  };

  // Renders the Library tree wired up for wherever it shows (its pulldown or a side panel): the one Library state,
  // and the selection/CRUD handlers every row needs.
  const renderTreePanel = (pos: 'left' | 'right', isFlyout = false) => (
    <TreePanelContext.Provider value={{ isFlyout, isPinned: !isFlyout && (pos === 'left' ? isPinned : isSecondaryPinned) }}>
      <TreeContent
        templateIcons={templateIcons}
        templateItemCounts={templateItemCounts}
        forest={library.forest}
        activeCollectionId={activeCollectionId}
        selectedItemId={selectedItem?.id || null}
        expandedKeys={library.expandedKeys}
        onToggleNode={library.toggleKey}
        onSelectNode={handleSelectNode}
        revealRequest={library.revealRequest}
        onSelectItem={(item, collectionId) => {
          leaveEditorThen(() => {
            selectItemWithChildren(item, collectionId);
            setIsLibraryFlyoutOpen(false);
          });
        }}
        onAddSubItem={openCreateItem}
        onAddSubCollection={openCreateCollection}
        onEditTemplate={(templateId: number) => {
          setIsLibraryFlyoutOpen(false);
          if (!templateId || templateId === templateEditor.editingTemplateId) return;
          // Another template takes over the open editor, so the editor stays open for it
          leaveEditorThen(() => void templateEditor.startEditing(templateId), { closeEditor: false });
        }}
        onEditCollection={(col) => openTemplateManager(col.id, col.name)}
        onDeleteCollection={openDeleteCollection}
        onDeleteTemplate={deleteTemplate}
        onItemSaved={(collectionId) => void fetchAllData(collectionId)}
        onDeleteItem={handleTriggerDeleteItem}
        onRenameCollection={renameCollection}
        onRenameTemplate={renameTemplate}
        position={pos}
      />
    </TreePanelContext.Provider>
  );

  // The container a Blueprint row's Place: action puts things into (the editor's active container), by name
  const placeTargetName = () => {
    const root = templateEditor.flexLayoutConfig?.root;
    return root ? contentTargetName(root, templateEditor.activeContainerId, templateEditor.activeTemplate?.fields ?? []) : 'Body';
  };

  // Renders whatever a docked tab holds, tree views included: the template editor's Blueprint tab,
  // properties panel, layout palette and Layout tree, or the grabbed-content placeholder.
  const renderPanelBody = (content: DockContent, pos: 'left' | 'right' | 'bottom') => {
    if (content === 'library') {
      return renderTreePanel(pos === 'bottom' ? 'left' : pos);
    }
    // These tabs never appear in a flyout (only the Library gets a dedicated one
    // above), but they do live in the sidebar's pinned vs. unpinned-open states, which their own
    // gear/action menus (useTreeActionMenu) need to know to pick a z-index above the panel's.
    const panelContext = {
      isFlyout: false,
      isPinned: pos === 'right' ? isSecondaryPinned : isPinned,
    };
    if (content === 'template_editor') {
      return (
        <TreePanelContext.Provider value={panelContext}>
          <TemplateBlueprintTree
            template={templateEditor.activeTemplate}
            selectedFieldId={templateEditor.selectedFieldId}
            searchQuery={templateEditor.fieldSearchQuery}
            filterGroups={templateEditor.filterFieldTypes}
            unplacedOnly={templateEditor.showUnplacedOnly}
            collapsedGroups={templateEditor.collapsedBlueprintGroups}
            onToggleGroup={templateEditor.toggleBlueprintGroup}
            placedFieldIds={templateEditor.placedFieldIds}
            placedBuiltins={templateEditor.placedBuiltins}
            placeTarget={placeTargetName()}
            onPlaceField={(fieldId) => templateEditor.placeField(fieldId)}
            onPlaceBuiltin={(key) => templateEditor.placeBuiltin(key)}
            onSelectField={templateEditor.setSelectedFieldId}
            onUpdateField={templateEditor.updateField}
            onDeleteField={templateEditor.deleteField}
            onReorderFields={templateEditor.reorderFields}
            isLoading={templateEditor.isLoading}
            position={pos === 'bottom' ? 'right' : pos}
          />
        </TreePanelContext.Provider>
      );
    }
    if (content === 'template_hierarchy') {
      return (
        <TreePanelContext.Provider value={panelContext}>
          <TemplateHierarchyTree
            flexLayoutConfig={templateEditor.flexLayoutConfig}
            selectedNodeId={templateEditor.selectedNodeId}
            activeContainerId={templateEditor.activeContainerId}
            fields={templateEditor.activeTemplate?.fields || []}
            expandedIds={hierarchyExpandedIds}
            onToggleExpand={toggleHierarchyExpand}
            onSelectNode={templateEditor.selectNode}
            onOpenProperties={handleOpenProperties}
            onAddContainer={handleAddContainer}
            onInsertContainerSibling={templateEditor.insertFlexContainerSibling}
            onSplitContainer={templateEditor.splitFlexContainer}
            onUpdateContainer={templateEditor.updateFlexContainer}
            onUpdateComponent={templateEditor.updateFlexComponent}
            onRemoveContainer={requestRemoveContainer}
            onRemoveComponent={templateEditor.removeFlexComponent}
            onMoveNode={templateEditor.moveFlexNode}
            hiddenNodeIds={templateEditor.hiddenNodeIds}
            onToggleHidden={templateEditor.toggleNodeHidden}
            showAllEyes={showAllEyes}
            onPlaceField={handlePlaceField}
            onPlaceBuiltin={handlePlaceBuiltin}
            position={pos === 'bottom' ? 'right' : pos}
            overflowingContainerIds={templateEditor.overflowingContainerIds}
            searchQuery={templateEditor.hierarchySearchQuery}
            filterHierarchyTypes={templateEditor.filterHierarchyTypes}
          />
        </TreePanelContext.Provider>
      );
    }
    if (content === 'grabbed_content') {
      return (
        <div className="p-4 flex flex-col items-center justify-center text-center gap-3 h-full min-h-[220px] select-none">
          <div className="w-12 h-12 rounded-2xl bg-[color-mix(in_oklch,var(--brand-primary)_15%,transparent)] border border-[color-mix(in_oklch,var(--brand-primary)_35%,transparent)] flex items-center justify-center text-2xl shadow-sm">
            <PackageIcon className="w-6 h-6" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="text-sm font-bold text-content-primary uppercase tracking-wider">
              Grabbed Content
            </div>
            <p className="text-xs text-[var(--text-muted)] max-w-[200px] leading-relaxed">
              This is docked content.
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // The props PrimarySidePanelHeader/SecondarySidePanelHeader need for whatever content a docked
  // tab holds: the Library's Group by and collection filter, or the Blueprint / Layout tab's own search and
  // filters, and the expand-all state. Spread onto the header with {...treeHeaderProps(content)}.
  const treeHeaderProps = (content: DockContent) => {
    const isContent = content === 'template_editor';
    const isLayout = content === 'template_hierarchy';

    // How many values each Blueprint group holds (its filter menu's counts)
    const fieldTypeCounts = blueprintGroupCounts(templateEditor.activeTemplate?.fields ?? []);

    // Calculate layout-tree node-category counts (Layout items / Content items / Pre-defined Content)
    const hierarchyTypeCounts: Record<string, number> = {};
    const hierarchyRoot = templateEditor.flexLayoutConfig?.root;
    if (hierarchyRoot) {
      const walk = (node: FlexContainerNode | FlexComponentNode) => {
        const category = hierarchyNodeCategory(node);
        hierarchyTypeCounts[category] = (hierarchyTypeCounts[category] || 0) + 1;
        if (node.nodeType === 'container') {
          for (const child of node.children) walk(child);
        }
      };
      walk(hierarchyRoot);
    }

    return {
      activeTab: content,
      searchQuery: isContent ? templateEditor.fieldSearchQuery : isLayout ? templateEditor.hierarchySearchQuery : '',
      onSearchChange: (query: string) => {
        if (isContent) templateEditor.setFieldSearchQuery(query);
        else if (isLayout) templateEditor.setHierarchySearchQuery(query);
      },
      groupBy: library.groupBy,
      onGroupByChange: library.setGroupBy,
      isAnyCategoryExpanded: isContent
        ? templateEditor.collapsedBlueprintGroups.size < BLUEPRINT_GROUPS.length
        : isLayout
        ? isAllHierarchyExpanded
        : library.isAnyExpanded,
      onToggleAllCategories: isContent
        ? templateEditor.toggleAllBlueprintGroups
        : isLayout
        ? toggleAllHierarchy
        : library.toggleAll,
      hierarchyNodeCount: isLayout ? hierarchyNodeCount : undefined,
      // Layout only: the header eye that shows every row's visibility eye.
      showAllEyes: isLayout ? showAllEyes : undefined,
      onToggleShowAllEyes: isLayout ? toggleShowAllEyes : undefined,
      // Blueprint only: the header check that hides what is already placed
      showUnplacedOnly: isContent ? templateEditor.showUnplacedOnly : undefined,
      onToggleShowUnplacedOnly: isContent ? templateEditor.toggleShowUnplacedOnly : undefined,
      filterCollectionIds: library.filterCollectionIds,
      onToggleFilterCollection: library.toggleFilterCollection,
      onClearCollectionFilters: library.clearCollectionFilters,
      onSelectNoneCollectionFilter: library.selectNoneCollectionFilter,
      filterFieldTypes: templateEditor.filterFieldTypes,
      onToggleFilterFieldType: templateEditor.toggleFieldTypeFilter,
      onClearFieldTypeFilters: templateEditor.clearFieldTypeFilters,
      onSelectNoneFieldTypeFilter: templateEditor.selectNoneFieldTypeFilter,
      fieldTypeCounts,
      // A new field lands in its own group, opened if it was collapsed
      onAddNewField: (type: FieldType) => {
        if (templateEditor.collapsedBlueprintGroups.has(blueprintGroupOf(type))) templateEditor.toggleBlueprintGroup(blueprintGroupOf(type));
        void templateEditor.addField(type);
      },
      filterHierarchyTypes: templateEditor.filterHierarchyTypes,
      onToggleFilterHierarchyType: templateEditor.toggleHierarchyTypeFilter,
      onClearHierarchyTypeFilters: templateEditor.clearHierarchyTypeFilters,
      onSelectNoneHierarchyTypeFilter: templateEditor.selectNoneHierarchyTypeFilter,
      hierarchyTypeCounts,
    };
  };

  return {
    handleTriggerEditItem,
    handleTriggerDeleteItem,
    renderTreePanel,
    renderPanelBody,
    treeHeaderProps,
  };
}
