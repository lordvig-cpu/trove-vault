import type { HintContent } from '@/components/HoverHint';
import { UserIcon } from '@/components/icons/ContentIcons';
import { PackageIcon } from '@/components/icons/GlyphIcons';
import { CollectionsTabIcon, ItemsTabIcon, TemplatesTabIcon } from '@/components/icons/PanelIcons';

/* Hover help for the header bar: the panel tabs, the Grab Item pill and the account badge. */

export type HeaderTabName = 'Items' | 'Collections' | 'Templates';

const TABS: Record<HeaderTabName, { icon: React.ReactNode; holds: string }> = {
  Items: { icon: <ItemsTabIcon />, holds: 'Browse, search and add items.' },
  Collections: { icon: <CollectionsTabIcon />, holds: 'Browse your collections and the items in each one.' },
  Templates: { icon: <TemplatesTabIcon />, holds: 'Browse item templates and the items that use each one.' },
};

/** A tab's help. Clicking or dragging the tab does nothing while its panel is docked, so that version says where it is. */
export function headerTabHint(name: HeaderTabName, dockedSide: 'left' | 'right' | null): HintContent {
  const { icon, holds } = TABS[name];
  return {
    title: name,
    action: { icon, caption: dockedSide ? `Docked in the ${dockedSide} side panel` : 'Click to open, drag to dock' },
    description: dockedSide
      ? `${holds} To move it, drag it by its title in the ${dockedSide} side panel.`
      : `${holds} Drag the tab to the left or right side of the screen to keep it open there.`,
  };
}

export const GRAB_ITEM_HINT: HintContent = {
  title: 'Grab Item',
  action: { icon: <PackageIcon />, caption: 'Drag to dock' },
  description: 'Sample content for trying out docking. Drop it on the left side, right side or bottom panel.',
};

export const ACCOUNT_HINT: HintContent = {
  title: 'Account',
  action: { icon: <UserIcon />, caption: 'Not available yet' },
  description: 'Your profile and sign-in will be here once accounts are added.',
};
