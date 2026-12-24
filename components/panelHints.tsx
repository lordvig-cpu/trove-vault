import type { HintContent } from '@/components/HoverHint';
import { CheckIcon, PackageIcon } from '@/components/icons/GlyphIcons';
import { HintGripIcon } from '@/components/icons/HintIcons';
import {
  BlueprintTabIcon,
  CloseIcon,
  CollectionsTabIcon,
  DockLeftPanelIcon,
  DockRightPanelIcon,
  ItemsTabIcon,
  LayoutTabIcon,
  PinFilledIcon,
  PinOutlineIcon,
  TemplateIcon,
} from '@/components/icons/PanelIcons';
import {
  FilterIcon,
  FolderCollapseIcon,
  FolderExpandIcon,
  PlusIcon,
  SlidersHorizontalIcon,
} from '@/components/icons/TreeIcons';
import VisibilityEyeIcon from '@/components/VisibilityEyeIcon';

/* Hover help for the headers of the left, right and bottom panels and of the header tabs' menus. The hide buttons
   share the footer dock buttons' help (footerHints.tsx). */

type Side = 'left' | 'right';
const DOCK_ICONS = { left: <DockLeftPanelIcon isOpen />, right: <DockRightPanelIcon isOpen /> };
const SIDE_NAMES = { left: 'Left', right: 'Right' };

/** The title, the handle that drags what the panel shows. */
export function panelDragHint(name: string, isFlyout: boolean): HintContent {
  return {
    title: name,
    action: { icon: <HintGripIcon />, caption: 'Drag to move' },
    description: isFlyout
      ? 'Drag it to the left or right side of the screen to keep it open there.'
      : 'Drag it to another panel, or onto Remove to take it out of this one.',
  };
}

/** Moves a panel's content to `side`; `description` says what moves, or why nothing can. */
export const moveHint = (side: Side, description: string): HintContent => ({
  title: `Move to ${SIDE_NAMES[side]}`,
  action: { icon: DOCK_ICONS[side] },
  description: `${description}.`,
});

/** Docks a header menu into a side panel. */
export const dockHint = (side: Side, name: string, hasRoom: boolean): HintContent => ({
  title: `Dock to ${SIDE_NAMES[side]}`,
  action: { icon: DOCK_ICONS[side], caption: hasRoom ? undefined : 'No room' },
  description: hasRoom
    ? `Keeps ${name} open as a tab in the ${side} side panel, beside what is already there.`
    : `The ${side} side panel already has 3 tabs. Take one out to dock ${name} there.`,
});

export const PIN_HINT: HintContent = {
  title: 'Pin Panel',
  settings: [
    { name: 'Pinned', icon: <PinFilledIcon className="w-3 h-3" />, text: 'The workspace makes room for the panel.' },
    { name: 'Unpinned', icon: <PinOutlineIcon className="w-3 h-3" />, text: 'The panel floats over the workspace.' },
  ],
};

export const closeMenuHint = (name: string): HintContent => ({
  title: 'Close',
  action: { icon: <CloseIcon /> },
  description: `Closes the ${name} menu.`,
});

const TABS: Record<string, { title: string; icon: React.ReactNode; description: string }> = {
  items: { title: 'Items', icon: <ItemsTabIcon />, description: 'Your items, grouped by template.' },
  collections: { title: 'Collections', icon: <CollectionsTabIcon />, description: 'Your collections and the items in each one.' },
  template_editor: { title: 'Blueprint', icon: <BlueprintTabIcon />, description: 'The fields of the template you are editing.' },
  template_hierarchy: { title: 'Layout', icon: <LayoutTabIcon />, description: 'The containers and content that make up the template’s layout.' },
  grabbed_content: { title: 'Grabbed Content', icon: <PackageIcon />, description: 'Sample content for trying out docking.' },
};

/** A panel's view tab. The bottom panel only ever has one, so there is nothing to switch to. */
export function panelTabHint(tab: string, onlyDrags = false): HintContent {
  const { title, icon, description } = TABS[tab] ?? TABS.grabbed_content;
  return { title, action: { icon, caption: onlyDrags ? 'Drag to move' : 'Click to show, drag to move' }, description };
}

const addHint = (title: string, description: string): HintContent => ({
  title,
  action: { icon: <PlusIcon /> },
  description,
});
export const ADD_FIELD_HINT = addHint('Add Field', 'Pick a field type to add it to this template.');
export const ADD_TEMPLATE_HINT: HintContent = {
  title: 'New Template',
  action: { icon: <TemplateIcon /> },
  description: 'Creates an item template. It shows in the Items tree as its own group, ready for new items.',
};
export const ADD_COLLECTION_HINT = addHint('New Collection', 'Creates a collection.');
export const ADD_ITEM_HINT = addHint('New Item', 'Creates an item.');

export const ROW_EYES_HINT: HintContent = {
  title: 'Visibility Eyes',
  settings: [
    { name: 'On', icon: <VisibilityEyeIcon hidden={false} className="w-3 h-3" />, text: 'Every row shows its eye.' },
    { name: 'Off', icon: <VisibilityEyeIcon hidden className="w-3 h-3" />, text: 'A row shows its eye only while you point at it.' },
  ],
  notes: [{ kind: 'tip', text: <>A hidden element&apos;s eye always shows, as a reminder.</> }],
};

export const UNPLACED_ONLY_HINT: HintContent = {
  title: 'Not Placed Yet',
  action: { icon: <CheckIcon />, caption: 'Turn on or off' },
  description: 'Shows only the fields that are not in the layout yet.',
};

export const EXPAND_ALL_HINT: HintContent = {
  title: 'Expand or Collapse All',
  settings: [
    { name: 'Expand', icon: <FolderExpandIcon className="w-3 h-3" />, text: 'Opens every group in the list.' },
    { name: 'Collapse', icon: <FolderCollapseIcon className="w-3 h-3" />, text: 'Closes them all.' },
  ],
  notes: [{ kind: 'caution', text: <>Not available while you are searching.</> }],
};

export const FILTERS_HINT: HintContent = {
  title: 'Filters',
  action: { icon: <SlidersHorizontalIcon /> },
  description: 'Opens a menu to choose what the list shows.',
};

export const APPLIED_FILTERS_HINT: HintContent = {
  title: 'Applied Filters',
  action: { icon: <FilterIcon />, caption: 'Show or hide' },
  description: 'Lists the search and filters in use, so you can remove them one at a time.',
};
