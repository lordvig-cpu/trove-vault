'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_THEME, nextTheme, normalizeTheme, ThemePreset } from '@/types/theme';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { usePointerInputFlag } from '@/hooks/usePointerInputFlag';
import {
  PrimarySidebarPosition,
  SecondarySidebarPosition,
  BottomPanelPosition,
} from '@/types/layout';

/* ==========================================================================
   1. TYPE DEFINITIONS & INTERFACES
   ========================================================================== */

/**
 * Shape of the global UI preferences context.
 * Provides application-wide state and toggle controllers to eliminate prop drilling.
 */
interface UIPreferencesContextType {
  // Animations: Controls motion accessibility and transition suppression
  animationsEnabled: boolean;
  toggleAnimations: () => void;
  setAnimationsEnabled: (val: boolean) => void;

  // Audio: Controls sound effects and ambient media audio
  isAudioEnabled: boolean;
  toggleAudio: () => void;
  setIsAudioEnabled: (val: boolean) => void;

  // Theme: Manages active color tokens and HTML root data-theme attribute
  theme: ThemePreset;
  /** Moves on to the next theme: default, light, dark, and round again. */
  cycleTheme: () => void;
  setTheme: (theme: ThemePreset) => void;

  // Primary Side Panel: Tracks docked sidebar vs unpinned flyout modal state
  isPinned: boolean;
  togglePin: () => void;
  setIsPinned: (val: boolean) => void;
  isPrimaryPinned: boolean;
  togglePrimaryPin: () => void;
  setIsPrimaryPinned: (val: boolean) => void;

  // Secondary Side Panel: Tracks docked sidebar vs collapsed state
  isSecondaryPinned: boolean;
  isBottomPinned: boolean;
  setIsBottomPinned: (val: boolean) => void;
  toggleSecondaryPin: () => void;
  setIsSecondaryPinned: (val: boolean) => void;

  // Workspace Layout Positions (VS Code-style panel docking)
  primaryPosition: PrimarySidebarPosition;
  setPrimaryPosition: (pos: PrimarySidebarPosition) => void;
  togglePrimaryPosition: () => void;

  secondaryPosition: SecondarySidebarPosition;
  setSecondaryPosition: (pos: SecondarySidebarPosition) => void;

  bottomPanelPosition: BottomPanelPosition;
  setBottomPanelPosition: (pos: BottomPanelPosition) => void;

  // Hydration Flag: Suppresses startup CSS animation flashes before storage sync
  isHydrated: boolean;
}

/* ==========================================================================
   2. CONTEXT & STORAGE KEYS
   ========================================================================== */

const UIPreferencesContext = createContext<UIPreferencesContextType | null>(null);

/**
 * Storage keys used for cross-tab synchronization and SSR-safe persistence.
 */
const STORAGE_KEYS = {
  ANIMATIONS: 'uc_animations_enabled',
  AUDIO: 'uc_audio_enabled',
  THEME: 'uc_theme_preset',
  PINNED: 'uc_primary_sidebar_pinned',
  SECONDARY_PINNED: 'uc_secondary_sidebar_pinned',
  BOTTOM_PINNED: 'uc_bottom_panel_pinned',
  PRIMARY_POSITION: 'uc_primary_sidebar_position',
  SECONDARY_POSITION: 'uc_secondary_sidebar_position',
  BOTTOM_POSITION: 'uc_bottom_panel_position',
};

/* ==========================================================================
   3. PROVIDER COMPONENT: UIPreferencesProvider
   Mounts at the root layout to provide reactive preferences across the app.
   ========================================================================== */

export function UIPreferencesProvider({ children }: { children: React.ReactNode }) {
  usePointerInputFlag();
  /* ------------------------------------------------------------------------
     3.1 PERSISTED PREFERENCES (useLocalStorage Hook)
     SSR-safe hooks that synchronize state with localStorage and window events.
     ------------------------------------------------------------------------ */
  const [animationsPreferred, setAnimationsEnabled] = useLocalStorage<boolean>(
    STORAGE_KEYS.ANIMATIONS,
    true
  );
  const reducedMotion = useReducedMotion();
  const animationsEnabled = animationsPreferred && !reducedMotion;

  const [isAudioEnabled, setIsAudioEnabled] = useLocalStorage<boolean>(
    STORAGE_KEYS.AUDIO,
    true
  );

  const [storedTheme, setThemeState] = useLocalStorage<string>(
    STORAGE_KEYS.THEME,
    DEFAULT_THEME
  );
  const theme = normalizeTheme(storedTheme);

  const [isPinned, setIsPinned] = useLocalStorage<boolean>(
    STORAGE_KEYS.PINNED,
    false
  );

  const [isSecondaryPinned, setIsSecondaryPinned] = useLocalStorage<boolean>(
    STORAGE_KEYS.SECONDARY_PINNED,
    false
  );

  const [isBottomPinned, setIsBottomPinned] = useLocalStorage<boolean>(STORAGE_KEYS.BOTTOM_PINNED, false);

  const [primaryPosition, setPrimaryPosition] = useLocalStorage<PrimarySidebarPosition>(
    STORAGE_KEYS.PRIMARY_POSITION,
    'left'
  );

  const [secondaryPosition, setSecondaryPosition] = useLocalStorage<SecondarySidebarPosition>(
    STORAGE_KEYS.SECONDARY_POSITION,
    'right'
  );

  const [bottomPanelPosition, setBottomPanelPosition] = useLocalStorage<BottomPanelPosition>(
    STORAGE_KEYS.BOTTOM_POSITION,
    'bottom'
  );

  /* ------------------------------------------------------------------------
     3.2 HYDRATION SAFETY
     Prevents layout shift or animation glitches while client state initializes.
     ------------------------------------------------------------------------ */
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Synchronize data-theme attribute on the root <html> tag for CSS token scoping
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme]);

  // Mark hydration complete on the next paint tick to allow clean initial renders
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsHydrated(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  /* ------------------------------------------------------------------------
     3.3 ACTION HANDLERS & TOGGLES
     ------------------------------------------------------------------------ */
  const toggleAnimations = () => {
    setAnimationsEnabled((prev) => !prev);
  };

  const toggleAudio = () => {
    setIsAudioEnabled((prev) => !prev);
  };

  const setTheme = (chosen: ThemePreset) => {
    setThemeState(chosen);
  };

  const cycleTheme = () => {
    setThemeState((current) => nextTheme(normalizeTheme(current)).id);
  };

  const togglePin = () => {
    setIsPinned((prev) => !prev);
  };

  const toggleSecondaryPin = () => {
    setIsSecondaryPinned((prev) => !prev);
  };

  const togglePrimaryPosition = () => {
    setPrimaryPosition((prev) => (prev === 'left' ? 'right' : 'left'));
  };

  /* ------------------------------------------------------------------------
     3.4 CONTEXT VALUE EXPORT
     ------------------------------------------------------------------------ */
  return (
    <UIPreferencesContext.Provider
      value={{
        isHydrated,
        animationsEnabled,
        toggleAnimations,
        setAnimationsEnabled,
        isAudioEnabled,
        toggleAudio,
        setIsAudioEnabled,
        theme,
        cycleTheme,
        setTheme,
        isPinned,
        togglePin,
        setIsPinned,
        isPrimaryPinned: isPinned,
        togglePrimaryPin: togglePin,
        setIsPrimaryPinned: setIsPinned,
        isSecondaryPinned,
        isBottomPinned,
        setIsBottomPinned,
        toggleSecondaryPin,
        setIsSecondaryPinned,
        primaryPosition,
        setPrimaryPosition,
        togglePrimaryPosition,
        secondaryPosition,
        setSecondaryPosition,
        bottomPanelPosition,
        setBottomPanelPosition,
      }}
    >
      {children}
    </UIPreferencesContext.Provider>
  );
}

/* ==========================================================================
   4. CONSUMER HOOK: useUIPreferences
   Quick-access hook for consuming preferences in any component tree branch.
   ========================================================================== */

export function useUIPreferences() {
  const context = useContext(UIPreferencesContext);
  if (!context) {
    throw new Error('useUIPreferences must be used within a UIPreferencesProvider');
  }
  return context;
}
