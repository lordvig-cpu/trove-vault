'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FolderCollapseIcon,
  FolderExpandIcon,
  PlusIcon,
} from '@/components/icons/TreeIcons';
import {
  PanelFolderTabSvg,
  LibraryTabIcon,
  LayoutTabIcon,
  BlueprintTabIcon,
} from '@/components/icons/PanelIcons';
import { DockContent, TabReorderInfo } from '@/hooks/usePanelDockDrag';
import { useTabGapLine } from '@/hooks/useTabGapLine';
import { useTabsFit } from '@/hooks/useTabsFit';
import { PrimarySidebarPosition } from '@/types/layout';
import VisibilityEyeIcon from '@/components/VisibilityEyeIcon';
import { activeIconColor } from '@/components/editorBarStyles';
import { CheckIcon, PackageIcon } from '@/components/icons/GlyphIcons';
import { FieldTypeIcon, FolderIcon } from '@/components/icons/ContentIcons';
import { BLUEPRINT_GROUPS } from '@/lib/blueprintGroups';
import type { FieldType } from '@/types/field';
import { ButtonHint } from '@/components/HoverHint';
import {
  ADD_FIELD_HINT,
  ADD_LIBRARY_HINT,
  EXPAND_ALL_HINT,
  ROW_EYES_HINT,
  UNPLACED_ONLY_HINT,
  panelTabHint,
} from '@/components/panelHints';

/** The field types the Blueprint "+" adds, labelled as their Blueprint groups. */
const NEW_FIELD_TYPES = BLUEPRINT_GROUPS.filter((g) =>
  (['text', 'number', 'select', 'boolean', 'date'] as string[]).includes(g.type)
) as { type: FieldType; label: string }[];

interface PanelViewTabsProps {
  headerId: string;
  position: PrimarySidebarPosition;
  displayedTabs: DockContent[];
  activeTab: DockContent;
  onTabChange?: (tab: DockContent) => void;
  onStartTabDrag?: (tab: Exclude<DockContent, 'empty'>, e: React.PointerEvent) => void;
  isDragging: boolean;
  reorderInfo: TabReorderInfo | null;
  panelName: string;
  isGrabbed: boolean;
  isContent: boolean;
  isLayout: boolean;
  hierarchyNodeCount?: number;
  /** Layout only: the header eye that shows every row's visibility eye, and its toggle. */
  showAllEyes?: boolean;
  onToggleShowAllEyes?: () => void;
  /** Blueprint only: the header check that hides rows already placed in the layout, and its toggle. */
  showUnplacedOnly?: boolean;
  onToggleShowUnplacedOnly?: () => void;
  /** Blueprint: adds a field of the type picked from the "+" menu (the Library's "+" offers New Item and New Collection). */
  onAddNewField?: (type: FieldType) => void;
  onAddNewCollection?: () => void;
  onAddNewItem?: () => void;
  searchQuery: string;
  activeIsExpanded?: boolean;
  activeToggleAll?: () => void;
}

/** The panel header's view-mode paper folder tabs, section heading, and add/expand-all actions. */
/** A view tab's name and icon (none for Grabbed Content). */
function tabInfo(tab: string) {
  const tabLabel =
    tab === 'library'
      ? 'Library'
      : tab === 'template_editor'
      ? 'Blueprint'
      : tab === 'template_hierarchy'
      ? 'Layout'
      : 'Grabbed Content';
  const TabIcon =
    tab === 'library'
      ? LibraryTabIcon
      : tab === 'template_hierarchy'
      ? LayoutTabIcon
      : tab === 'template_editor'
      ? BlueprintTabIcon
      : null;
  return { tabLabel, TabIcon };
}

export default function PanelViewTabs({
  headerId,
  position,
  displayedTabs,
  activeTab,
  onTabChange,
  onStartTabDrag,
  isDragging,
  reorderInfo,
  panelName,
  isGrabbed,
  isContent,
  isLayout,
  hierarchyNodeCount,
  showAllEyes,
  onToggleShowAllEyes,
  showUnplacedOnly,
  onToggleShowUnplacedOnly,
  onAddNewField,
  onAddNewCollection,
  onAddNewItem,
  searchQuery,
  activeIsExpanded,
  activeToggleAll,
}: PanelViewTabsProps) {
  // The "+" menu (the Blueprint's field types, the Library's New Item / New Collection): drawn on the page body (the panel header clips what overflows it), under the button,
  // until a type is picked, Escape, or a click elsewhere.
  const [addFieldMenuAt, setAddFieldMenuAt] = useState<{ top: number; right: number } | null>(null);
  const addFieldButtonRef = useRef<HTMLButtonElement>(null);
  const addFieldMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!addFieldMenuAt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAddFieldMenuAt(null);
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (addFieldMenuRef.current?.contains(target) || addFieldButtonRef.current?.contains(target)) return;
      setAddFieldMenuAt(null);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [addFieldMenuAt]);
  const toggleAddFieldMenu = () => {
    if (addFieldMenuAt) return setAddFieldMenuAt(null);
    const rect = addFieldButtonRef.current?.getBoundingClientRect();
    if (rect) setAddFieldMenuAt({ top: Math.round(rect.bottom + 4), right: Math.round(window.innerWidth - rect.right) });
  };

  // Every tab shows its name while they all fit, else only the active one does (useTabsFit).
  const { setSpaceEl: setTabSpaceEl, setMeasureEl: setTabMeasureEl, fits: tabsFit } = useTabsFit();

  // The header's divider line gets a gap under the active tab (see useTabGapLine).
  const tabsRowRef = useTabGapLine([activeTab, displayedTabs.join(','), tabsFit]);

  if (displayedTabs.length === 0) return null;

  return (
    <>
      <div className="tree-section-heading">
        <hr aria-hidden="true" />
        <h3>
          {isGrabbed
            ? 'Grabbed Content'
            : isContent
            ? 'Browse Fields'
            : isLayout
            ? (hierarchyNodeCount !== undefined ? `Layout & Content (${hierarchyNodeCount})` : 'Layout & Content')
            : 'Browse Library'}
        </h3>
      </div>
      <div ref={tabsRowRef} className="flex items-end justify-between gap-1 w-full shrink-0 -mb-[1px]">
        {/* Left: View Mode Paper Folder Tabs */}
        <div
          ref={setTabSpaceEl}
          role="tablist"
          aria-label={`${panelName} views`}
          className="flex items-center relative flex-1 min-w-0"
        >
          {/* Hidden: every tab with its name, to measure whether they all fit (useTabsFit) */}
          <div ref={setTabMeasureEl} className="tree-tabs-measure" aria-hidden="true">
            {displayedTabs.map((tab, idx) => {
              const { tabLabel, TabIcon } = tabInfo(tab);
              return (
                <span key={tab} className={`tree-folder-tab ${idx > 0 ? 'ml-1' : ''}`}>
                  <span className="flex items-center gap-1.5 px-0.5">
                    {TabIcon && <TabIcon className="w-3.5 h-3.5" />}
                    <span className="tree-folder-tab-label">{tabLabel}</span>
                  </span>
                </span>
              );
            })}
          </div>
          {displayedTabs.map((tab, idx) => {
            const isTabActive = activeTab === tab;
            const { tabLabel, TabIcon } = tabInfo(tab);

            const isThisTabDragging = isDragging && reorderInfo?.draggingTab === tab && reorderInfo?.side === position;
            const isThisTabTarget = isDragging && reorderInfo?.side === position && reorderInfo?.targetIndex === idx;
            const showInsertBefore = isThisTabTarget && !reorderInfo?.isAfter;
            const showInsertAfter = isThisTabTarget && reorderInfo?.isAfter;

            return (
              <div key={tab} className="relative flex items-center">
                {showInsertBefore && (
                  <div className="tree-tab-insert-marker tree-tab-insert-marker-left" />
                )}
                <ButtonHint hint={panelTabHint(tab)}>
                  <button
                    data-tab-name={tab}
                    data-tab-index={idx}
                    data-panel-side={position}
                    type="button"
                    role="tab"
                    aria-selected={isTabActive}
                    aria-label={tabLabel}
                    onClick={() => onTabChange?.(tab)}
                    onPointerDown={(e) => {
                      if (tab !== 'empty') onStartTabDrag?.(tab, e);
                    }}
                    className={`tree-folder-tab group/tab cursor-grab active:cursor-grabbing ${idx > 0 ? 'ml-1' : ''} ${
                      isThisTabTarget
                        ? 'tree-folder-tab-reorder-target z-30'
                        : isTabActive
                        ? 'tree-folder-tab-active z-20'
                        : 'tree-folder-tab-idle z-10'
                    } ${isThisTabDragging ? 'tree-folder-tab-dragging' : ''}`}
                  >
                    <PanelFolderTabSvg
                      gradientId={`${headerId}-${tab}`}
                      isActive={isTabActive}
                      isTarget={isThisTabTarget}
                    />
                    {/* A small icon and the name while every tab fits (useTabsFit); otherwise only the active tab
                        names itself and the others are just their icon (a tab with no icon always shows its name). */}
                    <span className="relative z-10 flex items-center gap-1.5 px-0.5 select-none">
                      {TabIcon && !isTabActive && !tabsFit ? (
                        <TabIcon className="w-[17px] h-[17px]" />
                      ) : (
                        <>
                          {TabIcon && <TabIcon className="w-3.5 h-3.5" />}
                          <span className="tree-folder-tab-label">{tabLabel}</span>
                        </>
                      )}
                    </span>
                  </button>
                </ButtonHint>
                {showInsertAfter && (
                  <div className="tree-tab-insert-marker tree-tab-insert-marker-right" />
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Contextual Add Action & Folder Toggle */}
        {activeTab !== 'empty' && (
          <div className="flex items-center gap-1.5 shrink-0 pr-1 pb-1">
            {isContent ? (
              onAddNewField && (
                <div className="relative flex">
                  <ButtonHint hint={ADD_FIELD_HINT} disabled={addFieldMenuAt !== null}>
                    <button
                      ref={addFieldButtonRef}
                      type="button"
                      onClick={toggleAddFieldMenu}
                      aria-haspopup="menu"
                      aria-expanded={addFieldMenuAt !== null}
                      className="tree-tab-action-btn group"
                      aria-label="Add a field"
                    >
                      <PlusIcon className="w-2.5 h-2.5 origin-center transition-transform duration-150 ease-out group-hover:scale-110 text-tree-action-icon group-hover:text-content-strong" />
                    </button>
                  </ButtonHint>
                  {/* The field types, each added into its own Blueprint group */}
                  {addFieldMenuAt && createPortal(
                    <div
                      ref={addFieldMenuRef}
                      role="menu"
                      aria-label="Add a field"
                      style={{ position: 'fixed', top: addFieldMenuAt.top, right: addFieldMenuAt.right, zIndex: 89 }}
                      className="w-40 bg-[var(--surface-panel)] border border-[var(--primary-border-strong)] rounded-xl shadow-2xl p-1 flex flex-col gap-0.5"
                    >
                      <div className="px-2 py-1 text-[10px] font-bold text-muted uppercase tracking-wider border-b border-subtle mb-1">
                        Add Field
                      </div>
                      {NEW_FIELD_TYPES.map(({ type, label }) => (
                        <button
                          key={type}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAddFieldMenuAt(null);
                            onAddNewField(type);
                          }}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-strong hover:bg-surface-hover transition cursor-pointer text-left"
                        >
                          <FieldTypeIcon type={type} className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>,
                    document.body
                  )}
                </div>
              )
            ) : isLayout || isGrabbed ? (
              null
            ) : (
              (onAddNewItem || onAddNewCollection) && (
                <div className="relative flex">
                  <ButtonHint hint={ADD_LIBRARY_HINT} disabled={addFieldMenuAt !== null}>
                    <button
                      ref={addFieldButtonRef}
                      type="button"
                      onClick={toggleAddFieldMenu}
                      aria-haspopup="menu"
                      aria-expanded={addFieldMenuAt !== null}
                      className="tree-tab-action-btn group"
                      aria-label="Add to the Library"
                    >
                      <PlusIcon className="w-2.5 h-2.5 origin-center transition-transform duration-150 ease-out group-hover:scale-110 text-tree-action-icon group-hover:text-content-strong" />
                    </button>
                  </ButtonHint>
                  {addFieldMenuAt && createPortal(
                    <div
                      ref={addFieldMenuRef}
                      role="menu"
                      aria-label="Add to the Library"
                      style={{ position: 'fixed', top: addFieldMenuAt.top, right: addFieldMenuAt.right, zIndex: 89 }}
                      className="w-40 bg-[var(--surface-panel)] border border-[var(--primary-border-strong)] rounded-xl shadow-2xl p-1 flex flex-col gap-0.5"
                    >
                      <div className="px-2 py-1 text-[10px] font-bold text-muted uppercase tracking-wider border-b border-subtle mb-1">
                        Add
                      </div>
                      {[
                        { label: 'New Item', Icon: PackageIcon, run: onAddNewItem },
                        { label: 'New Collection', Icon: FolderIcon, run: onAddNewCollection },
                      ].map(({ label, Icon, run }) =>
                        run ? (
                          <button
                            key={label}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setAddFieldMenuAt(null);
                              run();
                            }}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-strong hover:bg-surface-hover transition cursor-pointer text-left"
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{label}</span>
                          </button>
                        ) : null
                      )}
                    </div>,
                    document.body
                  )}
                </div>
              )
            )}

            {/* Layout only: show every row's visibility eye (open eye, amber) or only on hover (slashed).
                A hidden node's own eye shows either way. Blinks when toggled, like a row's. */}
            {onToggleShowAllEyes && (
              <ButtonHint hint={ROW_EYES_HINT}>
                <button
                  type="button"
                  onClick={onToggleShowAllEyes}
                  aria-pressed={!!showAllEyes}
                  className="tree-tab-action-btn group"
                  aria-label={showAllEyes ? 'Showing every visibility eye: click to show them only on hover' : 'Show every row’s visibility eye'}
                >
                  {/* Colored here, not on the button: .tree-tab-action-btn's own color would win there. */}
                  <span
                    className={`flex ${
                      showAllEyes ? activeIconColor : 'text-tree-action-icon'
                    } group-hover:text-content-strong`}
                  >
                    <VisibilityEyeIcon hidden={!showAllEyes} className="w-3.5 h-3.5" />
                  </span>
                </button>
              </ButtonHint>
            )}

            {/* Blueprint only: hide rows already placed in the layout, leaving what is still missing */}
            {onToggleShowUnplacedOnly && (
              <ButtonHint hint={UNPLACED_ONLY_HINT}>
                <button
                  type="button"
                  onClick={onToggleShowUnplacedOnly}
                  aria-pressed={!!showUnplacedOnly}
                  className="tree-tab-action-btn group"
                  aria-label={showUnplacedOnly ? 'Showing only what is not placed yet: click to show everything' : 'Show only what is not placed in the layout yet'}
                >
                  <span className={`flex ${showUnplacedOnly ? activeIconColor : 'text-tree-action-icon'} group-hover:text-content-strong`}>
                    <CheckIcon className="w-3 h-3" />
                  </span>
                </button>
              </ButtonHint>
            )}

            {activeToggleAll && (
              <ButtonHint hint={EXPAND_ALL_HINT}>
                <button
                  type="button"
                  onClick={activeToggleAll}
                  disabled={searchQuery.trim().length > 0}
                  className="tree-tab-action-btn tree-panel-disabled group disabled:pointer-events-none"
                  aria-label={
                    searchQuery.trim().length > 0
                      ? 'Tree expansion disabled during search'
                      : activeIsExpanded
                      ? 'Collapse all'
                      : 'Expand all'
                  }
                >
                  {activeIsExpanded ? (
                    <FolderCollapseIcon className="w-3 h-3 text-tree-action-icon group-hover:text-content-strong" />
                  ) : (
                    <FolderExpandIcon className="w-3 h-3 text-tree-action-icon group-hover:text-content-strong" />
                  )}
                </button>
              </ButtonHint>
            )}
          </div>
        )}
      </div>
    </>
  );
}
