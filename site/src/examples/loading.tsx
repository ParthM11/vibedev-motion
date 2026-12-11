import React from 'react';
import { vibe, motion, useScroll, useVelocity, useSpring, useTransform } from 'vibedev-motion';

/* PhysicsLoader — bodies rain inside a box and pile on the floor forever */
export function PhysicsLoader() {
  const drops = Array.from({ length: 9 }, (_, i) => i);
  return (
    <div style={{ position: 'relative', width: '100%', height: 200, borderRadius: 12, border: '1px dashed var(--border)', overflow: 'hidden' }}>
      <vibe.div
        physics="fixed"
        style={{
          position: 'absolute', left: -10, right: -10, bottom: 6, height: 12,
          background: 'rgba(216,255,62,0.15)', borderTop: '1px solid rgba(216,255,62,0.4)', borderRadius: 4,
        }}
      />
      {drops.map((i) => (
        <vibe.div
          key={i}
          physics
          initial={{ x: (i - 4) * 22, y: -30 - i * 26 }}
          animate={{ x: (i - 4) * 22 + (i % 2 ? 18 : -18), y: 150 }}
          restitution={0.45}
          friction={0.4}
          linearDamping={0.08}
          style={{
            position: 'absolute', left: '50%', top: 0,
            width: 14, height: 14, borderRadius: '50%',
            background: i % 3 === 0 ? 'var(--accent-3)' : i % 3 === 1 ? 'var(--acid)' : 'var(--accent-2)',
            pointerEvents: 'none',
          }}
        />
      ))}
      <div style={{ position: 'absolute', bottom: 26, left: '50%', transform: 'translateX(-50%)', fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-dim)', pointerEvents: 'none' }}>
        perpetual pile-up — real collisions
      </div>
    </div>
  );
}

/* PulseDots — staggered physics-target pulses (loader made of bodies) */
export function PulseDots() {
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'center', height: 120 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <vibe.div
          key={i}
          physics
          animate={{ y: [0, -26, 0] }}
          transition={{ visualDuration: 0.9, bounce: 0.5, delay: i * 0.12 }}
          style={{
            width: 16, height: 16, borderRadius: '50%',
            background: 'var(--acid)', boxShadow: '0 0 14px var(--glow)',
          }}
        />
      ))}
    </div>
  );
}

/* VelocitySkew — scroll velocity skews the headline (scroll example) */
export function VelocitySkew() {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: ref });
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { stiffness: 120, damping: 30, mass: 0.4 });
  const skew = useTransform(smooth, [-1400, 0, 1400], [10, 0, -10]);
  const opacity = useTransform(smooth, [-1400, 0, 1400], [0.6, 1, 0.6]);
  return (
    <div ref={ref} style={{ height: '100%', overflowY: 'auto', position: 'relative' }}>
      <div style={{ height: '260%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div style={{ skewX: skew, opacity }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.05 }}>
            scroll fast.<br />watch it skew.
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: 14 }}>
            useScroll → useVelocity → useSpring → skewX
          </div>
        </motion.div>
      </div>
    </div>
  );
}
