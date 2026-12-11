/**
 * Module-level pointer tracker shared by every physics body.
 *
 * A single window listener feeds a mutable cursor position; bodies read
 * it inside the provider's shared per-frame sync — no per-element
 * listeners, no extra rAF loops.
 */

export interface CursorState {
  x: number;
  y: number;
  /** client coords of the last move; null when the pointer left. */
  inside: boolean;
}

const state: CursorState = { x: 0, y: 0, inside: false };
let refs = 0;

function onMove(e: PointerEvent) {
  state.x = e.clientX;
  state.y = e.clientY;
  state.inside = true;
}
function onLeave() {
  state.inside = false;
}

/** Acquire the shared tracker. Returns a release function. */
export function acquireCursorTracker(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (refs === 0) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
  }
  refs++;
  return () => {
    refs--;
    if (refs <= 0) {
      refs = 0;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    }
  };
}

export function getCursor(): CursorState {
  return state;
}
