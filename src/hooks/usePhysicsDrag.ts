import { useCallback, useRef } from 'react';
import { pxToWorldX, pxToWorldY } from '../physics/constants';

export interface PhysicsDragTargetApi {
  setTarget: (pos: { x: number; y: number }, physicsOverride?: { stiffness?: number; damping?: number; mass?: number }) => void;
  clearTarget: () => void;
}

export interface PhysicsDragBox {
  /** Container-space centre of the dragged element, px. */
  center: { x: number; y: number };
  width: number;
  height: number;
}

export interface PhysicsDragOptions {
  enabled?: boolean;
  /** Restrict dragging to one axis. */
  axis?: 'x' | 'y' | 'both';
  /**
   * Optional constraints rect in *container pixels* — the body centre is
   * clamped inside it while dragging.
   */
  constraints?:
    | { left: number; top: number; right: number; bottom: number }
    | React.RefObject<HTMLElement | null>;
  /** Stiffness/damping used while the pointer owns the target. */
  stiffness?: number;
  damping?: number;
  /** Called on release so layout can re-assert its target. */
  onRelease?: () => void;
  onDragStart?: (e: React.PointerEvent) => void;
  onDragEnd?: (e: React.PointerEvent) => void;
}

export interface PhysicsDragHandlers {
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
}

/**
 * usePhysicsDrag — true physical dragging.
 *
 * Instead of translating the element (what Framer Motion's `drag` does),
 * the pointer becomes a spring target for the Rapier body. While dragging,
 * the body chases the cursor with a stiff spring; on release the target is
 * cleared and the body keeps whatever velocity it had — so flicks and
 * throws work with real momentum, and the element can collide with and
 * push other bodies mid-drag.
 *
 * The grab offset (where on the element you grabbed) is preserved, so the
 * body doesn't snap its centre onto the cursor.
 */
export function usePhysicsDrag(
  controls: PhysicsDragTargetApi | null,
  elementRef: React.RefObject<HTMLElement | null>,
  options: PhysicsDragOptions = {},
  pixelsPerUnit = 100,
  measureBox?: () => PhysicsDragBox | null
): { handlers: PhysicsDragHandlers; draggingRef: React.RefObject<boolean> } {
  const {
    enabled = true,
    axis = 'both',
    constraints,
    stiffness = 900,
    damping = 45,
    onRelease,
    onDragStart,
    onDragEnd,
  } = options;

  const draggingRef = useRef(false);
  const pointerIdRef = useRef(-1);
  const grabOffsetRef = useRef({ x: 0, y: 0 });
  const ppu = pixelsPerUnit || 100;

  /** Convert a pointer event to container-px coordinates. */
  const eventToContainerPx = useCallback(
    (e: React.PointerEvent): { x: number; y: number } | null => {
      const el = elementRef.current;
      if (!el) return null;
      const parent = el.offsetParent as HTMLElement | null;
      const pr = parent ? parent.getBoundingClientRect() : { left: 0, top: 0 };
      const bl = parent ? parent.clientLeft || 0 : 0;
      const bt = parent ? parent.clientTop || 0 : 0;
      return {
        x: e.clientX - pr.left - bl,
        y: e.clientY - pr.top - bt,
      };
    },
    [elementRef]
  );

  const resolveConstraints = useCallback(() => {
    if (!constraints) return null;
    if (typeof (constraints as any).getBoundingClientRect === 'function' && 'current' in (constraints as any)) {
      const el = (constraints as React.RefObject<HTMLElement | null>).current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const parent = el.offsetParent as HTMLElement | null;
      const pr = parent ? parent.getBoundingClientRect() : { left: 0, top: 0 };
      const bl = parent ? parent.clientLeft || 0 : 0;
      const bt = parent ? parent.clientTop || 0 : 0;
      return {
        left: r.left - pr.left - bl,
        top: r.top - pr.top - bt,
        right: r.left - pr.left - bl + r.width,
        bottom: r.top - pr.top - bt + r.height,
      };
    }
    return constraints as { left: number; top: number; right: number; bottom: number };
  }, [constraints]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!controls || !enabled) return;
      if (e.button !== undefined && e.button !== 0) return;
      draggingRef.current = true;
      pointerIdRef.current = e.pointerId;

      /* record grab offset so the element doesn't centre-snap to cursor */
      const pt = eventToContainerPx(e);
      const box = measureBox?.();
      if (pt && box) {
        grabOffsetRef.current = { x: pt.x - box.center.x, y: pt.y - box.center.y };
      }

      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      onDragStart?.(e);
    },
    [controls, enabled, eventToContainerPx, measureBox, onDragStart]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!controls || !enabled || !draggingRef.current || e.pointerId !== pointerIdRef.current) return;

      const pt = eventToContainerPx(e);
      if (!pt) return;

      /* desired body-centre position = pointer - grab offset */
      const box = measureBox?.();
      let tx = axis === 'y' ? (box?.center.x ?? pt.x) : pt.x - grabOffsetRef.current.x;
      let ty = axis === 'x' ? (box?.center.y ?? pt.y) : pt.y - grabOffsetRef.current.y;

      const c = resolveConstraints();
      if (c) {
        const hw = (box?.width ?? 0) / 2;
        const hh = (box?.height ?? 0) / 2;
        tx = Math.min(Math.max(tx, c.left + hw), c.right - hw);
        ty = Math.min(Math.max(ty, c.top + hh), c.bottom - hh);
      }

      /* container px centre -> world units (y flips) */
      controls.setTarget(
        { x: pxToWorldX(tx, ppu), y: pxToWorldY(ty, ppu) },
        { stiffness, damping }
      );
    },
    [controls, enabled, axis, eventToContainerPx, measureBox, resolveConstraints, ppu, stiffness, damping]
  );

  const endDrag = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingRef.current || e.pointerId !== pointerIdRef.current) return;
      draggingRef.current = false;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      controls?.clearTarget();
      onDragEnd?.(e);
      onRelease?.();
    },
    [controls, onDragEnd, onRelease]
  );

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag },
    draggingRef,
  };
}
