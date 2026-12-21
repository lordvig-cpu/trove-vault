'use client';

import React, { useState } from 'react';
import { 
  AnimationsOnIcon, 
  AnimationsOffIcon, 
  AudioOnIcon, 
  AudioOffIcon,
  ThemeDarkIcon,
  ThemeDefaultIcon,
  ThemeLightIcon,
} from '@/components/icons/NavigationIcons';
import { 
  DockLeftPanelIcon,
  DockBottomPanelIcon,
  DockRightPanelIcon,
} from '@/components/icons/PanelIcons';
import { useUIPreferences } from '@/context/UIPreferencesContext';
import ThemeColorsBar from '@/components/ThemeColorsBar';
import ThemeSelector from '@/components/ThemeSelector';
import HoverHint, { BUTTON_HINT_DELAY_MS } from '@/components/HoverHint';
import {
  ANIMATIONS_HINT,
  BOTTOM_PANEL_HINT,
  LEFT_PANEL_HINT,
  RIGHT_PANEL_HINT,
  SOUND_HINT,
  THEME_HINT,
} from '@/components/footerHints';
import { THEME_OPTIONS, nextTheme, type ThemeMode } from '@/types/theme';

const THEME_ICONS: Record<ThemeMode, typeof ThemeDefaultIcon> = {
  default: ThemeDefaultIcon,
  light: ThemeLightIcon,
  dark: ThemeDarkIcon,
};

/* ==========================================================================
   1. TYPE DEFINITIONS & INTERFACES
   ========================================================================== */

/**
 * Props for the NavigationFooter status bar.
 * @property activeCollectionName - Name of the currently selected collection (or undefined)
 * @property totalItemsCount - Total inventory count of records loaded across all collections
 * @property isPrimaryPinned - Boolean state tracking whether primary sidebar is pinned
 * @property onTogglePrimary - Handler toggling expansion/collapse of primary sidebar
 * @property isBottomOpen - Boolean state tracking whether bottom diagnostics drawer is open
 * @property onToggleBottom - Handler toggling expansion/collapse of bottom diagnostics drawer
 * @property isSecondaryOpen - Boolean state tracking whether secondary utility panel is open
 * @property onToggleSecondary - Handler toggling expansion/collapse of secondary utility drawer
 */
interface NavigationFooterProps {
  activeCollectionName?: string;
  totalItemsCount?: number;
  isPrimaryOpen?: boolean;
  isPrimaryPinned?: boolean;
  onTogglePrimary?: () => void;
  isBottomOpen?: boolean;
  onToggleBottom?: () => void;
  isSecondaryOpen?: boolean;
  onToggleSecondary?: () => void;
  
  // Backward-compatibility aliases
  isLeftPanelPinned?: boolean;
  onToggleLeftPanel?: () => void;
  isBottomPanelOpen?: boolean;
  onToggleBottomPanel?: () => void;
  isRightPanelOpen?: boolean;
  onToggleRightPanel?: () => void;
}

/* ==========================================================================
   2. MAIN COMPONENT: NavigationFooter
   Fixed-height (h-14) bottom status bar anchored at z-[60].
   Coordinates data metrics, operational readiness, sound/animation preferences,
   panel docking toggles, and global color theme switching.
   ========================================================================== */

export default function NavigationFooter({
  activeCollectionName,
  totalItemsCount = 0,
  isPrimaryOpen,
  isPrimaryPinned,
  onTogglePrimary,
  isBottomOpen,
  onToggleBottom,
  isSecondaryOpen,
  onToggleSecondary,
  isLeftPanelPinned,
  onToggleLeftPanel,
  isBottomPanelOpen,
  onToggleBottomPanel,
  isRightPanelOpen,
  onToggleRightPanel,
}: NavigationFooterProps) {
  /* ------------------------------------------------------------------------
     2.1 GLOBAL PREFERENCES CONTEXT
     ------------------------------------------------------------------------ */
  const {
    animationsEnabled,
    toggleAnimations,
    isAudioEnabled,
    toggleAudio,
    theme,
    cycleTheme,
  } = useUIPreferences();

  const themeButtonLabel = `Theme: ${THEME_OPTIONS.find((option) => option.id === theme)?.label}. Switch to ${nextTheme(theme).label}`;

  // The theme colors bar stays hidden until the gear beside the theme pulldown is clicked.
  const [showThemeColors, setShowThemeColors] = useState(false);

  const effectivePrimaryOpen = isPrimaryOpen ?? isPrimaryPinned ?? isLeftPanelPinned ?? false;
  const effectiveTogglePrimary = onTogglePrimary ?? onToggleLeftPanel;
  const effectiveBottomOpen = isBottomOpen ?? isBottomPanelOpen ?? false;
  const effectiveToggleBottom = onToggleBottom ?? onToggleBottomPanel;
  const effectiveSecondaryOpen = isSecondaryOpen ?? isRightPanelOpen ?? false;
  const effectiveToggleSecondary = onToggleSecondary ?? onToggleRightPanel;

  // Left vs Right icons match physical panel positions (Left is Primary, Right is Secondary)
  const isLeftDockOpen = effectivePrimaryOpen;
  const onToggleLeftDock = effectiveTogglePrimary;

  const isRightDockOpen = effectiveSecondaryOpen;
  const onToggleRightDock = effectiveToggleSecondary;

  return (
    <footer className="navigation-footer h-14 flex items-center justify-between px-4 text-xs select-none shrink-0 z-[60]">
      {/* --------------------------------------------------------------------
          2.2 LEFT: SYSTEM READINESS & ACTIVE CONTEXT
          -------------------------------------------------------------------- */}
      <div className="flex items-center gap-3 relative z-10">
        <div className="flex items-center gap-2">
          <span className="nav-footer-status-dot animate-pulse" />
          <span className="text-[11px] font-mono ui-muted">
            Status: <span className="ui-primary font-medium">Ready</span>
          </span>
        </div>

        {activeCollectionName && (
          <>
            <span className="ui-muted">|</span>
            <span className="text-[11px] ui-muted truncate max-w-[200px] sm:max-w-xs">
              Active: <span className="ui-accent font-medium">{activeCollectionName}</span>
            </span>
          </>
        )}
      </div>

      {/* --------------------------------------------------------------------
          2.3 CENTER: THEME PULLDOWN (the gear shows the theme colors bar above the workspace)
          -------------------------------------------------------------------- */}
      <div className="absolute left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
        <ThemeColorsBar visible={showThemeColors} />
        <ThemeSelector colorsOpen={showThemeColors} onToggleColors={() => setShowThemeColors((open) => !open)} />
      </div>

      {/* --------------------------------------------------------------------
          2.4 RIGHT: INVENTORY METRICS & SYSTEM TOGGLES
          -------------------------------------------------------------------- */}
      <div className="flex items-center gap-3 relative z-10">
        {/* Total Aggregated Inventory Count */}
        <span className="text-[11px] font-mono ui-muted">
          Items: <span className="ui-primary font-semibold">{totalItemsCount}</span>
        </span>

        <span className="ui-muted">|</span>

        {/* Animated UI Transitions Toggle Button */}
        <HoverHint hint={ANIMATIONS_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
          <button
            type="button"
            onClick={toggleAnimations}
            aria-label={animationsEnabled ? 'Disable UI Animations' : 'Enable UI Animations'}
            className="nav-footer-icon-btn group relative"
          >
            <AnimationsOnIcon
              className={[
                'nav-toggle-icon',
                animationsEnabled 
                  ? 'nav-toggle-icon-active' 
                  : 'nav-toggle-icon-hidden-left',
              ].join(' ')}
            />
            <AnimationsOffIcon
              className={[
                'nav-toggle-icon',
                !animationsEnabled 
                  ? 'nav-toggle-icon-active' 
                  : 'nav-toggle-icon-hidden-right',
              ].join(' ')}
            />
          </button>
        </HoverHint>

        {/* Animated Ambient Audio & Sound FX Toggle */}
        <HoverHint hint={SOUND_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={isAudioEnabled ? 'Mute Sound FX' : 'Enable Sound FX'}
            className="nav-footer-icon-btn group relative"
          >
            <AudioOnIcon
              className={[
                'nav-toggle-icon',
                isAudioEnabled 
                  ? 'nav-toggle-icon-active' 
                  : 'nav-toggle-icon-hidden-left',
              ].join(' ')}
            />
            <AudioOffIcon
              className={[
                'nav-toggle-icon',
                !isAudioEnabled 
                  ? 'nav-toggle-icon-active' 
                  : 'nav-toggle-icon-hidden-right',
              ].join(' ')}
            />
          </button>
        </HoverHint>

        <span className="text-border-subtle">|</span>

        {/* Panel Dock Controls (VS Code Style) */}
        <div className="flex items-center gap-1.5">
          {/* Toggle Left Sidebar */}
          <HoverHint hint={LEFT_PANEL_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
            <button
              type="button"
              onClick={onToggleLeftDock}
              aria-label="Toggle Left Panel"
              className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center ${
                isLeftDockOpen ? 'nav-footer-dock-btn-open' : 'nav-footer-dock-btn-closed'
              }`}
            >
              <DockLeftPanelIcon className="w-4 h-4" isOpen={isLeftDockOpen} />
            </button>
          </HoverHint>

          {/* Toggle Bottom Panel */}
          <HoverHint hint={BOTTOM_PANEL_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
            <button
              type="button"
              onClick={effectiveToggleBottom}
              aria-label={effectiveBottomOpen ? 'Hide Bottom Panel' : 'Show Bottom Panel'}
              className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center ${
                effectiveBottomOpen ? 'nav-footer-dock-btn-open' : 'nav-footer-dock-btn-closed'
              }`}
            >
              <DockBottomPanelIcon className="w-4 h-4" isOpen={effectiveBottomOpen} />
            </button>
          </HoverHint>

          {/* Toggle Right Sidebar */}
          <HoverHint hint={RIGHT_PANEL_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
            <button
              type="button"
              onClick={onToggleRightDock}
              aria-label="Toggle Right Panel"
              className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center ${
                isRightDockOpen ? 'nav-footer-dock-btn-open' : 'nav-footer-dock-btn-closed'
              }`}
            >
              <DockRightPanelIcon className="w-4 h-4" isOpen={isRightDockOpen} />
            </button>
          </HoverHint>
        </div>

        {/* Theme button: shows the current theme's icon, moves on to the next one */}
        <HoverHint hint={THEME_HINT} interactive showDelayMs={BUTTON_HINT_DELAY_MS}>
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={themeButtonLabel}
            className={[
              'nav-footer-icon-btn group relative',
              'ui-muted ui-hover-primary',
            ].join(' ')}
          >
            {THEME_OPTIONS.map(({ id, mode }) => {
              const Icon = THEME_ICONS[mode];
              return (
                <Icon
                  key={id}
                  className={`nav-theme-icon ui-hover-primary ${id === theme ? 'nav-theme-icon-active' : 'nav-theme-icon-hidden'}`}
                />
              );
            })}
          </button>
        </HoverHint>
      </div>
    </footer>
  );
}
