'use client';

import React, { useId, useMemo, useState } from 'react';
import { SearchClearIcon, SearchGlassIcon } from '@/components/icons/TreeIcons';
import { FileIcon, FolderIcon } from '@/components/icons/ContentIcons';
import { searchLibrary, type GlobalSearchResult } from '@/lib/globalSearch';
import type { CollectionRecord } from '@/types/collection';
import type { ItemRecord } from '@/types/item';
import type { ItemTemplate } from '@/types/template';

/* ==========================================================================
   The header's global search: one box for items, collections and templates, with its results in a dropdown
   under it (sections from lib/globalSearch.ts) rather than in a tree. Arrow keys move through the results,
   Enter opens one, Escape clears the query (and, when it's empty, leaves the box). Focused empty, the dropdown
   says what it searches: the place for later sections such as recent searches or suggestions.
   ========================================================================== */

interface GlobalSearchProps {
  items: ItemRecord[];
  collections: CollectionRecord[];
  templates: ItemTemplate[];
  onOpenItem: (item: ItemRecord) => void;
  onOpenCollection: (collection: CollectionRecord) => void;
  onOpenTemplate: (template: ItemTemplate) => void;
  /** The box itself, for the Ctrl+K shortcut. */
  inputRef?: React.Ref<HTMLInputElement>;
}

/** The query's first occurrence in a text, marked. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const at = text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (!query.trim() || at < 0) return <>{text}</>;
  const end = at + query.trim().length;
  return (
    <>
      {text.slice(0, at)}
      <mark className="global-search-mark">{text.slice(at, end)}</mark>
      {text.slice(end)}
    </>
  );
}

export default function GlobalSearch({
  items,
  collections,
  templates,
  onOpenItem,
  onOpenCollection,
  onOpenTemplate,
  inputRef,
}: GlobalSearchProps) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const sections = useMemo(
    () => searchLibrary({ query, items, collections, templates }),
    [query, items, collections, templates]
  );
  const results = useMemo(() => sections.flatMap((section) => section.results), [sections]);
  const active = results[Math.min(activeIndex, results.length - 1)];
  const optionId = (result: GlobalSearchResult) => `${listId}-${result.key}`;

  const open = (result: GlobalSearchResult) => {
    setIsOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    if (result.kind === 'item') onOpenItem(result.item);
    else if (result.kind === 'collection') onOpenCollection(result.collection);
    else onOpenTemplate(result.template);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setIsOpen(true);
      if (results.length === 0) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (Math.min(index, results.length - 1) + step + results.length) % results.length);
    } else if (e.key === 'Enter' && active) {
      e.preventDefault();
      open(active);
    } else if (e.key === 'Escape' && query) {
      // Clears the query first; the page's own Escape (leaving the box) waits for the next press
      e.stopPropagation();
      setQuery('');
      setActiveIndex(0);
    }
  };

  const showDropdown = isOpen;

  return (
    <div
      className="global-search relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsOpen(false);
      }}
    >
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
        <SearchGlassIcon className="w-3.5 h-3.5 global-search-glass" isFocused={isOpen} />
      </span>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search the Library"
        aria-expanded={showDropdown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showDropdown && active ? optionId(active) : undefined}
        aria-keyshortcuts="Control+K Meta+K"
        placeholder="Search items, collections, templates"
        title="Search items, collections and templates [shortcut: Ctrl-K]"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        className="global-search-input"
        spellCheck={false}
        autoComplete="off"
      />
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQuery('');
            setActiveIndex(0);
          }}
          className="global-search-clear"
        >
          <SearchClearIcon className="w-3 h-3" />
        </button>
      )}
      <kbd className="global-search-kbd" aria-hidden="true">
        Ctrl K
      </kbd>

      {showDropdown && (
        <div id={listId} role="listbox" aria-label="Search results" className="global-search-dropdown">
          {!query.trim() ? (
            <p className="global-search-empty">Type to search your items, collections and templates.</p>
          ) : sections.length === 0 ? (
            <p className="global-search-empty">Nothing matches “{query.trim()}”.</p>
          ) : (
            sections.map((section) => (
              <div key={section.id} role="group" aria-label={section.title} className="global-search-section">
                <div className="global-search-section-title">
                  <span>{section.title}</span>
                  <span className="global-search-section-count">
                    {section.total > section.results.length ? `${section.results.length} of ${section.total}` : section.total}
                  </span>
                </div>
                {section.results.map((result) => {
                  const isActive = result === active;
                  return (
                    <div
                      key={result.key}
                      id={optionId(result)}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(results.indexOf(result))}
                      onClick={() => open(result)}
                      className={`global-search-option ${isActive ? 'global-search-option-active' : ''}`}
                    >
                      <span className="global-search-option-icon" aria-hidden="true">
                        {result.kind === 'collection' ? <FolderIcon className="w-3.5 h-3.5" /> : result.icon ?? <FileIcon className="w-3.5 h-3.5" />}
                      </span>
                      <span className="flex flex-col min-w-0">
                        <span className="global-search-option-title truncate">
                          <Highlighted text={result.title} query={query} />
                        </span>
                        <span className="global-search-option-detail truncate">
                          <Highlighted text={result.detail} query={query} />
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
