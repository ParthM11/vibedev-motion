import React, { useEffect, useRef } from 'react';
import { usePhysics } from '../physics/PhysicsProvider';
import { useVibeScroll } from '../hooks/useVibeScroll';
import { RigidBodyType } from '@dimforge/rapier2d';

/**
 * ScrollPhysics: translates scroll velocity into continuous physical
 * force on every dynamic body in the world.
 *
 * Instead of firing one impulse per scroll event (which produces a
 * steppy, uneven shake), the latest scroll velocity is sampled every
 * animation frame and applied as a per-frame impulse — giving smooth,
 * momentum-aware motion that decays naturally when scrolling stops.
 */
export const ScrollPhysics: React.FC<{
  intensity?: number;
  direction?: 'vertical' | 'horizontal';
  forceType?: 'impulse' | 'gravity';
  /** Cap on per-frame impulse magnitude (world units). */
  maxForce?: number;
}> = ({
  intensity = 1.0,
  direction = 'vertical',
  forceType = 'impulse',
  maxForce = 0.12,
}) => {
  const { world } = usePhysics();
  const { velocity } = useVibeScroll();

  const velRef = useRef({ x: 0, y: 0 });
  const lastChangeRef = useRef(0);

  /* Track latest scroll velocity (px/frame-ish, signed). */
  useEffect(() => {
    const mark = () => {
      lastChangeRef.current = performance.now();
    };
    const unX = velocity.x.on('change', (v) => {
      velRef.current.x = v;
      mark();
    });
    const unY = velocity.y.on('change', (v) => {
      velRef.current.y = v;
      mark();
    });
    return () => {
      unX();
      unY();
    };
  }, [velocity]);

  useEffect(() => {
    if (!world) return;

    const baseGravity = { ...world.gravity };
    let raf = 0;
    let gravityTimer: ReturnType<typeof setTimeout> | null = null;

    const loop = () => {
      const now = performance.now();
      const idle = now - lastChangeRef.current > 120;
      const raw = direction === 'vertical' ? velRef.current.y : velRef.current.x;
      /* decay the stored velocity when scroll events stop arriving */
      const v = idle ? raw * 0.9 : raw;
      if (idle) {
        if (direction === 'vertical') velRef.current.y = v;
        else velRef.current.x = v;
      }

      const mag = Math.abs(v);
      if (mag > 2) {
        /* v is px/frame; scale into a subtle world-space impulse */
        const f = Math.max(-maxForce, Math.min(maxForce, v * 0.00006 * intensity));

        if (forceType === 'impulse') {
          /* NOTE: Rapier 0.11 bodies can't be touched inside
             forEachRigidBody (borrow aliasing) — collect handles first. */
          const handles: number[] = [];
          world.forEachRigidBody((body) => {
            handles.push(body.handle);
          });
          for (const h of handles) {
            const body = world.getRigidBody(h);
            if (body.bodyType() !== RigidBodyType.Dynamic) continue;
            const m = body.mass();
            const impulse =
              direction === 'vertical'
                ? { x: 0, y: -f * m } /* scroll down -> bodies pushed down-screen */
                : { x: f * m, y: 0 };
            body.applyImpulse(impulse, true);
          }
        } else {
          /* gravity shift: lean the whole world with scroll momentum */
          world.gravity =
            direction === 'vertical'
              ? { x: baseGravity.x, y: baseGravity.y - f * 8 }
              : { x: baseGravity.x + f * 8, y: baseGravity.y };
          if (gravityTimer) clearTimeout(gravityTimer);
          gravityTimer = setTimeout(() => {
            world.gravity = baseGravity;
          }, 200);
        }
      } else if (forceType === 'gravity' && gravityTimer === null) {
        world.gravity = baseGravity;
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (gravityTimer) clearTimeout(gravityTimer);
      world.gravity = baseGravity;
    };
  }, [world, intensity, direction, forceType, maxForce]);

  return null;
};
