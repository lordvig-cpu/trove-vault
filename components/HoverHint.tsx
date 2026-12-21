'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '@/app/styles/components/TreeSubMenu.css';
import { SearchClearIcon } from '@/components/icons/TreeIcons';
import { toggleHelpWindow, useIsHelpWindowOpen } from '@/lib/helpWindows';
import { HintCautionIcon, HintGripIcon, HintPopOutIcon, HintTipIcon, HintUseIcon } from '@/components/icons/HintIcons';

const NOTE_ICONS: Record<HintNoteKind, React.ReactNode> = {
  use: <HintUseIcon />,
  tip: <HintTipIcon />,
  caution: <HintCautionIcon />,
};

const HINT_WIDTH_PX = 307; // keep in step with .hoverHint's width (19.2rem)
const GAP_PX = 14; // room for the arrow (.hoverHint[data-arrow] in TreeSubMenu.css sticks out about 11px)
const EDGE_PX = 8;
const ARROW_INSET_PX = 28; // how far the arrow sits from the bubble's corner when nothing pushes the bubble aside
const ARROW_MIN_INSET_PX = 23; // the closest it may get to a corner without running into the rounding

/** The edge of the bubble its arrow is on: the one facing the trigger. */
type ArrowEdge = 'top' | 'bottom' | 'left' | 'right';

/** Where a trigger's bubble goes, and where along its edge the arrow has to be to point at the trigger's middle. */
function placeBubble(rect: DOMRect, placement: 'below' | 'side'): { style: React.CSSProperties; arrow: ArrowEdge } {
  const withArrow = (style: React.CSSProperties, at: number) =>
    ({ ...style, '--hint-arrow-at': `${at}px` }) as React.CSSProperties;

  if (placement === 'side') {
    const middle = rect.top + rect.height / 2;
    const top = Math.max(middle - ARROW_MIN_INSET_PX, EDGE_PX);
    const at = Math.max(middle - top, ARROW_MIN_INSET_PX);
    const fitsRight = rect.right + GAP_PX + HINT_WIDTH_PX + EDGE_PX <= window.innerWidth;
    return fitsRight
      ? { style: withArrow({ left: rect.right + GAP_PX, top }, at), arrow: 'left' }
      : { style: withArrow({ left: Math.max(rect.left - GAP_PX - HINT_WIDTH_PX, EDGE_PX), top }, at), arrow: 'right' };
  }

  const middle = rect.left + rect.width / 2;
  const left = Math.min(
    Math.max(middle - (HINT_WIDTH_PX - ARROW_INSET_PX), EDGE_PX),
    Math.max(window.innerWidth - HINT_WIDTH_PX - EDGE_PX, EDGE_PX)
  );
  const at = Math.min(Math.max(middle - left, ARROW_MIN_INSET_PX), HINT_WIDTH_PX - ARROW_MIN_INSET_PX);
  return rect.bottom > window.innerHeight * 0.7
    ? { style: withArrow({ left, bottom: window.innerHeight - rect.top + GAP_PX }, at), arrow: 'bottom' }
    : { style: withArrow({ left, top: rect.bottom + GAP_PX }, at), arrow: 'top' };
}

/**
 * Inside a note: a reference to a control the user can see, shown as a miniature of its button
 * (the same icon in a small outlined chip) followed by its name in the setting color, so nobody has
 * to guess which button "Link sides" or "Fill" means.
 */
export function HintRef({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="hintRef">
      <span className="hintRefIcon">{icon}</span>
      <strong>{children}</strong>
    </span>
  );
}

/** One option a control offers: shown bold, then what it does. */
export interface HintSetting {
  name: string;
  /** The control's own icon, shown in a mini button chip before the name (see HintRef). */
  icon?: React.ReactNode;
  text: React.ReactNode;
}

/** What kind of note a point is; each kind has its own icon in the bubble. */
export type HintNoteKind = 'use' | 'tip' | 'caution';

/** Notes always read in the same order in every bubble -- how to use it, then tips, then cautions --
 *  whatever order they were written in (the sort is stable, so points of one kind keep theirs). */
const NOTE_ORDER: Record<HintNoteKind, number> = { use: 0, tip: 1, caution: 2 };
const sortNotes = (notes: HintNote[]) => [...notes].sort((a, b) => NOTE_ORDER[a.kind] - NOTE_ORDER[b.kind]);

/** One point in a bubble's Notes: how to use the control, a helpful tip, or a caution. */
export interface HintNote {
  kind: HintNoteKind;
  text: React.ReactNode;
}

/**
 * What a help bubble says. Every bubble has the same shape: a title bar (with the `?` at the
 * right), then an optional "Settings" section (one line per option) and an optional "Notes"
 * section (a list of typed points, each with its own icon). Inside `text` / `notes`: wrap a setting or property name in <strong> (bold light blue, like
 * the Settings names), a component being referred to (the Body) in <em> (bold italic amber), and a
 * literal value (100%, px, Row) in <code> (bold white).
 */
export interface HintContent {
  title: string;
  /** For an action's help: a row like the action buttons' -- its icon on the tinted tile, its name in the action
      blue and a short caption beside it (red for a destructive one) -- above the description. */
  action?: { icon: React.ReactNode; caption?: string; danger?: boolean };
  /** A line or two of what it does, under the title (and under the action row, if there is one), before any
      sections. */
  description?: React.ReactNode;
  settings?: HintSetting[];
  notes?: HintNote[];
}

/**
 * The help bubble itself: the exact same split head/body shell a headless TreeSubMenu (Item:
 * Actions etc.) renders -- menuShellSplit / menuShell.menuShellHead / menuShell.menuShellBody, with
 * the same empty (no real tabs) .menuTabs divider band -- so the title bar is never a second,
 * hand-tuned definition of the same look; it's the same CSS, picked up automatically. See the
 * .hoverHint rules in TreeSubMenu.css for what's added on top (a fixed width, no height cap) to
 * make that shell work as a bubble instead of a menu.
 *
 * As a hover bubble it belongs to its `?` and goes away when the pointer leaves it; its title bar's
 * pop-out button turns it into a window ("asWindow"): the pop-out button is replaced by a close
 * button, grab dots appear on the left, and it can be dragged by its title bar and stays until
 * closed. `HoverHint` renders the bubble; `HelpWindowHost` renders the window.
 */
export function HintBubble({
  hint,
  id,
  role,
  asWindow = false,
  arrow,
  style,
  bubbleRef,
  onPopOut,
  onClose,
  onTitlePointerDown,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
}: {
  hint: HintContent;
  id?: string;
  role?: string;
  /** Rendered by HelpWindowHost (own layer, survives its `?`) rather than as a hover bubble. */
  asWindow?: boolean;
  /** Hover bubble only: the edge its speech-bubble arrow is on (`--hint-arrow-at` in `style` says how far along). */
  arrow?: ArrowEdge;
  style?: React.CSSProperties;
  bubbleRef?: React.Ref<HTMLDivElement>;
  /** Hover bubble only: turns the bubble into a window. */
  onPopOut?: () => void;
  /** Window only: closes it. */
  onClose?: () => void;
  /** Window only: starts a drag from the title bar. */
  onTitlePointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  return (
    <div
      id={id}
      ref={bubbleRef}
      role={role}
      className={`menuShellSplit hoverHint${asWindow ? ' hoverHintWindow' : ''}`}
      data-arrow={arrow}
      style={style}
      onPointerDown={onPointerDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      // Clicking inside must not pull focus off the `?` that opened this (its blur would close it).
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="menuShell menuShellHead">
        <div className="innerContent">
          <div className="headerPill" onPointerDown={asWindow ? onTitlePointerDown : undefined}>
            <span className="hintTitleGroup">
              {asWindow && <HintGripIcon className="w-3 h-4 hintGrip" />}
              <span className="headerTitle">{hint.title}</span>
            </span>
            <span className="headerIcon">
              {asWindow ? (
                <button type="button" className="hintHeaderBtn" onClick={onClose} aria-label={`Close ${hint.title} help`} title="Close">
                  <SearchClearIcon className="w-4 h-4" />
                </button>
              ) : (
                <button type="button" className="hintHeaderBtn" onClick={onPopOut} aria-label={`Pop ${hint.title} help out into a window`} title="Pop out into a window you can move and keep open">
                  <HintPopOutIcon />
                </button>
              )}
            </span>
          </div>
          <div className="menuSubheader">
            <div className="menuTabs" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="menuShell menuShellBody">
        <div className="innerContent">
          <div className="childrenContainer">
            {hint.action && (
              <div className="hoverHintAction">
                <span className={hint.action.danger ? 'actionMenuDangerIcon' : 'actionMenuItemIcon'}>{hint.action.icon}</span>
                <span className="flex flex-col leading-tight min-w-0">
                  <span className={hint.action.danger ? 'actionMenuDangerLabel' : 'actionMenuItemLabel'}>{hint.title}</span>
                  {hint.action.caption && (
                    <span className={hint.action.danger ? 'actionMenuDangerSubtext' : 'actionMenuItemSubtext'}>{hint.action.caption}</span>
                  )}
                </span>
              </div>
            )}
            {hint.description && <p className="hoverHintDescription">{hint.description}</p>}
            {hint.settings && hint.settings.length > 0 && (
              <>
                <div className="properties-section-heading">
                  <hr aria-hidden="true" />
                  <h3>Settings</h3>
                </div>
                <dl className="hoverHintList">
                  {hint.settings.map((setting) => (
                    <React.Fragment key={setting.name}>
                      <dt>
                        {setting.icon ? (
                          <span className="hintRef">
                            <span className="hintRefIcon">{setting.icon}</span>
                            {setting.name}
                          </span>
                        ) : (
                          setting.name
                        )}
                      </dt>
                      <dd>{setting.text}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </>
            )}
            {hint.notes && (
              <>
                <div className="properties-section-heading">
                  <hr aria-hidden="true" />
                  <h3>Notes</h3>
                </div>
                <ul className="hoverHintNotes">
                  {sortNotes(hint.notes).map((note, i) => (
                    <li key={i} className={`hoverHintNote hoverHintNote-${note.kind}`}>
                      <span className="hoverHintNoteIcon">{NOTE_ICONS[note.kind]}</span>
                      <span>{note.text}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** `showDelayMs` for a button's help: how long the pointer rests on it before the bubble opens, so sweeping across a
    row of buttons stays quiet. */
export const BUTTON_HINT_DELAY_MS = 500;
const HIDE_DELAY_MS = 150; // long enough to cross the small gap between a `?` and its bubble

/**
 * A small help popup for an inline icon (the `?` beside a label) or a button, for help too long for
 * a native tooltip. Styled like the tree action menus (`.hoverHint` in TreeSubMenu.css) and portaled
 * to the body so it isn't clipped by a scrolling flyout. Opens on hover or keyboard focus; below the
 * trigger (above it when the trigger is low on the screen), extending to its left, with an arrow on the
 * facing edge that points at the trigger wherever the bubble ends up. It stays open while
 * the pointer is over the `?` or the bubble and closes once it leaves both.
 *
 * Its title bar's pop-out button turns it into a draggable, closable
 * window that stays open (see lib/helpWindows.ts and HelpWindowHost), so help can sit beside the
 * controls it describes. Enter / Space on a focused `?` does the same from the keyboard.
 */
export default function HoverHint({
  hint,
  children,
  interactive = false,
  showDelayMs = 0,
  placement = 'below',
  wrapperClassName,
  hideOnPress = false,
  disabled = false,
}: {
  hint: HintContent;
  children: React.ReactNode;
  /** The child is itself a focusable control (a button): don't add a second tab stop. */
  interactive?: boolean;
  /** Open only once the pointer has rested on the trigger this long (a row of them, swept across, then doesn't
      set off a burst of bubbles). Keyboard focus still opens it at once. */
  showDelayMs?: number;
  /** Where the bubble opens: below the trigger (above when it is low on the screen), or beside it (to its right, or
      its left when there's no room) for a trigger in a list, so the bubble doesn't cover the items under it. */
  placement?: 'below' | 'side';
  /** The trigger wrapper's classes, in place of its inline-flex (e.g. to fill a list row's width). */
  wrapperClassName?: string;
  /** Pressing the trigger closes the bubble until the pointer comes back: for one that opens something where the
      bubble is, or that can be dragged. */
  hideOnPress?: boolean;
  /** No bubble for now (e.g. what the trigger opens is already open where the bubble would go). */
  disabled?: boolean;
}) {
  const id = useId();
  const [rect, setRect] = useState<DOMRect | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const showTimer = useRef<number | undefined>(undefined);
  const pointerInside = useRef(false); // over the `?` or its bubble
  const isWindowOpen = useIsHelpWindowOpen(hint.title);

  const show = (el: HTMLElement) => setRect(el.getBoundingClientRect());
  const hide = () => setRect(null);
  const cancelHide = () => window.clearTimeout(hideTimer.current);
  const cancelShow = () => window.clearTimeout(showTimer.current);
  const hideSoon = () => {
    cancelHide();
    hideTimer.current = window.setTimeout(() => {
      if (!pointerInside.current) hide();
    }, HIDE_DELAY_MS);
  };
  useEffect(
    () => () => {
      cancelHide();
      cancelShow();
    },
    []
  );

  const enter = () => {
    pointerInside.current = true;
    cancelHide();
  };
  const leave = () => {
    pointerInside.current = false;
    cancelShow();
    hideSoon();
  };

  // Pop out: the bubble becomes a window exactly where it is showing now, so it appears to stay put.
  const popOut = () => {
    if (!rect) return;
    const shown = bubbleRef.current?.getBoundingClientRect();
    toggleHelpWindow(hint, {
      left: shown?.left ?? rect.left,
      top: shown?.top ?? rect.bottom + GAP_PX,
    });
    hide();
  };

  const placed = rect && !isWindowOpen && !disabled ? placeBubble(rect, placement) : null;

  return (
    <>
      <span
        tabIndex={interactive ? undefined : 0}
        aria-describedby={placed ? id : undefined}
        // Capture: a drag handle stops the event from bubbling
        onPointerDownCapture={
          hideOnPress
            ? () => {
                cancelShow();
                hide();
              }
            : undefined
        }
        onMouseEnter={(e) => {
          if (e.buttons) return; // something is being dragged past
          enter();
          const el = e.currentTarget;
          if (showDelayMs > 0) {
            cancelShow();
            showTimer.current = window.setTimeout(() => show(el), showDelayMs);
          } else {
            show(el);
          }
        }}
        onMouseLeave={leave}
        onFocus={(e) => {
          // A click focuses a button too; only keyboard focus opens its help at once
          if (interactive && !e.target.matches(':focus-visible')) return;
          cancelHide();
          show(e.currentTarget);
        }}
        onBlur={hideSoon}
        onKeyDown={(e) => {
          if (hideOnPress && (e.key === 'Enter' || e.key === ' ')) hide();
          if (!interactive && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            popOut();
          }
        }}
        className={wrapperClassName ?? (interactive ? 'inline-flex' : 'inline-flex cursor-help')}
      >
        {children}
      </span>
      {placed &&
        createPortal(
          <HintBubble
            hint={hint}
            id={id}
            role="tooltip"
            style={placed.style}
            arrow={placed.arrow}
            bubbleRef={bubbleRef}
            onPopOut={popOut}
            onMouseEnter={enter}
            onMouseLeave={leave}
          />,
          document.body
        )}
    </>
  );
}

/**
 * Help for a button: HoverHint with what every button in a panel header wants -- the button's own tab stop, the rest
 * before it opens, and closing when pressed. A disabled button should be `disabled:pointer-events-none`, so the
 * pointer reaches the wrapper and its help can say why it is unavailable; the wrapper shows the cursor for it.
 */
export function ButtonHint({
  hint,
  children,
  wrapperClassName = 'inline-flex has-[:disabled]:cursor-not-allowed',
  disabled,
}: {
  hint: HintContent;
  children: React.ReactNode;
  wrapperClassName?: string;
  disabled?: boolean;
}) {
  return (
    <HoverHint
      hint={hint}
      interactive
      showDelayMs={BUTTON_HINT_DELAY_MS}
      hideOnPress
      wrapperClassName={wrapperClassName}
      disabled={disabled}
    >
      {children}
    </HoverHint>
  );
}
