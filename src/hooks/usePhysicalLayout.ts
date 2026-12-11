import { useLayoutEffect, useRef, useCallback, useEffect } from 'react';
import { useSpring, MotionValue } from 'framer-motion';
import { useVibeTheme, registerLayoutSnapshot, peekLayoutSnapshot, LayoutSnapshot } from '../context/VibeContext';
import { RigidBody } from '@dimforge/rapier2d';
import { VibeTransition, VibePhysics } from '../types';
import { calcSpringPhysics } from '../utils/spring';
import { PIXELS_PER_UNIT, pxToWorldX, pxToWorldY } from '../physics/constants';
import { measureContainerBox } from '../physics/useBody';

export interface PhysicalLayoutOptions {
  body: RigidBody | null;
  setTarget: (pos: { x?: number; y?: number }, physicsOverride?: Partial<VibePhysics>) => void;
  clearTarget?: () => void;
  layout?: boolean | 'position' | 'physics';
  layoutId?: string;
  transition?: VibeTransition;
  /** The visible element (used for FLIP measurement in motion mode). */
  elementRef: React.RefObject<HTMLElement | null>;
  /** In-flow proxy element that preserves the layout slot (physics mode). */
  placeholderRef: React.RefObject<HTMLElement | null>;
  /** True when the element is rendered as a physics body. */
  physicsMode: boolean;
  /** Shared "someone is dragging" flag — layout must not fight the pointer. */
  draggingRef?: React.RefObject<boolean>;
  /** False while the element is exiting — layout sync must stand down. */
  isPresent?: boolean;
  pixelsPerUnit?: number;
}

/**
 * usePhysicalLayout — the Impulse-FLIP engine.
 *
 * Two operating modes:
 *
 * 1. physicsMode (`layout="physics"` + live body):
 *    The element is absolutely positioned and driven by its Rapier body.
 *    A hidden in-flow placeholder preserves its layout slot. Whenever the
 *    placeholder's cell moves (reorder, resize, sibling changes), we read
 *    its container-space centre and hand it to `setTarget` — the spring
 *    force pulls the body, and neighbouring bodies physically collide and
 *    shove each other aside. THAT is Impulse-FLIP: layout changes become
 *    forces, not tweens.
 *
 * 2. motionMode (`layout` truthy, no body):
 *    Classic FLIP — measure first/last rects and spring an x/y offset back
 *    to zero. Used as the graceful fallback and for `layout`/`layoutId`
 *    without physics.
 */
export function usePhysicalLayout(options: PhysicalLayoutOptions) {
  const {
    body,
    setTarget,
    clearTarget,
    layout,
    layoutId,
    transition,
    elementRef,
    placeholderRef,
    physicsMode,
    draggingRef,
    isPresent = true,
    pixelsPerUnit = PIXELS_PER_UNIT,
  } = options;

  const { vibe, registerLayout } = useVibeTheme();
  const ppu = pixelsPerUnit || PIXELS_PER_UNIT;

  const activePhysics = calcSpringPhysics({
    ...vibe.physics,
    ...transition,
  });

  /* ---------- motion-mode FLIP springs ---------- */
  const flipX = useSpring(0, activePhysics);
  const flipY = useSpring(0, activePhysics);

  /* ---------- shared bookkeeping ---------- */
  const prevRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const lastSnapshotRef = useRef<LayoutSnapshot | null>(null);
  const bodyRef = useRef<RigidBody | null>(body);
  bodyRef.current = body;

  /**
   * Current layout target in container px (centre of the placeholder cell).
   * Exposed so animate/drag logic can compose with it.
   */
  const layoutTargetRef = useRef<{ x: number; y: number } | null>(null);

  const snapshotLayout = useCallback((): LayoutSnapshot | null => {
    const el = physicsMode ? placeholderRef.current : elementRef.current;
    const rb = bodyRef.current;
    if (!el) return null;

    let box;
    try {
      box = measureContainerBox(el);
    } catch {
      return null;
    }
    if (box.width <= 0 || box.height <= 0) return null;

    const snap: LayoutSnapshot = {
      x: box.x + box.width / 2,
      y: box.y + box.height / 2,
      width: box.width,
      height: box.height,
    };
    if (rb) {
      const v = rb.linvel();
      snap.vx = v.x;
      snap.vy = v.y;
      snap.w = rb.angvel();
    }
    return snap;
  }, [physicsMode, placeholderRef, elementRef]);

  const persistSnapshot = useCallback(() => {
    if (!layoutId) return;
    const snap = snapshotLayout() ?? lastSnapshotRef.current;
    if (snap) {
      lastSnapshotRef.current = snap;
      registerLayout(layoutId, snap);
      registerLayoutSnapshot(layoutId, snap);
    }
  }, [layoutId, snapshotLayout, registerLayout]);

  /* ---------- physics-mode: placeholder -> body target ---------- */

  const syncPhysicsTarget = useCallback(() => {
    const ph = placeholderRef.current;
    if (!ph || !setTarget) return;

    let box;
    try {
      box = measureContainerBox(ph);
    } catch {
      return;
    }
    if (box.width <= 0 || box.height <= 0) return;

    /* container px centre -> world units (y flips) */
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    layoutTargetRef.current = { x: cx, y: cy };

    const override =
      activePhysics.stiffness || activePhysics.damping
        ? {
            stiffness: activePhysics.stiffness,
            damping: activePhysics.damping,
            mass: activePhysics.mass,
          }
        : undefined;

    setTarget({ x: pxToWorldX(cx, ppu), y: pxToWorldY(cy, ppu) }, override);
    persistSnapshot();
  }, [placeholderRef, setTarget, ppu, activePhysics, persistSnapshot]);

  /* Every commit: re-assert the layout target (reorder/resize/mount).
   * Skipped while the user is dragging so the pointer owns the target. */
  useLayoutEffect(() => {
    if (!physicsMode || !layout || !isPresent) return;
    if (draggingRef?.current) return;
    syncPhysicsTarget();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  /* ---------- motion-mode: classic FLIP ---------- */

  useLayoutEffect(() => {
    if (physicsMode || !layout || !isPresent) return;
    const el = elementRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    let first = prevRectRef.current;

    /* shared-element: first appearance borrows the stored rect */
    if (layoutId && !first) {
      const snap = peekLayoutSnapshot(layoutId);
      if (snap) {
        first = {
          left: snap.x - snap.width / 2,
          top: snap.y - snap.height / 2,
          width: snap.width,
          height: snap.height,
        };
      }
    }

    if (first) {
      const dx = first.left - rect.left;
      const dy = first.top - rect.top;
      if (dx !== 0 || dy !== 0) {
        flipX.set(dx);
        flipY.set(dy);
        requestAnimationFrame(() => {
          flipX.set(0);
          flipY.set(0);
        });
      }
    }

    prevRectRef.current = rect;
    persistSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  /* ---------- unmount: hand off snapshot for layoutId ---------- */

  useEffect(() => {
    return () => {
      persistSnapshot();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutId]);

  return {
    /** Ref callback for the in-flow placeholder element. */
    placeholderRef,
    /** Ref callback for the visible element (pass-through convenience). */
    elementRef,
    /** Re-assert the current layout target (call after drag release). */
    syncTarget: syncPhysicsTarget,
    /** Current layout target in container px, or null. */
    getLayoutTarget: () => layoutTargetRef.current,
    /** Snapshot helpers for advanced orchestration. */
    snapshot: snapshotLayout,
    /** Motion-value style for motion-mode FLIP. */
    style: physicsMode
      ? ({} as { x?: MotionValue<number>; y?: MotionValue<number> })
      : { x: flipX, y: flipY },
  };
}
