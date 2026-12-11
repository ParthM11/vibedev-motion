import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { usePhysics } from './PhysicsProvider';
import { useMotionValue, MotionValue } from 'framer-motion';
import {
  RigidBodyDesc,
  ColliderDesc,
  RigidBody,
  Collider,
} from '@dimforge/rapier2d';
import { VibeTransition, VibePhysics } from '../types';
import {
  PIXELS_PER_UNIT,
  FIXED_DT,
  pxToWorldX,
  pxToWorldY,
  worldToPxX,
  worldToPxY,
  worldRotToDeg,
} from './constants';
import { peekLayoutSnapshot } from '../context/VibeContext';
import { acquireCursorTracker, getCursor } from './cursorTracker';

export interface BodyBox {
  /** Container-space top-left, pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Rapier-facing body/collider tuning props (all optional). */
export interface BodyPhysicsProps {
  restitution?: number;
  friction?: number;
  density?: number;
  mass?: number;
  linearDamping?: number;
  angularDamping?: number;
  gravityScale?: number;
  ccd?: boolean;
  canSleep?: boolean;
  lockRotations?: boolean;
  /** Locks ALL linear translation (Rapier 0.11 has no per-axis lock). */
  lockTranslations?: boolean;
}

export interface UseBodyOptions {
  /** Master switch. When false no Rapier body is created. Default true. */
  enabled?: boolean;
  type?: 'dynamic' | 'fixed' | 'kinematicPositionBased' | 'kinematicVelocityBased';
  /** Element used to measure spawn position + collider size. */
  element?: React.RefObject<HTMLElement | null>;
  /** Explicit spawn position (container px, center). Overrides measurement. */
  position?: { x: number; y: number };
  /** Explicit size (px). Overrides measurement. */
  size?: { width: number; height: number };
  /** Pixel offset added to the measured spawn centre (e.g. from `initial`). */
  spawnOffset?: { x: number; y: number };
  /**
   * When true, motion values represent the *delta* from the spawn pose
   * rather than an absolute container position. Used for elements that
   * keep their own layout position (e.g. SVG children).
   */
  relative?: boolean;
  /** Spring/transition params used by target tracking. */
  physicsProps?: VibeTransition & VibePhysics;
  /** Shared-element id: spawn with the stored position/velocity. */
  layoutId?: string;
  /** Rapier body/collider properties. */
  bodyProps?: BodyPhysicsProps;
  /** Magnetic cursor attraction (world-space force toward the pointer). */
  gravity?: {
    strength?: number;
    range?: number;
    axis?: 'x' | 'y' | 'both';
    /** World-unit acceleration gain. Default 1.4. */
    gain?: number;
  };
  /** Called with the measured container-space box on mount and resize. */
  onMeasure?: (box: BodyBox) => void;
  /** Called every frame with screen-space transform (px + deg). */
  onUpdate?: (t: { x: number; y: number; rotation: number }) => void;
}

export interface BodyTransform {
  x: MotionValue<number>;
  y: MotionValue<number>;
  rotation: MotionValue<number>;
}

export interface BodyTargetPhysics {
  stiffness: number;
  damping: number;
  mass: number;
}

const DEFAULT_TARGET_PHYSICS: BodyTargetPhysics = {
  stiffness: 120,
  damping: 20,
  mass: 1,
};

/**
 * Measure an element's box in "container space": pixels relative to the
 * padding box of its offsetParent — the same coordinate space an
 * absolutely-positioned child uses for `left`/`top`.
 */
export function measureContainerBox(el: HTMLElement): BodyBox {
  const r = el.getBoundingClientRect();
  const parent = el.offsetParent as HTMLElement | null;
  if (parent) {
    const pr = parent.getBoundingClientRect();
    const bl = parent.clientLeft || 0;
    const bt = parent.clientTop || 0;
    return {
      x: r.left - pr.left - bl,
      y: r.top - pr.top - bt,
      width: r.width,
      height: r.height,
    };
  }
  return { x: r.left, y: r.top, width: r.width, height: r.height };
}

/**
 * useBody links a DOM element to a Rapier rigid body.
 *
 * - Creates the body + a correctly-sized cuboid collider once the WASM
 *   world is ready, positioned where the element actually sits in layout.
 * - Drives `x` / `y` / `rotation` MotionValues every physics frame via the
 *   provider's shared subscriber list — no React re-renders per frame.
 * - `setTarget` engages a spring-damper force that pulls the body toward a
 *   world-space point (the Impulse-FLIP / drag-tracking primitive).
 */
export function useBody(options: UseBodyOptions = {}) {
  const {
    enabled = true,
    type = 'dynamic',
    element,
    position,
    size,
    spawnOffset,
    relative = false,
    physicsProps,
    layoutId,
    bodyProps = {},
    gravity,
    onMeasure,
    onUpdate,
  } = options;

  const { world, ready, subscribe, pixelsPerUnit } = usePhysics();
  const ppu = pixelsPerUnit || PIXELS_PER_UNIT;

  const [body, setBody] = useState<RigidBody | null>(null);
  const bodyRef = useRef<RigidBody | null>(null);
  const colliderRef = useRef<Collider | null>(null);

  /* Motion values written once per physics frame — never trigger renders. */
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const transform = useMemo<BodyTransform>(() => ({ x, y, rotation: rotate }), [x, y, rotate]);

  const targetRef = useRef<{ pos: { x?: number; y?: number }; physics: BodyTargetPhysics } | null>(null);
  const sizeRef = useRef({ width: 50, height: 50 });
  const measureRef = useRef<BodyBox | null>(null);
  const spawnRef = useRef<{ x: number; y: number; rotation: number } | null>(null);
  const onMeasureRef = useRef(onMeasure);
  const onUpdateRef = useRef(onUpdate);
  const gravityRef = useRef(gravity);
  onMeasureRef.current = onMeasure;
  onUpdateRef.current = onUpdate;
  gravityRef.current = gravity;

  /* shared cursor tracker — acquired only while gravity is enabled */
  useEffect(() => {
    if (!gravity) return;
    return acquireCursorTracker();
  }, [!!gravity]);

  /* ---------------- body creation ---------------- */

  useEffect(() => {
    if (!world || !enabled || !ready) return;

    /* --- measure spawn state -------------------------------------- */
    const el = element?.current ?? null;
    let box: BodyBox | null = null;

    if (position && size) {
      // Explicit centre + size: synthesise a top-left box.
      box = {
        x: position.x - size.width / 2,
        y: position.y - size.height / 2,
        width: size.width,
        height: size.height,
      };
    } else if (el) {
      try {
        box = measureContainerBox(el);
      } catch {
        box = null;
      }
    }
    if (!box) {
      box = { x: 0, y: 0, width: size?.width ?? 50, height: size?.height ?? 50 };
    }
    if (size) {
      box = { ...box, width: size.width, height: size.height };
    }
    measureRef.current = box;
    sizeRef.current = { width: box.width, height: box.height };
    onMeasureRef.current?.(box);

    /* --- shared-element spawn -------------------------------------- */
    const snap = layoutId ? peekLayoutSnapshot(layoutId) : undefined;

    const spawnCx = snap ? snap.x + (spawnOffset?.x ?? 0) : box.x + box.width / 2 + (spawnOffset?.x ?? 0);
    const spawnCy = snap ? snap.y + (spawnOffset?.y ?? 0) : box.y + box.height / 2 + (spawnOffset?.y ?? 0);

    /* --- rigid body ------------------------------------------------ */
    let bodyDesc: RigidBodyDesc;
    switch (type) {
      case 'fixed':
        bodyDesc = RigidBodyDesc.fixed();
        break;
      case 'kinematicPositionBased':
        bodyDesc = RigidBodyDesc.kinematicPositionBased();
        break;
      case 'kinematicVelocityBased':
        bodyDesc = RigidBodyDesc.kinematicVelocityBased();
        break;
      default:
        bodyDesc = RigidBodyDesc.dynamic();
    }

    bodyDesc.setTranslation(pxToWorldX(spawnCx, ppu), pxToWorldY(spawnCy, ppu));

    /* optional Rapier tuning — guarded for cross-version safety */
    const bp = bodyProps as any;
    if (typeof bp.linearDamping === 'number') bodyDesc.setLinearDamping(bp.linearDamping);
    if (typeof bp.angularDamping === 'number') bodyDesc.setAngularDamping(bp.angularDamping);
    if (typeof bp.gravityScale === 'number') bodyDesc.setGravityScale(bp.gravityScale);
    if (typeof bp.mass === 'number' && bp.mass > 0) bodyDesc.setAdditionalMass(bp.mass);
    if (typeof bp.ccd === 'boolean' && bodyDesc.setCcdEnabled) bodyDesc.setCcdEnabled(bp.ccd);
    if (typeof bp.canSleep === 'boolean' && bodyDesc.setCanSleep) bodyDesc.setCanSleep(bp.canSleep);
    if (bp.lockRotations && bodyDesc.lockRotations) bodyDesc.lockRotations();
    if (bp.lockTranslations && bodyDesc.lockTranslations) bodyDesc.lockTranslations();

    const rb = world.createRigidBody(bodyDesc);

    /* --- collider sized to the element ----------------------------- */
    const hw = Math.max(box.width / 2 / ppu, 0.02);
    const hh = Math.max(box.height / 2 / ppu, 0.02);
    let colDesc = ColliderDesc.cuboid(hw, hh);
    if (typeof bp.restitution === 'number') colDesc = colDesc.setRestitution(bp.restitution);
    if (typeof bp.friction === 'number') colDesc = colDesc.setFriction(bp.friction);
    if (typeof bp.density === 'number' && colDesc.setDensity) colDesc = colDesc.setDensity(bp.density);

    const collider = world.createCollider(colDesc, rb);

    /* --- inherit momentum from a shared-element hand-off ------------ */
    if (snap) {
      if (snap.vx !== undefined || snap.vy !== undefined) {
        rb.setLinvel({ x: snap.vx ?? 0, y: snap.vy ?? 0 }, true);
      }
      if (snap.w !== undefined) rb.setAngvel(snap.w, true);
    }

    bodyRef.current = rb;
    colliderRef.current = collider;
    spawnRef.current = { x: spawnCx, y: spawnCy, rotation: rb.rotation() };
    setBody(rb);

    /* prime motion values so the first painted frame is correct */
    const t0 = rb.translation();
    const r0 = rb.rotation();
    const s0 = sizeRef.current;
    if (relative) {
      x.set(0);
      y.set(0);
      rotate.set(0);
    } else {
      x.set(worldToPxX(t0.x, ppu) - s0.width / 2);
      y.set(worldToPxY(t0.y, ppu) - s0.height / 2);
      rotate.set(worldRotToDeg(r0));
    }

    return () => {
      bodyRef.current = null;
      colliderRef.current = null;
      setBody(null);
      try {
        world.removeRigidBody(rb);
      } catch {
        /* world may already be gone */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, ready, enabled, type, layoutId, ppu, relative]);

  /* ---------------- resize tracking ---------------- */

  useEffect(() => {
    const el = element?.current;
    if (!body || !el || typeof ResizeObserver === 'undefined') return;

    let lastW = sizeRef.current.width;
    let lastH = sizeRef.current.height;

    const ro = new ResizeObserver(() => {
      const rb = bodyRef.current;
      if (!rb || !world) return;
      const box = measureContainerBox(el);
      const newW = Math.max(box.width, 1);
      const newH = Math.max(box.height, 1);
      if (newW === lastW && newH === lastH) return;

      /* keep the visual centre fixed: shift body by half the size delta */
      const dpx = (newW - lastW) / 2;
      const dpy = (newH - lastH) / 2;
      const t = rb.translation();
      rb.setTranslation(
        { x: t.x + pxToWorldX(dpx, ppu), y: t.y + pxToWorldY(dpy, ppu) },
        true
      );

      /* rebuild the collider at the new size */
      if (colliderRef.current) {
        try {
          world.removeCollider(colliderRef.current, true);
        } catch {
          /* noop */
        }
        colliderRef.current = null;
      }
      const col = world.createCollider(
        ColliderDesc.cuboid(
          Math.max(newW / 2 / ppu, 0.02),
          Math.max(newH / 2 / ppu, 0.02)
        ),
        rb
      );
      colliderRef.current = col;

      lastW = newW;
      lastH = newH;
      sizeRef.current = { width: newW, height: newH };
      measureRef.current = { ...measureRef.current!, width: newW, height: newH };
      onMeasureRef.current?.({
        x: measureRef.current!.x,
        y: measureRef.current!.y,
        width: newW,
        height: newH,
      });
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [body, world, element, ppu]);

  /* ---------------- per-frame sync (shared heartbeat) ---------------- */

  useEffect(() => {
    if (!body || !subscribe) return;

    const sync = () => {
      const rb = bodyRef.current;
      if (!rb) return;

      const t = rb.translation();
      const v = rb.linvel();

      /* spring-damper target tracking.
       * Impulse form: J = (-k·Δx - c·v)·dt  — mass cancels because
       * applyImpulse produces Δv = J/m and the spring accel is F/m. */
      const tgt = targetRef.current;
      if (tgt) {
        const k = tgt.physics.stiffness;
        const c = tgt.physics.damping;
        /* unspecified axes hold their current position */
        const tx = tgt.pos.x ?? t.x;
        const ty = tgt.pos.y ?? t.y;
        /* J = m·a·dt — scale by actual body mass or tiny colliders
           (a 10px dot has mass ~0.01) explode into NaN velocities. */
        const m = rb.mass();
        const jx = m * (-k * (t.x - tx) - c * v.x) * FIXED_DT;
        const jy = m * (-k * (t.y - ty) - c * v.y) * FIXED_DT;
        if (Math.abs(jx) + Math.abs(jy) > 1e-6) {
          rb.applyImpulse({ x: jx, y: jy }, true);
        }
      }

      /* cursor gravity: impulse toward the pointer inside `range` */
      const g = gravityRef.current;
      if (g) {
        const cursor = getCursor();
        const el = element?.current;
        if (cursor.inside && el) {
          const r = el.getBoundingClientRect();
          const ecx = r.left + r.width / 2;
          const ecy = r.top + r.height / 2;
          const ddx = cursor.x - ecx;
          const ddy = cursor.y - ecy;
          const dist = Math.sqrt(ddx * ddx + ddy * ddy);
          const range = g.range ?? 280;
          if (dist < range && dist > 0.5) {
            const pull = (1 - dist / range) * (g.strength ?? 1);
            const dirX = ddx / dist;
            const dirY = -ddy / dist; /* screen-down -> world-up flip */
            const a = pull * (g.gain ?? 1.4);
            const gm = rb.mass();
            const gjx = g.axis !== 'y' ? dirX * a * gm * FIXED_DT : 0;
            const gjy = g.axis !== 'x' ? dirY * a * gm * FIXED_DT : 0;
            rb.applyImpulse({ x: gjx, y: gjy }, true);
          }
        }
      }

      /* write render transform — MotionValues, zero React renders */
      const s = sizeRef.current;
      const nt = rb.translation();
      if (relative && spawnRef.current) {
        const sp = spawnRef.current;
        x.set((nt.x - pxToWorldX(sp.x, ppu)) * ppu);
        y.set(-(nt.y - pxToWorldY(sp.y, ppu)) * ppu);
        rotate.set(worldRotToDeg(rb.rotation() - sp.rotation));
      } else {
        x.set(worldToPxX(nt.x, ppu) - s.width / 2);
        y.set(worldToPxY(nt.y, ppu) - s.height / 2);
        rotate.set(worldRotToDeg(rb.rotation()));
      }

      onUpdateRef.current?.({
        x: worldToPxX(nt.x, ppu),
        y: worldToPxY(nt.y, ppu),
        rotation: worldRotToDeg(rb.rotation()),
      });
    };

    return subscribe(sync);
  }, [body, subscribe, physicsProps, ppu, relative, x, y, rotate]);

  /* ---------------- imperative controls ---------------- */

  const applyImpulse = useCallback(
    (impulse: { x: number; y: number }, wakeUp = true) => {
      bodyRef.current?.applyImpulse(impulse, wakeUp);
    },
    []
  );

  const applyImpulsePx = useCallback(
    (impulse: { x: number; y: number }, wakeUp = true) => {
      const rb = bodyRef.current;
      if (!rb) return;
      /* mass-proportional: the same pixel kick feels identical whether
         the element is a 10px dot or a 400px card */
      const m = rb.mass();
      rb.applyImpulse(
        { x: (impulse.x / ppu) * m, y: (-impulse.y / ppu) * m },
        wakeUp
      );
    },
    [ppu]
  );

  const setTranslation = useCallback(
    (t: { x: number; y: number }, wakeUp = true) => {
      bodyRef.current?.setTranslation(t, wakeUp);
    },
    []
  );

  const setTranslationPx = useCallback(
    (t: { x: number; y: number }, wakeUp = true) => {
      const b = measureRef.current;
      const cx = t.x + (b?.width ?? sizeRef.current.width) / 2;
      const cy = t.y + (b?.height ?? sizeRef.current.height) / 2;
      bodyRef.current?.setTranslation(
        { x: pxToWorldX(cx, ppu), y: pxToWorldY(cy, ppu) },
        wakeUp
      );
    },
    [ppu]
  );

  const setLinvel = useCallback(
    (v: { x: number; y: number }, wakeUp = true) => {
      bodyRef.current?.setLinvel(v, wakeUp);
    },
    []
  );

  const setLinvelPx = useCallback(
    (v: { x: number; y: number }, wakeUp = true) => {
      bodyRef.current?.setLinvel({ x: v.x / ppu, y: -v.y / ppu }, wakeUp);
    },
    [ppu]
  );

  /**
   * Engage spring tracking toward a world-space point.
   * `physicsOverride` lets callers (drag, animate-targets) use stiffer
   * springs than the ambient layout spring.
   */
  const setTarget = useCallback(
    (pos: { x?: number; y?: number }, physicsOverride?: Partial<BodyTargetPhysics>) => {
      const pp = physicsProps as VibePhysics | undefined;
      targetRef.current = {
        pos,
        physics: {
          stiffness: physicsOverride?.stiffness ?? pp?.stiffness ?? DEFAULT_TARGET_PHYSICS.stiffness,
          damping: physicsOverride?.damping ?? pp?.damping ?? DEFAULT_TARGET_PHYSICS.damping,
          mass: physicsOverride?.mass ?? pp?.mass ?? DEFAULT_TARGET_PHYSICS.mass,
        },
      };
      bodyRef.current?.wakeUp();
    },
    [physicsProps]
  );

  /** Release target tracking — the body coasts on its current velocity. */
  const clearTarget = useCallback(() => {
    targetRef.current = null;
  }, []);

  const resetVelocity = useCallback(() => {
    const b = bodyRef.current;
    if (b) {
      b.setLinvel({ x: 0, y: 0 }, true);
      b.setAngvel(0, true);
    }
  }, []);

  return {
    body,
    ready: !!body,
    transform,
    x,
    y,
    rotate,
    applyImpulse,
    applyImpulsePx,
    setTranslation,
    setTranslationPx,
    setLinvel,
    setLinvelPx,
    setTarget,
    clearTarget,
    resetVelocity,
    measure: measureRef.current,
  };
}
