import React from 'react';

/* ==========================================================================
   Panel & Dock Control Icons (Docking, Pins, Resizing, Tabs, DropZones)
   ========================================================================== */

/* Dock Panel Icons (VS Code layout controls for Left, Bottom, and Right panels) */
export const DockLeftPanelIcon = ({ className = '', isOpen }: { className?: string; isOpen: boolean }) => (
  <svg 
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <polygon
      points={isOpen ? '8,9 4,12 8,15' : '5,9 9,12 5,15'}
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

export const DockBottomPanelIcon = ({ className = '', isOpen }: { className?: string; isOpen: boolean }) => (
  <svg 
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="3" y1="15" x2="21" y2="15" />
    <polygon
      points={isOpen ? '9,16 12,20 15,16' : '9,19 12,15 15,19'}
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

export const DockRightPanelIcon = ({ className = '', isOpen }: { className?: string; isOpen: boolean }) => (
  <svg 
    className={`origin-center transition-transform duration-200 ease-out group-hover:scale-115 ${className}`} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="15" y1="3" x2="15" y2="21" />
    <polygon
      points={isOpen ? '16,9 20,12 16,15' : '19,9 15,12 19,15'}
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

/** PanelSideIcon: the dock icons above without their arrow, naming which panel this is rather than an action.
    Leads the title of an empty panel, where the drag grip would be wrong (there is nothing to drag). */
const PANEL_SIDE_LINES = {
  left: { x1: 9, y1: 3, x2: 9, y2: 21 },
  right: { x1: 15, y1: 3, x2: 15, y2: 21 },
  bottom: { x1: 3, y1: 15, x2: 21, y2: 15 },
};

export const PanelSideIcon = ({ side, className = 'w-3.5 h-3.5' }: {
  side: keyof typeof PANEL_SIDE_LINES;
  className?: string;
}) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line {...PANEL_SIDE_LINES[side]} />
  </svg>
);

/* Pin Icons */
interface PinIconProps {
  className?: string;
  position?: 'left' | 'right';
}

export const PinOutlineIcon = ({ className = 'w-4 h-4', position = 'left' }: PinIconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="transparent"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`origin-center icon-pin-outline transition-all duration-300 ease-out ${
      position === 'right' ? 'group-hover:-rotate-45' : 'group-hover:rotate-45'
    } ${className}`}
    aria-hidden="true"
  >
    <path d="M8 3H16L15 8L18 11V13H13V19L12 22L11 19V13H6V11L9 8L8 3Z" />
  </svg>
);

export const PinFilledIcon = ({ className = 'w-4 h-4', position = 'left' }: PinIconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`origin-center icon-pin-filled ${
      position === 'right' ? '-rotate-45' : 'rotate-45'
    } transition-all duration-300 ease-out group-hover:rotate-0 ${className}`}
    aria-hidden="true"
  >
    <path d="M8 3H16L15 8L18 11V13H13V19L12 22L11 19V13H6V11L9 8L8 3Z" />
  </svg>
);

/* Panel Width / Height Reset Indicators */
export const ResetWidthIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`origin-center transition-colors ${className}`}
    aria-hidden="true"
  >
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const ResetWidthRightIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`origin-center transition-colors ${className}`}
    aria-hidden="true"
  >
    <path d="M21 12a9 9 0 1 1-9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export const ResetHeightIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`origin-center transition-colors ${className}`}
    aria-hidden="true"
  >
    <path d="M12 21a9 9 0 1 0-9-9 9.75 9.75 0 0 0 2.74 6.74L8 21" />
    <path d="M3 21h5v-5" />
  </svg>
);

/* Chevrons for side and bottom panels */
export const ChevronLeftIcon = ({ className }: { className?: string }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.5" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

export const ChevronRightIcon = ({ className }: { className?: string }) => (
  <svg 
    className={className} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.5" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

/* Chevron for collapsible sections (points down; rotate 180deg for "open") */
export const ChevronDownIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

/* Trash Can Icon (used in Dock Drop Zones to remove content) */
export const TrashCanIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

/* Prohibited / Slashed NO Icon (used in Dock Drop Zones for invalid target) */
export const ProhibitedIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.366zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.366zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
      clipRule="evenodd"
    />
  </svg>
);

/* Tree Type Tab Icons (replace the Items/Collections/Templates tab labels so a long word
   can't stretch the tab strip wide enough to push the panel's expand/collapse/+ controls
   off-screen; the button's own `title` attribute still carries the name on hover). */
export const ItemsTabIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3.5 18.5 7.2 12 10.9 5.5 7.2 12 3.5Z" />
    <path d="M5.5 7.2v9.6L12 20.5v-9.6" />
    <path d="M18.5 7.2v9.6L12 20.5" />
  </svg>
);

export const CollectionsTabIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {/* top cube */}
    <path d="M12 2.8 15.1 4.6 12 6.4 8.9 4.6 12 2.8Z" />
    <path d="M8.9 4.6v4.4L12 10.8V6.4" />
    <path d="M15.1 4.6v4.4L12 10.8" />

    {/* bottom left cube */}
    <path d="M7.4 10.2 10.5 12 7.4 13.8 4.3 12 7.4 10.2Z" />
    <path d="M4.3 12v4.4l3.1 1.8v-4.4" />
    <path d="M10.5 12v4.4l-3.1 1.8" />

    {/* bottom right cube */}
    <path d="M16.6 10.2 19.7 12 16.6 13.8 13.5 12 16.6 10.2Z" />
    <path d="M13.5 12v4.4l3.1 1.8v-4.4" />
    <path d="M19.7 12v4.4l-3.1 1.8" />
  </svg>
);

/** TemplatesTabIcon: a page layout in three blocks -- a wide header over a narrow column and a wider one --
    for the Templates tab. */
export const TemplatesTabIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3.5" y="3.5" width="17" height="6" rx="1.5" />
    <rect x="3.5" y="12.5" width="5" height="8" rx="1.5" />
    <rect x="11.5" y="12.5" width="9" height="8" rx="1.5" />
  </svg>
);

/** LayoutTabIcon: three boxes (header + two footer columns) linked by connector lines, for the
    template editor's Layout tab (the container tree). */
export const LayoutTabIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="9" y="3" width="6" height="4" rx="1" />
    <rect x="3" y="17" width="6" height="4" rx="1" />
    <rect x="15" y="17" width="6" height="4" rx="1" />
    <path d="M12 7v5" />
    <path d="M6 12h12" />
    <path d="M6 12v5" />
    <path d="M18 12v5" />
  </svg>
);

/** BlueprintTabIcon: a checklist -- two ticked rows and an open one -- for the template editor's Blueprint tab
    (the template's fields, each checked once it is placed in the layout). */
export const BlueprintTabIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3.5 5.5l1.8 1.8 3.4-3.6" />
    <path d="M12 5.5h8.5" />
    <path d="M3.5 12l1.8 1.8 3.4-3.6" />
    <path d="M12 12h8.5" />
    <rect x="3.9" y="16.4" width="4.4" height="4.4" rx="1" />
    <path d="M12 18.6h6" />
  </svg>
);


/* PanelFolderTabSvg: the shape every folder tab draws (side panels, pulldowns, the bottom panel, a flyout's tabs): a
   rectangle with slightly rounded top corners (8px, like a flyout's section cards) and an open bottom, so the active
   tab opens into the panel below. Drawn in real pixels, not a stretched viewBox, so the corners stay round at any
   tab width: both rects run 8px past the bottom, where the svg clips them, which squares off the bottom corners and
   drops the outline's bottom edge. */
interface PanelFolderTabSvgProps {
  gradientId: string;
  isActive?: boolean;
  isTarget?: boolean;
  className?: string;
}

export const PanelFolderTabSvg = ({
  gradientId,
  isActive = false,
  isTarget = false,
  className = 'absolute inset-0 w-full h-full pointer-events-none',
}: PanelFolderTabSvgProps) => (
  <svg className={className} aria-hidden="true">
    <defs>
      {/* Spans the visible tab (not the taller rect), so the bottom stop lands on the tab's foot */}
      <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100%">
        <stop offset="0%" stopColor="var(--tree-tab-active-top)" className="tab-grad-top" />
        <stop offset="45%" stopColor="var(--tree-tab-active-mid)" className="tab-grad-mid" />
        <stop offset="100%" stopColor="var(--tree-tab-active-bottom)" className="tab-grad-bottom" />
      </linearGradient>
    </defs>
    <rect
      x="0"
      y="0"
      rx="8"
      className="tree-tab-svg-fill"
      style={{
        width: '100%',
        height: 'calc(100% + 8px)',
        ...(isActive || isTarget ? { fill: `url(#${gradientId})` } : {}),
      }}
    />
    {/* The outline, inset by half its width so the svg doesn't clip its outer half */}
    <rect
      x="0.75"
      y="0.75"
      rx="7.25"
      fill="none"
      strokeWidth={isTarget ? '2' : '1.5'}
      className="tree-tab-svg-stroke"
      style={{ width: 'calc(100% - 1.5px)', height: 'calc(100% + 8px)' }}
    />
  </svg>
);


/** CloseIcon: an X for dismiss/close/remove buttons (replaces the "✕" glyph). */
export const CloseIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 3l6 6M9 3l-6 6" />
  </svg>
);

/** WarningIcon: an outlined triangle with an exclamation mark, for caution headings (replaces the
    "⚠️" emoji). */
export const WarningIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M12 3L2 20h20L12 3z" />
    <path d="M12 10v5M12 17.5v.5" />
  </svg>
);
