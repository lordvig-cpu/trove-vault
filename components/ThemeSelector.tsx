'use client';

import { useUIPreferences } from '@/context/UIPreferencesContext';
import { ChevronDownIcon } from '@/components/icons/PanelIcons';
import { GearIcon } from '@/components/icons/TreeIcons';
import { activeBtn } from '@/components/editorBarStyles';
import HoverHint, { BUTTON_HINT_DELAY_MS } from '@/components/HoverHint';
import { THEME_COLORS_HINT } from '@/components/footerHints';
import { THEME_OPTIONS, normalizeTheme } from '@/types/theme';

interface ThemeSelectorProps {
  /** Whether the theme's color pickers are showing. */
  colorsOpen: boolean;
  onToggleColors: () => void;
}

/**
 * Footer theme pulldown (THEME_OPTIONS in types/theme.ts) with a gear beside it
 * that shows and hides the theme's color pickers (OklchSeedControls). A native <select>: the footer
 * clips overflow, so a custom list would need a portal and its own z-index layer, and the native list
 * already follows the theme's light/dark color-scheme.
 */
export default function ThemeSelector({ colorsOpen, onToggleColors }: ThemeSelectorProps) {
  const { theme, setTheme } = useUIPreferences();
  return (
    <div className="theme-select-group">
      <span className="text-[11px] ui-muted">Theme:</span>
      <div className="relative">
        <select
          value={theme}
          onChange={(event) => setTheme(normalizeTheme(event.target.value))}
          aria-label="Color theme"
          className="theme-select"
        >
          {THEME_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="theme-select-chevron pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-2.5" />
      </div>
      <HoverHint hint={THEME_COLORS_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
        <button
          type="button"
          onClick={onToggleColors}
          aria-expanded={colorsOpen}
          aria-label={colorsOpen ? 'Hide theme colors' : 'Show theme colors'}
          className={[
            'theme-gear-btn group/gear flex items-center justify-center w-6 h-6 shrink-0',
            'rounded border border-transparent cursor-pointer transition-colors',
            colorsOpen ? `tree-gear-trigger-pinned ${activeBtn}` : 'tree-gear-trigger',
          ].join(' ')}
        >
          <GearIcon
            isActive={colorsOpen}
            className={[
              'w-[15px] h-[15px] transition-all duration-300 ease-out',
              // Open (clicked): filled amber and rotated, like a pinned tree gear.
              colorsOpen ? 'tree-gear-pinned rotate-90' : 'tree-gear-closed',
            ].join(' ')}
          />
        </button>
      </HoverHint>
    </div>
  );
}
