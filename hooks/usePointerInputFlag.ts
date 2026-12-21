'use client';

import { useEffect } from 'react';

/**
 * Marks <html> with `data-pointer-input` from a mouse / touch press until the next Tab, so globals.css can keep the
 * keyboard focus ring off buttons the user clicked. The browser's own :focus-visible isn't enough: any later key
 * press (Esc closing a menu, a shortcut) makes it treat the clicked button as keyboard-focused, which drew a second
 * outline around controls that already show a selected border. Tab is what starts keyboard navigation.
 */
export function usePointerInputFlag() {
  useEffect(() => {
    const root = document.documentElement;
    const onPointerDown = () => root.setAttribute('data-pointer-input', '');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) root.removeAttribute('data-pointer-input');
    };
    // Capture: a component that stops the event must not hide it from here
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      root.removeAttribute('data-pointer-input');
    };
  }, []);
}
