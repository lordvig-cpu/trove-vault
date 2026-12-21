import type { HintContent } from '@/components/HoverHint';
import {
  AnimationsOffIcon,
  AnimationsOnIcon,
  AudioOffIcon,
  AudioOnIcon,
  ThemeDarkIcon,
  ThemeDefaultIcon,
  ThemeLightIcon,
} from '@/components/icons/NavigationIcons';
import { DockBottomPanelIcon, DockLeftPanelIcon, DockRightPanelIcon } from '@/components/icons/PanelIcons';
import { GearIcon } from '@/components/icons/TreeIcons';

/* Hover help for the footer's icon buttons. The text is the same whichever state a button is in (the button shows
   that itself), so a bubble popped out into a window never goes stale. */

export const ANIMATIONS_HINT: HintContent = {
  title: 'Animations',
  settings: [
    { name: 'On', icon: <AnimationsOnIcon className="w-3 h-3" />, text: 'Panels, menus and icons slide and fade as they open and close.' },
    { name: 'Off', icon: <AnimationsOffIcon className="w-3 h-3" />, text: 'Everything changes at once.' },
  ],
  notes: [{ kind: 'tip', text: <>Animations also stay off while your computer is set to reduce motion.</> }],
};

export const SOUND_HINT: HintContent = {
  title: 'Sound',
  settings: [
    { name: 'On', icon: <AudioOnIcon className="w-3 h-3" />, text: 'The introduction video plays with sound.' },
    { name: 'Off', icon: <AudioOffIcon className="w-3 h-3" />, text: 'The introduction video plays muted.' },
  ],
};

export const LEFT_PANEL_HINT: HintContent = {
  title: 'Left Side Panel',
  action: { icon: <DockLeftPanelIcon isOpen />, caption: 'Show or hide' },
  description: 'Opens or closes the panel on the left. What is docked in it stays docked.',
};

export const BOTTOM_PANEL_HINT: HintContent = {
  title: 'Bottom Panel',
  action: { icon: <DockBottomPanelIcon isOpen />, caption: 'Show or hide' },
  description: 'Opens or closes the panel along the bottom. What is docked in it stays docked.',
};

export const RIGHT_PANEL_HINT: HintContent = {
  title: 'Right Side Panel',
  action: { icon: <DockRightPanelIcon isOpen />, caption: 'Show or hide' },
  description: 'Opens or closes the panel on the right. What is docked in it stays docked.',
};

export const THEME_HINT: HintContent = {
  title: 'Theme',
  settings: [
    { name: 'Dark', icon: <ThemeDarkIcon className="w-3.5 h-3.5" />, text: <><code>Embersteel</code><br />Slate and near-black.</> },
    { name: 'Default', icon: <ThemeDefaultIcon className="w-3.5 h-3.5" />, text: <><code>Cobalt Horizon</code><br />Deep blue, with content on white.</> },
    { name: 'Light', icon: <ThemeLightIcon className="w-3.5 h-3.5" />, text: <><code>Aquaglass</code><br />Pale blue and white.</> },
  ],
  notes: [{ kind: 'use', text: <>The icon shows the theme you are in. Click to move on to the next one.</> }],
};

export const THEME_COLORS_HINT: HintContent = {
  title: 'Theme Colors',
  action: { icon: <GearIcon isActive={false} />, caption: 'Show or hide' },
  description: "Opens a bar with the current theme's five colors, to change them. Each theme keeps its own.",
};
