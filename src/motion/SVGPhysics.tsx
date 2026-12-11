import React, { useEffect, useRef, useState } from 'react';
import { usePhysics } from '../physics/PhysicsProvider';
import { RigidBodyDesc, ColliderDesc, RigidBody, JointData, Vector } from '@dimforge/rapier2d';
import { PIXELS_PER_UNIT, pxToWorldX, pxToWorldY, worldToPxX, worldToPxY } from '../physics/constants';

/**
 * Sample an SVG path string into evenly-spaced points using the browser's
 * own SVG geometry engine. Returns null on SSR or for invalid paths.
 */
function sampleSvgPath(d: string, count: number): { x: number; y: number }[] | null {
  if (typeof document === 'undefined' || !d) return null;
  try {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    // Must be rendered for some engines to measure; appending is cheap.
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.position = 'absolute';
    svg.style.width = '0';
    svg.style.height = '0';
    svg.style.overflow = 'hidden';
    svg.appendChild(el);
    document.body.appendChild(svg);
    const len = el.getTotalLength();
    const pts: { x: number; y: number }[] = [];
    if (len > 0) {
      for (let i = 0; i < count; i++) {
        const p = el.getPointAtLength((len * i) / (count - 1));
        pts.push({ x: p.x, y: p.y });
      }
    }
    document.body.removeChild(svg);
    return pts.length ? pts : null;
  } catch {
    return null;
  }
}

/**
 * SVGPhysics: turns an SVG path into a physical chain.
 *
 * Sampled points along `path` become Rapier bodies joined by rope
 * constraints — a real simulated chain/rope. `onUpdate` receives the
 * points in SVG user units each frame for rendering.
 */
export const SVGPhysics: React.FC<{
  path: string;
  segmentCount?: number;
  physics?: boolean;
  /** Per-body gravity scale (1 = world gravity). */
  gravity?: number;
  /** Initial velocity jitter in world units. */
  intensity?: number;
  /** Pin both ends of the chain. Default true. */
  anchorEnds?: boolean;
  onUpdate?: (points: { x: number; y: number }[]) => void;
}> = ({ path, segmentCount = 12, physics = true, gravity = 1, intensity = 0, anchorEnds = true, onUpdate }) => {
  const { world, pixelsPerUnit, subscribe } = usePhysics();
  const [bodies, setBodies] = useState<RigidBody[]>([]);
  const bodiesRef = useRef<RigidBody[]>([]);
  const ppu = pixelsPerUnit || PIXELS_PER_UNIT;
  bodiesRef.current = bodies;

  /* ---------------- build the chain ---------------- */
  useEffect(() => {
    if (!world || !physics) return;

    const count = Math.max(2, segmentCount);
    const sampled = sampleSvgPath(path, count);

    /* fallback: straight horizontal line if path parsing unavailable */
    const pts =
      sampled ??
      Array.from({ length: count }, (_, i) => ({
        x: (i * 100) / (count - 1),
        y: 0,
      }));

    const bodies: RigidBody[] = [];
    const worldPts = pts.map((p) => ({
      x: pxToWorldX(p.x, ppu),
      y: pxToWorldY(p.y, ppu),
    }));

    worldPts.forEach((p, i) => {
      const isAnchor = anchorEnds && (i === 0 || i === count - 1);
      const desc = isAnchor
        ? RigidBodyDesc.fixed().setTranslation(p.x, p.y)
        : RigidBodyDesc.dynamic()
            .setTranslation(p.x, p.y)
            .setLinearDamping(0.5)
            .setAngularDamping(0.5)
            .setGravityScale(gravity);

      const body = world.createRigidBody(desc);
      const collider = ColliderDesc.ball(0.06 / (ppu / 100)).setRestitution(0.4).setFriction(0.4);
      world.createCollider(collider, body);

      if (!isAnchor && intensity > 0) {
        body.applyImpulse(
          {
            x: (Math.random() - 0.5) * intensity,
            y: (Math.random() - 0.5) * intensity,
          },
          true
        );
      }
      bodies.push(body);
    });

    /* revolute joints between neighbours, anchored at each downstream
       body's spawn point — the chain can swing but not separate */
    for (let i = 1; i < bodies.length; i++) {
      const prev = worldPts[i - 1];
      const curr = worldPts[i];
      try {
        const joint = JointData.revolute(
          { x: curr.x - prev.x, y: curr.y - prev.y } as Vector,
          { x: 0, y: 0 } as Vector
        );
        world.createImpulseJoint(joint, bodies[i - 1], bodies[i], true);
      } catch {
        /* joint creation failed — chain still simulates loosely */
      }
    }

    setBodies(bodies);

    return () => {
      bodies.forEach((b) => {
        try {
          world.removeRigidBody(b);
        } catch {
          /* noop */
        }
      });
      setBodies([]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, physics, path, segmentCount, gravity, intensity, anchorEnds, ppu]);

  /* ---------------- sync points to SVG space ---------------- */
  useEffect(() => {
    if (!bodies.length || !onUpdate || !subscribe) return;

    const sync = () => {
      const list = bodiesRef.current;
      if (!list.length) return;
      onUpdate(
        list.map((b) => {
          const t = b.translation();
          return { x: worldToPxX(t.x, ppu), y: worldToPxY(t.y, ppu) };
        })
      );
    };

    /* fire once immediately, then every physics frame */
    sync();
    return subscribe(sync);
  }, [bodies, onUpdate, subscribe, ppu]);

  return null; // logic-only component
};
