import { useInView as useFramerInView, UseInViewOptions } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { usePhysics } from '../physics/PhysicsProvider';

export interface UseVibeInViewOptions extends UseInViewOptions {
  physicsImpulse?: number; // Momentary force on entry (world units)
  physicsGravity?: number; // Momentary gravity shift on entry
  direction?: 'up' | 'down' | 'left' | 'right';
}

/**
 * useVibeInView: monitors element visibility and can trigger
 * physics-based impulses or a temporary gravity shift.
 *
 * NOTE: the impulse/gravity shift is applied to the whole world
 * ("shockwave" semantics) — it is a global effect, not per-body.
 */
export function useVibeInView(ref: React.RefObject<any>, options: UseVibeInViewOptions = {}) {
  const {
    physicsImpulse = 0,
    physicsGravity = 0,
    direction = 'up',
    ...framerOptions
  } = options;

  const isInView = useFramerInView(ref, framerOptions);
  const { world } = usePhysics();
  const hasTriggered = useRef(false);

  useEffect(() => {
    if (isInView && !hasTriggered.current && world) {
      if (physicsImpulse !== 0) {
        /* world space is y-up: screen 'up' == +y, 'down' == -y */
        const force = {
          x: direction === 'left' ? -physicsImpulse : direction === 'right' ? physicsImpulse : 0,
          y: direction === 'up' ? physicsImpulse : direction === 'down' ? -physicsImpulse : 0,
        };

        /* Rapier 0.11: body methods can't be called inside
           forEachRigidBody (borrow aliasing) — collect handles first. */
        const handles: number[] = [];
        world.forEachRigidBody((body) => handles.push(body.handle));
        for (const h of handles) {
          const body = world.getRigidBody(h);
          if (body.bodyType() === 0 /* Dynamic */) {
            const m = body.mass();
            body.applyImpulse({ x: force.x * m, y: force.y * m }, true);
          }
        }
      }

      if (physicsGravity !== 0) {
        const originalGravity = { ...world.gravity };
        const g = direction === 'up' ? physicsGravity : direction === 'down' ? -physicsGravity : 0;
        world.gravity = { x: originalGravity.x, y: originalGravity.y + g };

        const t = setTimeout(() => {
          world.gravity = originalGravity;
        }, 500);
        return () => clearTimeout(t);
      }

      if (framerOptions.once) {
        hasTriggered.current = true;
      }
    } else if (!isInView) {
      hasTriggered.current = false;
    }
  }, [isInView, world, physicsImpulse, physicsGravity, direction, framerOptions.once]);

  return isInView;
}
