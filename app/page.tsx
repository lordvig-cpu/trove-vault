'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useUIPreferences } from '@/context/UIPreferencesContext';
import { useCollections } from '@/hooks/useCollections';
import { useModals } from '@/hooks/useModals';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import NavigationHeader from '@/components/NavigationHeader';
import GlobalSearch from '@/components/GlobalSearch';
import { getItemRootCollectionIds } from '@/lib/treeUtils';
import NavigationFooter from '@/components/NavigationFooter';
import MainContent from '@/components/MainContent';
import PrimarySidePanel from '@/components/PrimarySidePanel';
import PrimarySidePanelHeader from '@/components/PrimarySidePanelHeader';
import SecondarySidePanel from '@/components/SecondarySidePanel';
import BottomPanel from '@/components/BottomPanel';
import PanelDockDropZones from '@/components/PanelDockDropZones';
import ModalContainers from '@/components/ModalContainers';
import DynamicWatermark from '@/components/DynamicWatermark';
import { useTemplateEditor } from '@/hooks/useTemplateEditor';
import { useWorkspaceDock } from '@/hooks/useWorkspaceDock';
import { useHierarchyState } from '@/hooks/useHierarchyState';
import { useLibrary } from '@/hooks/useLibrary';
import { usePanelRenderers } from '@/hooks/usePanelRenderers';
import { useLeaveTemplateEditorGuard } from '@/hooks/useLeaveTemplateEditorGuard';
import LeaveTemplateEditorModal from '@/components/LeaveTemplateEditorModal';
import { useConfirmRemoveContainer } from '@/hooks/useConfirmRemoveContainer';
import DeleteContainerModal from '@/components/DeleteContainerModal';
import StatusToast from '@/components/StatusToast';
import AddPresetDialog from '@/components/AddPresetDialog';
import { closePresetDialog, usePresetDialog } from '@/lib/presetDialog';
import { contentTargetName } from '@/lib/layoutNavigation';
import { useTreeMenuDim } from '@/lib/treeMenuDim';
import { getPanelName, getPanelTitle } from '@/lib/panelTitles';

/**
 * Whether Edit Template opens and pins the left, right and bottom panels. Off while the editor is
 * still being built: their template content is still loaded into the docks, but they stay as the
 * user left them (open them from the footer dock buttons).
 */
const AUTO_OPEN_TEMPLATE_PANELS = false;

/** Whether a docked tab's panel header shows the search box (the Library's shows its Group by and filter in
 *  that place). One list for the docked panels and their sliding copies alike, so a panel never loses it mid-move. */
const SEARCHABLE_TABS: ReadonlySet<string> = new Set(['library', 'template_editor', 'template_hierarchy']);
const hasSearchFilter = (tab: string | null | undefined) => !!tab && SEARCHABLE_TABS.has(tab);
/** The tabs whose panel header has a search box of its own (Ctrl+L); the Library is searched from the header. */
const SIDE_SEARCH_TABS: ReadonlySet<string> = new Set(['template_editor', 'template_hierarchy']);

export default function Home() {
  /* ------------------------------------------------------------------------
     1. DATA LAYER (Supabase Records, Trees & CRUD Mutations)
     ------------------------------------------------------------------------ */
  const collections = useCollections();
  const {
    allCollections,
    allItems,
    templates,
    activeCollectionId,
    activeCollection,
    selectedItem,
    setSelectedItem,
    selectItemWithChildren,
    setActiveCollectionId,
    loading,
    error,
    fetchAllData,
  } = collections;

  /* ------------------------------------------------------------------------
     2. MODAL DIALOG STATE
     ------------------------------------------------------------------------ */
  const modals = useModals();
  const {
    activeModal,
    closeModal,
    openCreateCollection,
    openCreateItem,
  } = modals;

  /* ------------------------------------------------------------------------
     3. THE LIBRARY TREE (grouping, collection filter, expansion)
     ------------------------------------------------------------------------ */
  const library = useLibrary({ allItems, allCollections, templates });

  /* ------------------------------------------------------------------------
     4. GLOBAL UI & LAYOUT PREFERENCES
     ------------------------------------------------------------------------ */
  const {
    isPinned,
    setIsPinned,
    isSecondaryPinned,
    setIsSecondaryPinned,
    isBottomPinned,
    setIsBottomPinned,
    isAudioEnabled,
    animationsEnabled,
    isHydrated,
  } = useUIPreferences();

  /* ------------------------------------------------------------------------
     5. LOCAL VIEWPORT & INTERACTION STATES
     ------------------------------------------------------------------------ */
  const [isLogoHovered, setIsLogoHovered] = useState<boolean>(false);
  const {
    isPrimaryFlyoutOpen,
    setIsPrimaryFlyoutOpen,
    isPrimarySidePanelOpen,
    setIsPrimarySidePanelOpen,
    isSecondaryOpen,
    setIsSecondaryOpen,
    isBottomPanelOpen,
    setIsBottomPanelOpen,
    bottomPanelContent,
    setBottomPanelContent,
    primaryPanelWidth,
    setPrimaryPanelWidth,
    secondaryPanelWidth,
    setSecondaryPanelWidth,
    bottomPanelHeight,
    setBottomPanelHeight,
    primaryTabs,
    setPrimaryTabs,
    primaryActiveTab,
    setPrimaryActiveTab,
    secondaryTabs,
    setSecondaryTabs,
    secondaryActiveTab,
    setSecondaryActiveTab,
    slidingState,
    isBottomActive,
    isPrimaryActive,
    isSecondaryActive,
    handlePrimaryTabChange,
    handleSecondaryTabChange,
    leftOccupiedWidth,
    rightOccupiedWidth,
    handleMovePrimaryContent,
    handleMoveSecondaryContent,
    canMoveBottomLeft,
    canMoveBottomRight,
    canDockAsTab,
    handleDropPanel,
    isDraggingPanel,
    draggingPanel,
    hoveredZone,
    cursorPos,
    tabReorderInfo,
    isTabReorder,
    startDockDrag,
    cancelDrag,
  } = useWorkspaceDock();

  /* ------------------------------------------------------------------------
     5.1 TEMPLATE BLUEPRINT EDITOR & TAB PRESERVATION
     ------------------------------------------------------------------------ */
  const templateEditor = useTemplateEditor({
    onRefreshData: fetchAllData,
    getTabSnapshot: () => ({
      primaryTabs,
      primaryActiveTab,
      secondaryTabs,
      secondaryActiveTab,
      isPrimarySidePanelOpen,
      isSecondaryOpen,
      isPinned,
      isSecondaryPinned,
      bottomPanelContent,
      isBottomPanelOpen,
      isBottomPinned,
    }),
    onRestoreTabs: (snapshot) => {
      setPrimaryTabs(snapshot.primaryTabs);
      setPrimaryActiveTab(snapshot.primaryActiveTab);
      setSecondaryTabs(snapshot.secondaryTabs);
      setSecondaryActiveTab(snapshot.secondaryActiveTab);
      setIsPrimarySidePanelOpen(snapshot.isPrimarySidePanelOpen);
      setIsSecondaryOpen(snapshot.isSecondaryOpen);
      setIsPinned(snapshot.isPinned);
      setIsSecondaryPinned(snapshot.isSecondaryPinned);
      setBottomPanelContent(snapshot.bottomPanelContent);
      setIsBottomPanelOpen(snapshot.isBottomPanelOpen);
      setIsBottomPinned(snapshot.isBottomPinned);
    },
    onOpenPrimaryPanel: (tabs, activeTab) => {
      setPrimaryTabs(tabs);
      setPrimaryActiveTab(activeTab);
      if (AUTO_OPEN_TEMPLATE_PANELS) {
        setIsPrimarySidePanelOpen(true);
        setIsPinned(true);
      }
    },
    onOpenSecondaryPanel: (tabs, activeTab) => {
      setSecondaryTabs(tabs);
      setSecondaryActiveTab(activeTab);
      if (AUTO_OPEN_TEMPLATE_PANELS) {
        setIsSecondaryOpen(true);
        setIsSecondaryPinned(true);
      }
    },
  });

  const treeMenuDim = useTreeMenuDim(templateEditor.isEditing);

  // What the template editor's canvas and preview draw content with: the first real item of the template
  // being edited (so a Name shows an actual name), with its collections' names. None -> sample values.
  const editingTemplateId = templateEditor.isEditing ? templateEditor.activeTemplate?.id : undefined;
  const collectionNames = useMemo(
    () => Object.fromEntries(allCollections.map((collection) => [collection.id, collection.name])),
    [allCollections]
  );
  const previewData = useMemo(
    () => ({
      item: editingTemplateId == null ? null : allItems.find((item) => item.template_id === editingTemplateId) ?? null,
      collectionNames,
    }),
    [editingTemplateId, allItems, collectionNames]
  );

  const hierarchy = useHierarchyState(templateEditor);
  const { hierarchyNodeCount, handleOpenProperties, handlePlaceField, handlePlaceBuiltin, handleAddContainer } = hierarchy;

  // Whether the Layout tree is on screen -- the side panel holding the Layout tab is open and showing it --
  // so a node's gear flyout can slide out of its tree row; otherwise the toolbar gear and a canvas
  // right-click open it as a floating menu instead (lib/layoutTreeMenu.ts).
  const isLayoutPanelOpen = secondaryTabs.includes('template_hierarchy')
    ? isSecondaryActive && secondaryActiveTab === 'template_hierarchy'
    : primaryTabs.includes('template_hierarchy') && isPrimaryActive && primaryActiveTab === 'template_hierarchy';

  /* ------------------------------------------------------------------------
     8. GLOBAL KEYBOARD SHORTCUTS
     ------------------------------------------------------------------------ */
  const searchFocusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (searchFocusTimer.current) clearTimeout(searchFocusTimer.current);
  }, []);

  // Ctrl+K: the header's global search
  const globalSearchRef = useRef<HTMLInputElement>(null);
  const focusGlobalSearch = () => {
    if (activeModal) return;
    globalSearchRef.current?.focus();
    globalSearchRef.current?.select();
  };

  // Ctrl+L: a side panel's own search (the Layout and Blueprint trees have one): the left one, or the right one
  // when the left has none or already has focus. A closed panel opens for it (focusSidePanelSearch).
  const focusNextSidePanelSearch = () => {
    const focusedSide = (document.activeElement as HTMLElement | null)?.getAttribute('data-search-position');
    const leftHasSearch = SIDE_SEARCH_TABS.has(primaryActiveTab);
    const rightHasSearch = SIDE_SEARCH_TABS.has(secondaryActiveTab);
    if (leftHasSearch && (focusedSide !== 'left' || !rightHasSearch)) focusSidePanelSearch('left');
    else if (rightHasSearch) focusSidePanelSearch('right');
  };

  const focusSidePanelSearch = (side: 'left' | 'right') => {
    if (activeModal) return;
    if (searchFocusTimer.current) clearTimeout(searchFocusTimer.current);

    if (side === 'left') {
      if (!isPrimarySidePanelOpen && !isPrimaryFlyoutOpen) {
        setIsPrimarySidePanelOpen(true);
      }
    } else {
      if (!isSecondaryOpen) {
        setIsSecondaryOpen(true);
      }
    }

    const attemptFocus = (remaining: number) => {
      const inputs = document.querySelectorAll<HTMLInputElement>(
        `[data-search-position="${side}"]`
      );
      const input = Array.from(inputs).find(
        (element) => !element.closest('[inert]') && element.getClientRects().length > 0
      );
      if (input) {
        input.focus();
        input.select();
      } else if (remaining > 0) {
        searchFocusTimer.current = setTimeout(() => attemptFocus(remaining - 1), 50);
      }
    };
    attemptFocus(10);
  };

  useKeyboardShortcuts([
    {
      key: 'Escape',
      allowInInputs: true,
      action: () => {
        if (isDraggingPanel) {
          cancelDrag();
          return;
        }

        if (activeModal) {
          closeModal();
          return;
        }

        if (
          document.activeElement instanceof HTMLInputElement ||
          document.activeElement instanceof HTMLTextAreaElement
        ) {
          (document.activeElement as HTMLElement).blur();
          return;
        }

        if (isPrimaryFlyoutOpen) {
          setIsPrimaryFlyoutOpen(false);
          return;
        }

        if (isPrimarySidePanelOpen && !isPinned) {
          setIsPrimarySidePanelOpen(false);
          return;
        }

        if (isSecondaryOpen && !isSecondaryPinned) {
          setIsSecondaryOpen(false);
          return;
        }

        if (isPinned) {
          setIsPinned(false);
          setIsPrimarySidePanelOpen(false);
          return;
        }

        if (isSecondaryPinned) {
          setIsSecondaryPinned(false);
          setIsSecondaryOpen(false);
          return;
        }
      },
    },
    {
      key: 'k',
      ctrl: true,
      allowInInputs: true,
      action: focusGlobalSearch,
    },
    {
      key: 'l',
      ctrl: true,
      allowInInputs: true,
      action: focusNextSidePanelSearch,
    },
  ]);


  /* ------------------------------------------------------------------------
     9. PANEL RENDERERS (tree panels, template panels, panel header props)
     ------------------------------------------------------------------------ */
  // Leaving the template editor (opening an item, another template) asks about unsaved layout changes first.
  const { leaveEditorThen, prompt: leaveEditorPrompt } = useLeaveTemplateEditorGuard(templateEditor);
  // Adding a pre-defined block (Field List, Header, Stat Row) from an Add menu: its include-chooser dialog
  const presetDialog = usePresetDialog();
  const presetRoot = templateEditor.flexLayoutConfig?.root;

  // Deleting a container that holds anything asks first, listing what goes with it.
  const { requestRemoveContainer, prompt: removeContainerPrompt } = useConfirmRemoveContainer(templateEditor);

  const {
    handleTriggerEditItem,
    handleTriggerDeleteItem,
    renderTreePanel,
    renderPanelBody,
    treeHeaderProps,
  } = usePanelRenderers({
    collections,
    modals,
    library,
    hierarchy,
    templateEditor,
    isPinned,
    isSecondaryPinned,
    setIsLibraryFlyoutOpen: setIsPrimaryFlyoutOpen,
    leaveEditorThen,
    requestRemoveContainer,
  });


  // A header flyout's dock buttons add it as a tab beside whatever that side panel already shows, never
  // replacing it; with 3 tabs there already, the button is unavailable.
  // Shows the Library: its side panel's tab where it's docked, else its header pulldown
  const showLibrary = () => {
    if (primaryTabs.includes('library')) {
      setPrimaryActiveTab('library');
      setIsPrimarySidePanelOpen(true);
    } else if (secondaryTabs.includes('library')) {
      setSecondaryActiveTab('library');
      setIsSecondaryOpen(true);
    } else {
      setIsPrimaryFlyoutOpen(true);
    }
  };

  // The global search's results: an item opens on the canvas (and is revealed wherever the Library shows);
  // a collection becomes the active one and, like a template, is shown in the Library.
  const globalSearch = (
    <GlobalSearch
      inputRef={globalSearchRef}
      items={allItems}
      collections={allCollections}
      templates={templates}
      onOpenItem={(item) =>
        leaveEditorThen(() => {
          selectItemWithChildren(item, getItemRootCollectionIds(item, allItems)[0] ?? null);
          library.reveal({ itemId: item.id });
        })
      }
      onOpenCollection={(collection) => {
        setActiveCollectionId(collection.id);
        library.reveal({ collectionId: collection.id });
        showLibrary();
      }}
      onOpenTemplate={(template) => {
        library.reveal({ templateId: template.id });
        showLibrary();
      }}
    />
  );

  const libraryFlyoutPanel = (
    <PrimarySidePanel
      title="LIBRARY"
      {...treeHeaderProps('library')}
      hasDockedContent
      variant="flyout"
      position="left"
      isOpen={isPrimaryFlyoutOpen}
      onClose={() => setIsPrimaryFlyoutOpen(false)}
      onDock={(side) => handleDropPanel('library', side === 'left' ? 'left-tab' : 'right-tab')}
      canDock={(side) => canDockAsTab('library', side)}
      loading={loading}
      error={error}
      onAddNewItem={() => openCreateItem(null, null)}
      onAddNewCollection={() => openCreateCollection(null)}
      collections={allCollections}
      onHandlePointerDown={(e) => startDockDrag('library', e)}
      onStartTabDrag={(tab, e) => startDockDrag(tab, e)}
    >
      {renderTreePanel('left', true)}
    </PrimarySidePanel>
  );

  const primaryMoveTooltip =
    primaryTabs.length === 0
      ? 'Content must be docked first'
      : isBottomActive && bottomPanelContent === 'empty' && primaryTabs.length === 1 && primaryTabs[0] === 'grabbed_content'
      ? 'Move Grabbed Content to the bottom panel'
      : secondaryTabs.length > 0
      ? `Swap ${getPanelName(primaryTabs, primaryActiveTab, 'Left')} and ${getPanelName(secondaryTabs, secondaryActiveTab, 'Right')}`
      : `Move ${getPanelName(primaryTabs, primaryActiveTab, 'content')} to the right side panel`;

  const secondaryMoveTooltip =
    secondaryTabs.length === 0
      ? 'Content must be docked first'
      : isBottomActive && bottomPanelContent === 'empty' && secondaryTabs.length === 1 && secondaryTabs[0] === 'grabbed_content'
      ? 'Move Grabbed Content to the bottom panel'
      : primaryTabs.length > 0
      ? `Swap ${getPanelName(secondaryTabs, secondaryActiveTab, 'Right')} and ${getPanelName(primaryTabs, primaryActiveTab, 'Left')}`
      : `Move ${getPanelName(secondaryTabs, secondaryActiveTab, 'content')} to the left side panel`;

  const canMovePrimary = primaryTabs.length > 0 && !slidingState;
  const canMoveSecondary = secondaryTabs.length > 0 && !slidingState;

  const itemsSidebarPanel = (
    <PrimarySidePanel
      title={getPanelTitle(primaryTabs, primaryActiveTab, 'LEFT SIDE PANEL')}
      {...treeHeaderProps(primaryActiveTab)}
      tabs={primaryTabs}
      activeTab={primaryActiveTab}
      onTabChange={handlePrimaryTabChange}
      hasDockedContent={primaryTabs.length > 0}
      isContentSliding={slidingState !== null && !(slidingState.incomingContent && slidingState.from === 'left' && slidingState.isMoving)}
      showSearchFilter={hasSearchFilter(primaryActiveTab)}
      hierarchyNodeCount={hierarchyNodeCount}
      variant="sidebar"
      position="left"
      onTogglePosition={primaryTabs.length > 0 ? handleMovePrimaryContent : undefined}
      moveTooltip={primaryMoveTooltip}
      canMove={canMovePrimary}
      isOpen={isPrimaryActive}
      isPinned={isPinned}
      onOpen={() => setIsPrimarySidePanelOpen(true)}
      onClose={() => {
        setIsPrimarySidePanelOpen(false);
        setIsPinned(false);
      }}
      onTogglePin={() => {
        if (!isPinned) {
          setIsPinned(true);
          setIsPrimarySidePanelOpen(true);
        } else {
          setIsPinned(false);
          setIsPrimarySidePanelOpen(true);
        }
      }}
      reservedWidth={isSecondaryActive ? secondaryPanelWidth : 0}
      onWidthChange={setPrimaryPanelWidth}
      // "Syncing hierarchy..." is about the Items / Collections trees; a workspace refresh (after a
      // field edit, say) must not flash it over the Layout tree or another tab it says nothing about
      loading={loading && primaryActiveTab === 'library'}
      error={error}
      onAddNewItem={() => openCreateItem(null, null)}
      onAddNewCollection={() => openCreateCollection(null)}
      collections={allCollections}
      onHandlePointerDown={(e) => startDockDrag('primary', e)}
      onStartTabDrag={(tab, e) => startDockDrag(tab, e)}
      isDragging={isDraggingPanel}
      reorderInfo={tabReorderInfo}
    >
      {renderPanelBody(primaryActiveTab, 'left')}
    </PrimarySidePanel>
  );

  /* ------------------------------------------------------------------------
     12. VIEWPORT COMPOSITION & PRESENTATION SHELL
     ------------------------------------------------------------------------ */
  return (
    <div
      className={[
        'relative flex flex-col h-full w-full overflow-hidden',
        'bg-canvas text-content-primary studio-grid-canvas',
      ].join(' ')}
    >
      {/* Dynamic Watermark Background & Video Trigger */}
      {!templateEditor.isEditing && (
        <DynamicWatermark
          isHovered={isLogoHovered}
          onHoverChange={setIsLogoHovered}
          isAudioEnabled={isAudioEnabled}
        />
      )}

      {/* Primary Application Shell */}
      <div className="flex flex-col h-full w-full">
        {/* Tier 1: Top Navigation Header */}
        <div className="shrink-0 relative z-[80]">
          <NavigationHeader
            isLibraryOpen={isPrimaryFlyoutOpen}
            onToggleLibrary={() => setIsPrimaryFlyoutOpen(!isPrimaryFlyoutOpen)}
            libraryFlyoutPanel={libraryFlyoutPanel}
            libraryDockedSide={primaryTabs.includes('library') ? 'left' : secondaryTabs.includes('library') ? 'right' : null}
            onStartLibraryDrag={(e) => startDockDrag('library', e)}
            search={globalSearch}
            onStartGrabbedContentDrag={(e) => startDockDrag('grabbed_content', e)}
            leftOccupiedWidth={leftOccupiedWidth}
            rightOccupiedWidth={rightOccupiedWidth}
          />
        </div>

        {/* Tier 2: Center Workspace (Sidebars, Canvas, and Bottom Panel) */}
        <div
          className={[
            'flex flex-1 min-h-0 relative overflow-hidden',
            'transition-opacity duration-500 ease-in-out',
            isLogoHovered && animationsEnabled ? 'opacity-0 pointer-events-none' : 'opacity-100',
          ].join(' ')}
        >
          {/* Visual Dock Drop Targets (OKLCH Dynamic Palette) */}
          <div className="navigation-workspace-shadow" aria-hidden="true" />
          <PanelDockDropZones
            isDragging={isDraggingPanel}
            draggingPanel={draggingPanel}
            hoveredZone={hoveredZone}
            cursorPos={cursorPos}
            isTabReorder={isTabReorder}
            primaryPanelContent={primaryActiveTab}
            secondaryPanelContent={secondaryActiveTab}
            bottomPanelContent={bottomPanelContent}
            primaryTabs={primaryTabs}
            secondaryTabs={secondaryTabs}
            primaryActiveTab={primaryActiveTab}
            secondaryActiveTab={secondaryActiveTab}
          />

          {/* Primary Side Panel (Tree / Grabbed Content) - Sits Above Main Content (z-50) */}
          {itemsSidebarPanel}

          {/* Center Main Stage / Detail Canvas (Full-Width Base Layer z-10) */}
          <div
            style={{
              marginLeft: `${leftOccupiedWidth}px`,
              marginRight: `${rightOccupiedWidth}px`,
              height: isBottomPinned && isBottomActive ? `calc(100% - ${bottomPanelHeight}px)` : '100%',
            }}
            className={[
              'w-full h-full flex-1 min-w-0 relative z-10',
              animationsEnabled && isHydrated ? 'transition-[margin,height] duration-500 ease-in-out' : 'transition-none',
            ].join(' ')}
          >
            <MainContent
              selectedItem={selectedItem}
              activeCollectionId={activeCollectionId}
              isBlurred={
                isPrimaryFlyoutOpen ||
                // An open tree submenu dims the canvas too -- while editing a template, only one that doesn't edit
                // the canvas (a Layout-tree node's menu changes it live, so it stays clear: lib/treeMenuDim.ts)
                treeMenuDim
              }
              onAddSubItem={openCreateItem}
              onEditItem={handleTriggerEditItem}
              onDeleteItem={handleTriggerDeleteItem}
              editingTemplate={templateEditor.isEditing ? templateEditor.activeTemplate : null}
              previewData={previewData}
              templates={templates}
              collectionNames={collectionNames}
              onDoneEditingTemplate={() => void templateEditor.saveAndClose()}
              onUpdateTemplateMeta={templateEditor.updateTemplateMetadata}
              flexLayoutConfig={templateEditor.flexLayoutConfig}
              selectedNodeId={templateEditor.selectedNodeId}
              activeContainerId={templateEditor.activeContainerId}
              onSelectNode={handleOpenProperties}
              onAddFlexContainer={handleAddContainer}
              onInsertFlexContainerSibling={templateEditor.insertFlexContainerSibling}
              onUpdateFlexContainer={templateEditor.updateFlexContainer}
              onRemoveFlexContainer={requestRemoveContainer}
              onSplitFlexContainer={templateEditor.splitFlexContainer}
              onAddFlexComponent={templateEditor.addFlexComponent}
              onUpdateFlexComponent={templateEditor.updateFlexComponent}
              onRemoveFlexComponent={templateEditor.removeFlexComponent}
              onPlaceField={handlePlaceField}
              onPlaceBuiltin={handlePlaceBuiltin}
              onResetFlexLayout={templateEditor.resetFlexLayoutToDefault}
              onApplyRecipe={templateEditor.applyRecipe}
              onOverflowChange={templateEditor.reportContainerOverflow}
              canvasMode={templateEditor.canvasMode}
              hiddenNodeIds={templateEditor.hiddenNodeIds}
              onToggleHidden={templateEditor.toggleNodeHidden}
              onToggleCanvasMode={templateEditor.toggleCanvasMode}
              canUndo={templateEditor.canUndoLayout}
              canRedo={templateEditor.canRedoLayout}
              onUndo={templateEditor.undoLayout}
              onRedo={templateEditor.redoLayout}
              isLayoutPanelOpen={isLayoutPanelOpen}
            />
          </div>

          {/* Dockable Bottom Panel */}
          <BottomPanel
            isOpen={isBottomActive}
            isPinned={isBottomPinned}
            title={
              bottomPanelContent === 'grabbed_content'
                ? 'GRABBED CONTENT'
                : 'BOTTOM PANEL'
            }
            tabLabel={
              bottomPanelContent === 'grabbed_content'
                ? 'Grabbed Content'
                : undefined
            }
            onStartTabDrag={(e) => {
              if (bottomPanelContent !== 'empty') {
                startDockDrag(bottomPanelContent, e);
              }
            }}
            onClose={() => {
              setIsBottomPanelOpen(false);
              setIsBottomPinned(false);
            }}
            onTogglePin={() => {
              setIsBottomPinned(!isBottomPinned);
              setIsBottomPanelOpen(true);
            }}
            reservedLeft={leftOccupiedWidth}
            reservedRight={rightOccupiedWidth}
            canMoveLeft={canMoveBottomLeft}
            canMoveRight={canMoveBottomRight}
            onMoveLeft={() => handleDropPanel('bottom', 'left')}
            onMoveRight={() => handleDropPanel('bottom', 'right')}
            onHandlePointerDown={(e) => startDockDrag('bottom', e)}
            onHeightChange={setBottomPanelHeight}
          >
            {bottomPanelContent !== 'empty' ? renderPanelBody(bottomPanelContent, 'bottom') : null}
          </BottomPanel>

          {/* Slots for the bars that hang on the workspace footer, centered the same way as the header's
              top slot and lifted clear of the bottom panel when it's open (pinned or not) so they never
              overlap. Stacked bottom-up: the theme colors bar (portaled in by the footer's gear) sits
              closest to the footer, the template editor's template-wide toolbar (portaled in by the
              editor) above it. */}
          <div
            className={`absolute bottom-0 -translate-x-1/2 z-[53] hover:z-[87] pointer-events-none flex flex-col-reverse items-center ${
              animationsEnabled ? 'transition-[left,bottom] duration-500 ease-in-out' : ''
            }`}
            style={{
              left: `calc(50% + ${(leftOccupiedWidth - rightOccupiedWidth) / 2}px)`,
              bottom: isBottomActive ? `${bottomPanelHeight}px` : '0px',
            }}
          >
            <div id="theme-colors-slot" />
            <div id="template-toolbar-slot-bottom" />
          </div>

          {/* Secondary Side Panel (Details / Inspector Drawer / Grabbed Content) - Sits Above Main Content (z-40) */}
          <SecondarySidePanel
            title={getPanelTitle(secondaryTabs, secondaryActiveTab, 'RIGHT SIDE PANEL')}
            {...treeHeaderProps(secondaryActiveTab)}
            tabs={secondaryTabs}
            activeTab={secondaryActiveTab}
            onTabChange={handleSecondaryTabChange}
            hasDockedContent={secondaryTabs.length > 0}
            isContentSliding={slidingState !== null && !(slidingState.incomingContent && slidingState.from === 'right' && slidingState.isMoving)}
            showSearchFilter={hasSearchFilter(secondaryActiveTab)}
            hierarchyNodeCount={hierarchyNodeCount}
            isOpen={isSecondaryActive}
            isPinned={isSecondaryPinned}
            position="right"
            onTogglePosition={secondaryTabs.length > 0 ? handleMoveSecondaryContent : undefined}
            moveTooltip={secondaryMoveTooltip}
            canMove={canMoveSecondary}
            onOpen={() => setIsSecondaryOpen(true)}
            onClose={() => {
              setIsSecondaryOpen(false);
              setIsSecondaryPinned(false);
            }}
            onTogglePin={() => {
              if (!isSecondaryPinned) {
                setIsSecondaryPinned(true);
                setIsSecondaryOpen(true);
              } else {
                setIsSecondaryPinned(false);
                setIsSecondaryOpen(true);
              }
            }}
            reservedWidth={isPrimaryActive ? primaryPanelWidth : 0}
            onWidthChange={setSecondaryPanelWidth}
            onAddNewItem={() => openCreateItem(null, null)}
            onAddNewCollection={() => openCreateCollection(null)}
            collections={allCollections}
            onHandlePointerDown={(e) => startDockDrag('secondary', e)}
            onStartTabDrag={(tab, e) => startDockDrag(tab, e)}
            isDragging={isDraggingPanel}
            reorderInfo={tabReorderInfo}
          >
            {renderPanelBody(secondaryActiveTab, 'right')}
          </SecondarySidePanel>

          {/* Smooth Sliding Content Transition Layer */}
          {slidingState && (
            <aside
              style={{
                width: `${slidingState.width}px`,
                left: slidingState.isMoving
                  ? slidingState.to === 'right'
                    ? `calc(100% - ${slidingState.width}px)`
                    : '0px'
                  : slidingState.from === 'left'
                  ? '0px'
                  : `calc(100% - ${slidingState.width}px)`,
                zIndex: 55,
              }}
              className={[
                'primary-side-panel absolute top-0 bottom-0 flex flex-col pointer-events-none shadow-2xl',
                slidingState.to === 'right' ? 'primary-side-panel-docked-right' : 'primary-side-panel-docked-left',
                animationsEnabled
                  ? 'transition-[left,transform] duration-500 ease-in-out'
                  : 'transition-none',
              ].join(' ')}
            >
              <PrimarySidePanelHeader
                title={getPanelTitle(slidingState.tabs, slidingState.activeTab, 'SIDE PANEL')}
                {...treeHeaderProps(slidingState.activeTab)}
                tabs={slidingState.tabs}
                activeTab={slidingState.activeTab}
                hasDockedContent={slidingState.tabs.length > 0}
                showSearchFilter={hasSearchFilter(slidingState.activeTab)}
                variant="sidebar"
                isPinned={slidingState.to === 'left' ? isPinned : isSecondaryPinned}
                position={slidingState.to}
                onTogglePin={() => {}}
                onClose={() => {}}
              />
              <div className={`flex-1 min-h-0 overflow-hidden ${slidingState.activeTab !== 'empty' ? 'px-2.5 pt-0 pb-3' : 'p-0'} min-w-0 primary-panel-scroll flex flex-col`}>
                {renderPanelBody(slidingState.activeTab, slidingState.to)}
              </div>
              <div
                className={`panel-bottom-topper ${
                  slidingState.tabs.length > 0 ? 'panel-bottom-topper-occupied' : 'panel-bottom-topper-empty'
                } shrink-0 select-none pointer-events-none`}
                aria-hidden="true"
              />
            </aside>
          )}

          {slidingState?.secondaryTabs && (
            <aside
              style={{
                width: `${slidingState.secondaryWidth}px`,
                left: slidingState.isMoving
                  ? slidingState.to === 'right'
                    ? '0px'
                    : `calc(100% - ${slidingState.secondaryWidth}px)`
                  : slidingState.from === 'left'
                  ? `calc(100% - ${slidingState.secondaryWidth}px)`
                  : '0px',
                zIndex: 54,
              }}
              className={[
                'secondary-side-panel absolute top-0 bottom-0 flex flex-col pointer-events-none shadow-2xl',
                slidingState.to === 'right' ? 'secondary-side-panel-left' : 'secondary-side-panel-right',
                animationsEnabled
                  ? 'transition-[left,transform] duration-500 ease-in-out'
                  : 'transition-none',
              ].join(' ')}
            >
              <PrimarySidePanelHeader
                title={getPanelTitle(slidingState.secondaryTabs, slidingState.secondaryActiveTab ?? 'empty', 'SIDE PANEL')}
                hasDockedContent={slidingState.secondaryTabs.length > 0}
                showSearchFilter={hasSearchFilter(slidingState.secondaryActiveTab)}
                variant="sidebar"
                isPinned={slidingState.to === 'right' ? isPinned : isSecondaryPinned}
                position={slidingState.to === 'right' ? 'left' : 'right'}
                {...treeHeaderProps(slidingState.secondaryActiveTab ?? 'empty')}
                tabs={slidingState.secondaryTabs}
                activeTab={slidingState.secondaryActiveTab}
                onTogglePin={() => {}}
                onClose={() => {}}
              />
              <div className={`flex-1 min-h-0 overflow-hidden ${slidingState.secondaryActiveTab !== 'empty' ? 'px-2.5 pt-0 pb-3' : 'p-0'} min-w-0 primary-panel-scroll flex flex-col`}>
                {renderPanelBody(slidingState.secondaryActiveTab ?? 'empty', slidingState.to === 'right' ? 'left' : 'right')}
              </div>
              <div
                className={`panel-bottom-topper ${
                  slidingState.secondaryTabs.length > 0 ? 'panel-bottom-topper-occupied' : 'panel-bottom-topper-empty'
                } shrink-0 select-none pointer-events-none`}
                aria-hidden="true"
              />
            </aside>
          )}
        </div>

        {/* Tier 3: Bottom Navigation Footer & Status */}
        <div className="shrink-0 relative z-[60]">
          <NavigationFooter
            activeCollectionName={activeCollection?.name}
            totalItemsCount={allItems.length}
            isPrimaryOpen={isPrimaryActive}
            onTogglePrimary={() => {
              if (isPrimaryActive) {
                setIsPrimarySidePanelOpen(false);
                setIsPinned(false);
              } else {
                setIsPrimarySidePanelOpen(true);
              }
            }}
            isBottomOpen={isBottomActive}
            onToggleBottom={() => {
              if (isBottomActive) {
                setIsBottomPanelOpen(false);
                setIsBottomPinned(false);
              } else {
                setIsBottomPanelOpen(true);
              }
            }}
            isSecondaryOpen={isSecondaryActive}
            onToggleSecondary={() => {
              if (isSecondaryActive) {
                setIsSecondaryOpen(false);
                setIsSecondaryPinned(false);
              } else {
                setIsSecondaryOpen(true);
              }
            }}
          />
        </div>
      </div>

      {/* Modals & Dialog Portals */}
      <ModalContainers
        activeModal={activeModal}
        closeModal={closeModal}
        allItems={allItems}
        collections={allCollections}
        selectedItem={selectedItem}
        setSelectedItem={setSelectedItem}
        fetchAllData={fetchAllData}
      />
      {leaveEditorPrompt && <LeaveTemplateEditorModal {...leaveEditorPrompt} />}
      {removeContainerPrompt && <DeleteContainerModal {...removeContainerPrompt} />}
      {presetDialog && templateEditor.isEditing && presetRoot && (
        <AddPresetDialog
          key={`${presetDialog.kind}-${presetDialog.containerId}`}
          kind={presetDialog.kind}
          fields={templateEditor.activeTemplate?.fields ?? []}
          targetName={contentTargetName(presetRoot, presetDialog.containerId, templateEditor.activeTemplate?.fields ?? [])}
          onAdd={(request) => {
            templateEditor.placePreset(request, presetDialog.containerId);
            closePresetDialog();
          }}
          onCancel={closePresetDialog}
        />
      )}
      {/* The template editor's status message (an error wins over a success) */}
      <StatusToast
        message={templateEditor.error ?? templateEditor.successMsg}
        kind={templateEditor.error ? 'error' : 'success'}
        onDismiss={templateEditor.clearMessages}
      />
    </div>
  );
}
