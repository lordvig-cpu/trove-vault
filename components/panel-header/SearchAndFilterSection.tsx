'use client';

import React, { useState, useRef } from 'react';
import { FilterIcon, SlidersHorizontalIcon, SearchGlassIcon, SearchClearIcon } from '@/components/icons/TreeIcons';
import TreeSearchMenu from '@/components/TreeSearchMenu';
import CollectionFilterTree from '@/components/CollectionFilterTree';
import { CollectionRecord } from '@/types/collection';
import { PrimarySidebarPosition } from '@/types/layout';
import { useUIPreferences } from '@/context/UIPreferencesContext';
import { BLUEPRINT_GROUPS, type BlueprintGroupId } from '@/lib/blueprintGroups';
import { HIERARCHY_FILTER_METAS, HierarchyFilterCategory } from '@/lib/hierarchyFilterMetas';
import { CloseIcon } from '@/components/icons/PanelIcons';
import { ButtonHint } from '@/components/HoverHint';
import { APPLIED_FILTERS_HINT, FILTERS_HINT } from '@/components/panelHints';
import { BlueprintGroupIcon, HierarchyCategoryIcon, FolderIcon, LayoutGridIcon } from '@/components/icons/ContentIcons';
import { DEFAULT_LIBRARY_GROUP_BY, LIBRARY_GROUP_BY_OPTIONS, isLibraryGroupBy, type LibraryGroupBy } from '@/lib/libraryTree';

interface SearchAndFilterSectionProps {
  variant: 'flyout' | 'sidebar';
  position: PrimarySidebarPosition;
  isPinned?: boolean;
  headerId: string;
  headerContainerRef: React.RefObject<HTMLDivElement | null>;
  isContent: boolean;
  isLayout: boolean;
  /** Debug marker on the search input: the tree view if set, else the active dock tab. */
  dataTreeSearchValue?: string;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  searchInputTitle: string;
  shortcutAria: string;
  filterFieldTypes: BlueprintGroupId[];
  onToggleFilterFieldType: (type: BlueprintGroupId) => void;
  onClearFieldTypeFilters: () => void;
  onSelectNoneFieldTypeFilter: () => void;
  fieldTypeCounts: Record<string, number>;
  filterHierarchyTypes: HierarchyFilterCategory[];
  onToggleFilterHierarchyType: (type: HierarchyFilterCategory) => void;
  onClearHierarchyTypeFilters: () => void;
  onSelectNoneHierarchyTypeFilter: () => void;
  hierarchyTypeCounts: Record<string, number>;
  collections: CollectionRecord[];
  /** The Library's grouping: it shows a Group by pulldown where the other tabs have their search box. */
  groupBy?: LibraryGroupBy;
  onGroupByChange?: (groupBy: LibraryGroupBy) => void;
  filterCollectionIds: number[];
  onToggleFilterCollection: (collectionId: number) => void;
  onClearCollectionFilters: () => void;
  onSelectNoneCollectionFilter: () => void;
}

/**
 * The panel header's search bar (the Blueprint and Layout tabs) or Group by pulldown (the Library, which
 * the header search finds things in), its collapsible "Filters Applied" chip list, and the filter
 * action-menu portal (group filters for the Blueprint tab, node-category filters for the Layout tab,
 * collection filters for the Library). Owns the menu's own open/closed and focus state.
 */
/** The select-all / select-none row at the top of a filter menu. Nothing excluded (an empty filter) shows as
 *  checked, because it matches everything; unchecking it selects none, and checking it again (or clicking it
 *  while indeterminate) resets to all. */
function FilterMasterRow({
  hasFilters,
  selectedCount,
  total,
  onSelectAll,
  onSelectNone,
}: {
  hasFilters: boolean;
  selectedCount: number;
  total: number;
  onSelectAll: () => void;
  onSelectNone: () => void;
}) {
  const isNoneSelected = hasFilters && selectedCount === 0;
  return (
    <div className="mx-2 px-1 py-1 flex items-center justify-between">
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={!hasFilters}
          ref={(input) => {
            if (input) input.indeterminate = hasFilters && !isNoneSelected;
          }}
          onChange={() => {
            if (hasFilters) onSelectAll();
            else onSelectNone();
          }}
          className="tree-filter-checkbox w-3.5 h-3.5 rounded cursor-pointer shrink-0"
        />
        <span className="text-[11px] font-semibold tree-filter-option-label transition-colors">
          {!hasFilters ? 'Showing All' : isNoneSelected ? 'Showing None' : 'Show All'}
        </span>
      </label>

      {hasFilters && (
        <span className="text-[10px] font-mono tree-panel-accent">
          {selectedCount}/{total}
        </span>
      )}
    </div>
  );
}

/** A filter menu's list of checkbox rows (field types, Layout categories), each with its icon and count. */
function FilterOptionList<T extends string>({
  options,
  isChecked,
  counts,
  onToggle,
  icon,
}: {
  options: { type: T; label: string }[];
  isChecked: (type: T) => boolean;
  counts: Record<string, number>;
  onToggle: (type: T) => void;
  icon: (type: T) => React.ReactNode;
}) {
  return (
    <div className="searchMenuScrollList flex flex-col gap-0.5 max-h-56 overflow-y-auto px-1">
      {options.map(({ type, label }) => {
        const checked = isChecked(type);
        return (
          <div
            key={type}
            onClick={() => onToggle(type)}
            className={`tree-filter-row flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer select-none transition ${
              checked ? 'tree-filter-row-selected' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {}} // handled by the row's onClick
                className="tree-filter-checkbox w-3.5 h-3.5 rounded cursor-pointer shrink-0"
              />
              {icon(type)}
              <span className="font-medium text-xs truncate">{label}</span>
            </div>
            <span className="text-[10px] font-mono tree-panel-muted shrink-0 ml-2">
              ({counts[type] ?? 0})
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function SearchAndFilterSection({
  variant,
  position,
  isPinned,
  headerId,
  headerContainerRef,
  isContent,
  isLayout,
  dataTreeSearchValue,
  searchQuery,
  onSearchChange,
  searchInputTitle,
  shortcutAria,
  filterFieldTypes,
  onToggleFilterFieldType,
  onClearFieldTypeFilters,
  onSelectNoneFieldTypeFilter,
  fieldTypeCounts,
  filterHierarchyTypes,
  onToggleFilterHierarchyType,
  onClearHierarchyTypeFilters,
  onSelectNoneHierarchyTypeFilter,
  hierarchyTypeCounts,
  collections,
  groupBy = DEFAULT_LIBRARY_GROUP_BY,
  onGroupByChange,
  filterCollectionIds,
  onToggleFilterCollection,
  onClearCollectionFilters,
  onSelectNoneCollectionFilter,
}: SearchAndFilterSectionProps) {
  const { animationsEnabled } = useUIPreferences();
  const isRight = position === 'right';
  const isLibrary = !isContent && !isLayout;

  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [showAppliedFilters, setShowAppliedFilters] = useState(false);
  const [menuCoords, setMenuCoords] = useState({ top: 0, left: 0 });
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchPattern = searchQuery.trim();
  const hasSearchFilter = searchPattern.length > 0;
  const hasCollectionFilters = filterCollectionIds.length > 0;
  const hasFieldTypeFilters = filterFieldTypes.length > 0;
  const hasHierarchyTypeFilters = filterHierarchyTypes.length > 0;
  const appliedFilterCount = isContent
    ? filterFieldTypes.length + (hasSearchFilter ? 1 : 0)
    : isLayout
    ? filterHierarchyTypes.length + (hasSearchFilter ? 1 : 0)
    : filterCollectionIds.length + (hasSearchFilter ? 1 : 0);
  const isFilterActive = appliedFilterCount > 0;
  const clearAllFilters = () => {
    if (isContent) {
      onClearFieldTypeFilters();
    } else if (isLayout) {
      onClearHierarchyTypeFilters();
    } else {
      onClearCollectionFilters();
    }
    onSearchChange('');
  };

  // The head card's tab-band strip has nothing to switch between here, so it shows the filtered
  // item-type count instead of tabs (see TreeSearchMenu's `subheader`).
  const advancedSearchSubheader = isContent ? (
    <>
      <span className="flex items-center gap-2 min-w-0">
        <span className="w-4 shrink-0 flex items-center justify-center"><SlidersHorizontalIcon className="w-3.5 h-3.5" /></span>
        <span className="text-xs font-medium tree-panel-primary truncate">Field Type(s):</span>
      </span>
      <span
        title={`${BLUEPRINT_GROUPS.length} field types available`}
        className="tree-filter-option px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 select-none"
      >
        {BLUEPRINT_GROUPS.length}
      </span>
    </>
  ) : isLayout ? (
    <>
      <span className="flex items-center gap-2 min-w-0">
        <span className="w-4 shrink-0 flex items-center justify-center"><SlidersHorizontalIcon className="w-3.5 h-3.5" /></span>
        <span className="text-xs font-medium tree-panel-primary truncate">Show:</span>
      </span>
      <span
        title={`${HIERARCHY_FILTER_METAS.length} kinds of item`}
        className="tree-filter-option px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 select-none"
      >
        {HIERARCHY_FILTER_METAS.length}
      </span>
    </>
  ) : (
    <>
      <span className="flex items-center gap-2 min-w-0">
        <span className="w-4 shrink-0 flex items-center justify-center"><FolderIcon className="w-3.5 h-3.5" /></span>
        <span className="text-xs font-medium tree-panel-primary truncate">Collection(s):</span>
      </span>
      <span
        title={`${collections.length} ${collections.length === 1 ? 'collection' : 'collections'}`}
        className="tree-filter-option px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 select-none"
      >
        {collections.length}
      </span>
    </>
  );

  const handleToggleAdvancedSearch = () => {
    if (!showAdvancedSearch && triggerBtnRef.current) {
      const btnRect = triggerBtnRef.current.getBoundingClientRect();
      const panelRect = headerContainerRef.current
        ? headerContainerRef.current.getBoundingClientRect()
        : btnRect;
      const isRightDocked = position === 'right' || panelRect.left > window.innerWidth / 2;
      const SEARCH_MENU_WIDTH = 280; // 17.5rem = 280px

      // Left Dock: overlap = 14px (menu left starts 14px inside panel's right border)
      // Right Dock: overlap = 11px (menu right ends 11px inside panel's left border, moved out 3px as requested)
      const calculatedLeft = isRightDocked
        ? Math.round(panelRect.left + 11 - SEARCH_MENU_WIDTH)
        : Math.round(panelRect.right - 14);

      setMenuCoords({
        top: Math.round(btnRect.top - 4),
        left: calculatedLeft,
      });
      setShowAdvancedSearch(true);
    } else {
      setShowAdvancedSearch(false);
    }
  };

  const searchPlaceholder = isContent
    ? hasFieldTypeFilters
      ? 'Search: Filtered Types'
      : 'Search: Template Fields'
    : isLayout
    ? hasHierarchyTypeFilters
      ? 'Search: Filtered Items'
      : 'Search: Layout and Content'
    : 'Search';

  // The search box and the applied-filters toggle, the same in both header layouts (left / right docked)
  const searchInput = (
    <div className={searchQuery.length > 0 ? 'tree-search-query tree-search-query-pill' : 'tree-search-query'}>
      <input
        ref={searchInputRef}
        id={`${headerId}-search`}
        type="text"
        data-tree-search={dataTreeSearchValue}
        data-search-position={isRight ? 'right' : 'left'}
        aria-keyshortcuts={shortcutAria}
        aria-label={isContent ? 'Search template fields' : 'Search layout and content'}
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        onFocus={() => setIsSearchFocused(true)}
        onBlur={() => setIsSearchFocused(false)}
        title={searchInputTitle}
        placeholder={searchPlaceholder}
        className="tree-search-query-input"
        style={searchQuery.length > 0 ? { width: `${searchQuery.length + 0.5}ch` } : undefined}
      />
      {searchQuery.length > 0 && (
        <button
          type="button"
          onClick={() => { onSearchChange(''); searchInputRef.current?.focus(); }}
          className="tree-search-query-clear"
          aria-label="Clear search term"
          title="Clear search term"
        >
          <SearchClearIcon />
        </button>
      )}
    </div>
  );

  // The Library's Group by pulldown, in the search box's place (the same shell)
  const groupBySelect = (
    <label className="tree-group-by flex items-center gap-1.5 flex-1 min-w-0">
      <span className="tree-group-by-label shrink-0">Group by:</span>
      <select
        value={groupBy}
        onChange={(e) => {
          if (isLibraryGroupBy(e.target.value)) onGroupByChange?.(e.target.value);
        }}
        className="tree-group-by-select"
        aria-label="Group the Library by"
      >
        {LIBRARY_GROUP_BY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
  // The icon at the box's outer edge: a magnifying glass for a search, a grid for Group by
  const leadIcon = isLibrary ? (
    <LayoutGridIcon className="w-3.5 h-3.5 tree-panel-muted" />
  ) : (
    <SearchGlassIcon
      className={`w-3.5 h-3.5 transition-colors duration-200 ${isSearchFocused ? 'tree-panel-primary' : 'tree-panel-muted'}`}
      isFocused={isSearchFocused}
    />
  );

  const appliedFiltersToggle = (
    <ButtonHint hint={APPLIED_FILTERS_HINT}>
      <button
        type="button"
        onClick={() => setShowAppliedFilters((prev) => !prev)}
        className={`p-0.5 rounded transition-all cursor-pointer flex items-center justify-center ${
          showAppliedFilters ? 'tree-panel-accent' : 'tree-panel-primary'
        }`}
        aria-label={showAppliedFilters ? 'Hide applied filters' : 'Show applied filters'}
        aria-expanded={showAppliedFilters}
      >
        <FilterIcon className="w-3.5 h-3.5" isActive={showAppliedFilters} />
      </button>
    </ButtonHint>
  );

  const clearFiltersFooter = isFilterActive && (
    <div className="border-t border-[var(--tree-menu-divider)] mt-0.5 pt-1.5 px-2 pb-0.5">
      <button
        type="button"
        onClick={() => {
          clearAllFilters();
          setShowAdvancedSearch(false);
        }}
        className="tree-filter-clear text-[10px] w-full font-semibold transition text-right cursor-pointer"
      >
        <CloseIcon className="inline w-2.5 h-2.5 align-baseline" /> Clear Filters
      </button>
    </div>
  );

  return (
    <>
      <div className="tree-section-heading">
        <hr aria-hidden="true" />
        <h3>{isLibrary ? 'Group and Filter' : 'Search and Filter'}</h3>
      </div>
      <div className="flex items-center gap-1.5 w-full">
        <div className={`tree-search-input tree-search-shell ${isRight ? 'tree-search-shell-right' : ''} relative flex-1 min-w-0 flex items-center ${searchQuery.length > 0 ? 'tree-search-input-active' : ''}`}>
          {isRight ? (
            <>
              {/* Advanced search sits on the left in right-docked layout */}
              <ButtonHint hint={FILTERS_HINT} wrapperClassName="flex self-stretch shrink-0">
                <button
                  ref={triggerBtnRef}
                  type="button"
                  onClick={handleToggleAdvancedSearch}
                  className="tree-search-advanced tree-search-advanced-left relative shrink-0"
                  aria-label="Advanced Search & Filters"
                  aria-expanded={showAdvancedSearch}
                  data-filter-active={isFilterActive}
                >
                  <SlidersHorizontalIcon
                    className="w-3.5 h-3.5"
                    isActive={showAdvancedSearch || isFilterActive}
                  />
                  {isFilterActive && !showAdvancedSearch && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent-secondary animate-pulse" />
                  )}
                </button>
              </ButtonHint>

              {/* Applied-filter toggle beside advanced controls */}
              {isFilterActive && <div className="shrink-0 flex items-center">{appliedFiltersToggle}</div>}

              {/* Search Query Input (or the Library's Group by) */}
              {isLibrary ? groupBySelect : searchInput}

              {/* Right Magnifying Glass (or Group by's grid) */}
              <span className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center select-none">
                {leadIcon}
              </span>
            </>
          ) : (
            <>
              {/* Left Magnifying Glass (or Group by's grid) */}
              <span className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center select-none">
                {leadIcon}
              </span>

              {isLibrary ? groupBySelect : searchInput}

              {/* Applied-filter toggle stays beside the divided advanced controls. */}
              <div className="ml-auto shrink-0 flex items-center">
                {/* Filter Funnel Toggle Icon */}
                {isFilterActive && appliedFiltersToggle}
              </div>

              {/* Advanced search sits inside the bar, after a subtle divider. */}
              <ButtonHint hint={FILTERS_HINT} wrapperClassName="flex self-stretch shrink-0">
                <button
                  ref={triggerBtnRef}
                  type="button"
                  onClick={handleToggleAdvancedSearch}
                  className="tree-search-advanced relative shrink-0"
                  aria-label="Advanced Search & Filters"
                  aria-expanded={showAdvancedSearch}
                  data-filter-active={isFilterActive}
                >
                  <SlidersHorizontalIcon
                    className="w-3.5 h-3.5"
                    isActive={showAdvancedSearch || isFilterActive}
                  />
                  {isFilterActive && !showAdvancedSearch && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent-secondary animate-pulse" />
                  )}
                </button>
              </ButtonHint>
            </>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------------
          COLLAPSIBLE FILTERS APPLIED SECTION
          ------------------------------------------------------------------ */}
      {isFilterActive && showAppliedFilters && (
        <div className={`tree-applied-filters w-full flex flex-col gap-1.5 ${animationsEnabled ? 'tree-applied-filters-enter' : ''}`}>
          <div className="tree-applied-filters-header flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold tracking-wider uppercase">
                Filters Applied
              </span>
              <span className="text-[10px] font-mono font-bold tree-panel-accent">
                ({appliedFilterCount})
              </span>
            </div>

            <button
              type="button"
              onClick={clearAllFilters}
              className="tree-applied-filters-clear text-[10px] font-medium transition-colors cursor-pointer shrink-0"
              title="Clear all search and filters"
            >
              Clear all
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 px-0.5 py-1 min-h-[36px] max-h-36 overflow-y-auto primary-panel-scroll">
            {hasSearchFilter && (
              <span
                className="group tree-filter-pill inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] select-none transition-all min-w-0 max-w-full"
                title={`Name contains "${searchPattern}"`}
              >
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="tree-filter-remove font-bold text-[10px] leading-none cursor-pointer pr-0.5 transition-colors shrink-0"
                  title="Remove search filter"
                  aria-label="Remove search filter"
                >
                  <SearchClearIcon className="w-2.5 h-2.5" />
                </button>
                <FilterIcon className="w-3.5 h-3.5 tree-filter-indicator shrink-0" />
                <span className="tree-filter-name truncate font-medium transition-colors">
                  Name contains &quot;{searchPattern}&quot;
                </span>
              </span>
            )}
            {isContent ? (
              filterFieldTypes.map((ft) => {
                const meta = BLUEPRINT_GROUPS.find((m) => m.type === ft);
                if (!meta) return null;

                return (
                  <span
                    key={ft}
                    className="group tree-filter-pill inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] select-none transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleFilterFieldType?.(ft)}
                      className="tree-filter-remove font-bold text-[10px] leading-none cursor-pointer pr-0.5 transition-colors"
                      title={`Remove filter: ${meta.label}`}
                    >
                      <CloseIcon />
                    </button>
                    <span className="text-[11px] tree-filter-indicator"><BlueprintGroupIcon type={meta.type} className="w-3 h-3" /></span>
                    <span className="tree-filter-name max-w-[110px] truncate font-medium transition-colors">
                      {meta.label}
                    </span>
                  </span>
                );
              })
            ) : isLayout ? (
              filterHierarchyTypes.map((ht) => {
                const meta = HIERARCHY_FILTER_METAS.find((m) => m.type === ht);
                if (!meta) return null;

                return (
                  <span
                    key={ht}
                    className="group tree-filter-pill inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] select-none transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleFilterHierarchyType(ht)}
                      className="tree-filter-remove font-bold text-[10px] leading-none cursor-pointer pr-0.5 transition-colors"
                      title={`Remove filter: ${meta.label}`}
                    >
                      <CloseIcon />
                    </button>
                    <span className="text-[11px] tree-filter-indicator"><HierarchyCategoryIcon type={meta.type} className="w-3 h-3" /></span>
                    <span className="tree-filter-name max-w-[110px] truncate font-medium transition-colors">
                      {meta.label}
                    </span>
                  </span>
                );
              })
            ) : (
              filterCollectionIds.map((id) => {
                const col = collections.find((c) => c.id === id);
                if (!col) return null;

                return (
                  <span
                    key={id}
                    className="group tree-filter-pill inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] select-none transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleFilterCollection(id)}
                      className="tree-filter-remove font-bold text-[10px] leading-none cursor-pointer pr-0.5 transition-colors"
                      title={`Remove filter: ${col.name}`}
                    >
                      <CloseIcon />
                    </button>
                    <span className="text-[11px] tree-filter-indicator">{col.icon || <FolderIcon className="w-3 h-3" />}</span>
                    <span className="tree-filter-name max-w-[110px] truncate font-medium transition-colors">
                      {col.name}
                    </span>
                  </span>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------
          ADVANCED SEARCH ACTION MENU PORTAL
          ------------------------------------------------------------------ */}
      <TreeSearchMenu
        isFlyout={variant === 'flyout'}
        isOpen={showAdvancedSearch}
        onClose={() => setShowAdvancedSearch(false)}
        top={menuCoords.top}
        left={menuCoords.left}
        position={position}
        isPinned={isPinned}
        triggerRef={triggerBtnRef}
        title={isContent ? 'Filter Field Types' : isLayout ? 'Filter Layout Items' : 'Filter Collections'}
        titleIcon={
          <SlidersHorizontalIcon className="w-3.5 h-3.5" isActive={true} />
        }
        subheader={advancedSearchSubheader}
      >
        {isContent ? (
          <div className="flex flex-col gap-1.5 px-1 py-1">
            {/* Nothing excluded by default -- every box starts checked (matches everything). This
                row is itself a real select-all/select-none toggle: unchecked (nothing excluded)
                flips to "select none" (a sentinel array that matches no real type, see
                selectNoneFieldTypeFilter); checked or indeterminate flips back to "select all"
                (the reset action). */}
            <FilterMasterRow
              hasFilters={hasFieldTypeFilters}
              selectedCount={BLUEPRINT_GROUPS.filter((m) => filterFieldTypes.includes(m.type)).length}
              total={BLUEPRINT_GROUPS.length}
              onSelectAll={onClearFieldTypeFilters}
              onSelectNone={onSelectNoneFieldTypeFilter}
            />

            {/* Field Types List */}
            <FilterOptionList
              options={BLUEPRINT_GROUPS}
              isChecked={(type) => !hasFieldTypeFilters || filterFieldTypes.includes(type)}
              counts={fieldTypeCounts}
              onToggle={onToggleFilterFieldType}
              icon={(type) => <BlueprintGroupIcon type={type} className="w-3.5 h-3.5" />}
            />

            {clearFiltersFooter}
          </div>
        ) : isLayout ? (
          <div className="flex flex-col gap-1.5 px-1 py-1">
            {/* Nothing excluded by default -- every box starts checked (matches everything). This
                row is itself a real select-all/select-none toggle: unchecked (nothing excluded)
                flips to "select none" (a sentinel array that matches no real category, see
                selectNoneHierarchyTypeFilter); checked or indeterminate flips back to "select
                all" (the reset action). */}
            <FilterMasterRow
              hasFilters={hasHierarchyTypeFilters}
              selectedCount={HIERARCHY_FILTER_METAS.filter((m) => filterHierarchyTypes.includes(m.type)).length}
              total={HIERARCHY_FILTER_METAS.length}
              onSelectAll={onClearHierarchyTypeFilters}
              onSelectNone={onSelectNoneHierarchyTypeFilter}
            />

            {/* Category List */}
            <FilterOptionList
              options={HIERARCHY_FILTER_METAS}
              isChecked={(type) => !hasHierarchyTypeFilters || filterHierarchyTypes.includes(type)}
              counts={hierarchyTypeCounts}
              onToggle={onToggleFilterHierarchyType}
              icon={(type) => <HierarchyCategoryIcon type={type} className="w-3.5 h-3.5" />}
            />

            {clearFiltersFooter}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 px-1 py-1">
            {/* Nothing excluded by default -- every box starts checked (matches everything). This
                row is itself a real select-all/select-none toggle: unchecked (nothing excluded)
                flips to "select none" (a sentinel id that matches no real collection); checked or
                indeterminate flips back to "select all" (the reset action). */}
            {collections.length > 0 && (
              <FilterMasterRow
                hasFilters={hasCollectionFilters}
                selectedCount={collections.filter((c) => filterCollectionIds.includes(c.id)).length}
                total={collections.length}
                onSelectAll={onClearCollectionFilters}
                onSelectNone={onSelectNoneCollectionFilter}
              />
            )}

            <CollectionFilterTree
              collections={collections}
              filterCollectionIds={filterCollectionIds}
              onToggleFilterCollection={onToggleFilterCollection}
            />

            {clearFiltersFooter}
          </div>
        )}
      </TreeSearchMenu>
    </>
  );
}
