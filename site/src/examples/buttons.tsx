import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, vibe, AnimatePresence } from 'vibedev-motion';

/* MagneticButton — button is pulled toward the cursor (motion.dev classic,
   powered by our physics springs) */
export function MagneticButton({ children = 'magnetic' }: { children?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 180, damping: 14, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 180, damping: 14, mass: 0.4 });
  return (
    <motion.button
      ref={ref}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.35);
        y.set((e.clientY - r.top - r.height / 2) * 0.35);
      }}
      onMouseLeave={() => { x.set(0); y.set(0); }}
      style={{ x: sx, y: sy }}
      className="btn btn-primary"
      whileTap={{ scale: 0.92 }}
    >
      {children}
    </motion.button>
  );
}

/* PhysicsFlick — a vibe.button you can grab and flick; it flies and settles */
export function PhysicsFlick() {
  return (
    <vibe.button
      physics
      drag="y"
      restitution={0.6}
      friction={0.3}
      linearDamping={0.15}
      transition={{ visualDuration: 0.5, bounce: 0.4 }}
      style={{
        padding: '14px 30px', borderRadius: 14, border: '1px solid var(--border)',
        background: 'linear-gradient(135deg, rgba(0,229,199,0.18), rgba(124,108,255,0.14))',
        color: 'var(--text)', fontFamily: 'var(--font)', fontWeight: 600, fontSize: '0.95rem',
        cursor: 'grab', touchAction: 'none',
      }}
    >
      grab & flick me ↟
    </vibe.button>
  );
}

/* LikeBurst — click fires a physics particle burst (signature: real bodies) */
export function LikeBurst() {
  const [burst, setBurst] = useState<{ id: number; angle: number; dist: number }[]>([]);
  const idRef = useRef(0);
  const fire = () => {
    const parts = Array.from({ length: 10 }, () => ({
      id: idRef.current++,
      angle: Math.random() * Math.PI * 2,
      dist: 60 + Math.random() * 120,
    }));
    setBurst((b) => [...b, ...parts]);
    setTimeout(() => setBurst((b) => b.filter((p) => !parts.includes(p))), 1600);
  };
  return (
    <div style={{ position: 'relative', padding: '30px 40px' }}>
      <button className="btn btn-primary" onClick={fire} style={{ position: 'relative', zIndex: 2 }}>
        tap for confetti
      </button>
      <AnimatePresence>
        {burst.map((p) => (
          <vibe.div
            key={p.id}
            physics
            initial={{ x: 0, y: 0 }}
            animate={{ x: Math.cos(p.angle) * p.dist, y: Math.sin(p.angle) * p.dist - 60 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute', left: '50%', top: '50%',
              width: 10, height: 10, borderRadius: 3,
              background: ['var(--acid)', 'var(--accent)', 'var(--accent-3)', '#ffd166'][p.id % 4],
              pointerEvents: 'none',
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* TogglePhysics — a switch whose knob is a physics body (layout="physics") */
export function TogglePhysics() {
  const [on, setOn] = useState(false);
  return (
    <button
      onClick={() => setOn((v) => !v)}
      aria-pressed={on}
      style={{
        width: 96, height: 48, borderRadius: 999, border: '1px solid var(--border)',
        background: on ? 'rgba(216,255,62,0.15)' : 'var(--surface-2)',
        position: 'relative', cursor: 'pointer', padding: 0,
        transition: 'background 0.3s',
      }}
    >
      <vibe.div
        physics
        layout="physics"
        animate={{ x: on ? 44 : 0 }}
        transition={{ visualDuration: 0.45, bounce: 0.45 }}
        style={{
          position: 'absolute', left: 4, top: 4, width: 38, height: 38,
          borderRadius: '50%',
          background: on ? 'var(--acid)' : 'var(--text-dim)',
          boxShadow: on ? '0 0 16px var(--glow)' : 'none',
        }}
      />
    </button>
  );
}
