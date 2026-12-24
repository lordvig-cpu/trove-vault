'use client';

import React from 'react';
import {
  DockLeftPanelIcon,
  DockRightPanelIcon,
  PinFilledIcon,
  PinOutlineIcon,
} from '@/components/icons/PanelIcons';
import { PrimarySidebarPosition } from '@/types/layout';
import { CloseIcon } from '@/components/icons/PanelIcons';
import { HintGripIcon } from '@/components/icons/HintIcons';
import { ButtonHint } from '@/components/HoverHint';
import { LEFT_PANEL_HINT, RIGHT_PANEL_HINT } from '@/components/footerHints';
import { PIN_HINT, closeMenuHint, dockHint, moveHint, panelDragHint } from '@/components/panelHints';

interface PanelToolbarRowProps {
  hasDockedContent: boolean;
  title?: string;
  variant: 'flyout' | 'sidebar';
  isPinned?: boolean;
  position: PrimarySidebarPosition;
  onTogglePosition?: () => void;
  moveTooltip?: string;
  canMove: boolean;
  onDock?: (position: 'left' | 'right') => void;
  canDock?: (position: 'left' | 'right') => boolean;
  panelName: string;
  onTogglePin?: () => void;
  onClose: () => void;
  onHandlePointerDown?: (e: React.PointerEvent) => void;
}

/** The panel header's top row: drag grip (only while something is docked), title, and the dock/move/pin/close controls. */
export default function PanelToolbarRow({
  hasDockedContent,
  title,
  variant,
  isPinned,
  position,
  onTogglePosition,
  moveTooltip,
  canMove,
  onDock,
  canDock,
  panelName,
  onTogglePin,
  onClose,
  onHandlePointerDown,
}: PanelToolbarRowProps) {
  const contentName = title || (variant === 'sidebar' ? 'content' : 'Items');
  const moveLabel =
    variant === 'sidebar' && !hasDockedContent
      ? 'Content must be docked first'
      : moveTooltip || `Move ${contentName} to ${position === 'left' ? 'Right' : 'Left'}`;

  return (
    <div className="tree-header-toolbar flex items-center justify-between gap-1 w-full shrink-0 select-none">
      {/* Drag Grip & Title: the drag handle while something is docked */}
      <div
        onPointerDown={hasDockedContent ? onHandlePointerDown : undefined}
        className={`flex items-center gap-1.5 flex-1 min-w-0 py-0.5 ${
          hasDockedContent ? 'cursor-grab active:cursor-grabbing hover:opacity-90' : ''
        }`}
      >
        <ButtonHint
          hint={panelDragHint(panelName, variant === 'flyout')}
          disabled={!hasDockedContent}
          wrapperClassName="flex items-center gap-1.5 min-w-0"
        >
          {/* Only docked content can be dragged, so an empty panel has no grip */}
          {hasDockedContent && <HintGripIcon className="w-2 h-3 text-muted opacity-60" />}
          <span className="tree-header-title text-xs font-bold uppercase tracking-wider px-0.5 truncate">
            {title || (variant === 'sidebar' ? `${position} side panel` : 'LIBRARY')}
          </span>
        </ButtonHint>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {/* Close the sidebar with the same control used in the footer. */}
        {variant === 'sidebar' && (
          <ButtonHint hint={position === 'left' ? LEFT_PANEL_HINT : RIGHT_PANEL_HINT}>
            <button
              type="button"
              onClick={onClose}
              aria-label={position === 'left' ? 'Hide Left Side Panel' : 'Hide Right Side Panel'}
              className="p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center nav-footer-dock-btn-open"
            >
              {position === 'left' ? (
                <DockLeftPanelIcon className="w-4 h-4" isOpen={true} />
              ) : (
                <DockRightPanelIcon className="w-4 h-4" isOpen={true} />
              )}
            </button>
          </ButtonHint>
        )}

        {/* Move to Opposite Side Toggle Button */}
        {(variant === 'sidebar' || onTogglePosition) && (
          <ButtonHint hint={moveHint(position === 'left' ? 'right' : 'left', moveLabel)} wrapperClassName={`inline-flex has-[:disabled]:cursor-not-allowed ${variant === 'sidebar' && position === 'right' ? '-order-1' : ''}`}>
            <button
              type="button"
              onClick={onTogglePosition}
              disabled={variant === 'sidebar' && (!hasDockedContent || !onTogglePosition || !canMove)}
              className="primary-side-panel-position-btn group disabled:opacity-35 disabled:pointer-events-none"
              aria-label={moveLabel}
            >
              {position === 'left' ? (
                <DockRightPanelIcon className="w-3.5 h-3.5 text-tree-action-icon group-hover:text-content-strong" isOpen={true} />
              ) : (
                <DockLeftPanelIcon className="w-3.5 h-3.5 text-tree-action-icon group-hover:text-content-strong" isOpen={true} />
              )}
            </button>
          </ButtonHint>
        )}

        {/* The Library docks into either sidebar, as a tab beside what is already there; pinning belongs to the sidebars. */}
        {variant === 'flyout' && onDock && (
          <>
            {(['left', 'right'] as const).map((side) => {
              const sideName = side === 'left' ? 'Left' : 'Right';
              const hasRoom = canDock ? canDock(side) : true;
              const hint = hasRoom
                ? `Dock ${panelName} to ${sideName}`
                : `No room to dock ${panelName} on the ${side}: that panel already has 3 tabs`;
              const Icon = side === 'left' ? DockLeftPanelIcon : DockRightPanelIcon;
              return (
                <ButtonHint key={side} hint={dockHint(side, panelName, hasRoom)}>
                  <button
                    type="button"
                    onClick={() => onDock(side)}
                    disabled={!hasRoom}
                    className="primary-side-panel-position-btn group disabled:opacity-35 disabled:pointer-events-none"
                    aria-label={hint}
                  >
                    <Icon className="w-3.5 h-3.5 text-tree-action-icon group-enabled:group-hover:text-content-strong" isOpen={true} />
                  </button>
                </ButtonHint>
              );
            })}
          </>
        )}

        {/* Pin / Unpin Button */}
        {variant === 'sidebar' && (
        <ButtonHint hint={PIN_HINT}>
          <button
            type="button"
            onClick={onTogglePin}
            className="primary-side-panel-pin-btn group"
            aria-label={`${isPinned ? 'Unpin' : 'Pin'} ${position === 'left' ? 'Left' : 'Right'} Side Panel`}
          >
            {!isPinned ? (
              <PinOutlineIcon
                position={position}
                className="w-3.5 h-3.5 text-tree-action-icon group-hover:text-content-strong"
              />
            ) : (
              <PinFilledIcon
                position={position}
                className="w-3.5 h-3.5 text-tree-action-icon group-hover:text-content-strong"
              />
            )}
          </button>
        </ButtonHint>
        )}

        {/* Close Button (Flyout mode) */}
        {variant === 'flyout' && (
          <ButtonHint hint={closeMenuHint(panelName)}>
            <button
              type="button"
              onClick={onClose}
              className="primary-side-panel-pin-btn group"
              aria-label={`Close ${panelName}`}
            >
              <span className="inline-block origin-center transition-all duration-200 ease-out group-hover:scale-115 text-xs text-tree-action-icon group-hover:text-content-strong px-1 select-none">
                <CloseIcon />
              </span>
            </button>
          </ButtonHint>
        )}
      </div>
    </div>
  );
}
