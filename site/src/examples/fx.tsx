import React, { useRef, useState } from 'react';
import { motion, vibe, AnimatePresence } from 'vibedev-motion';

/* PhysicsConfetti — bodies are fired with real impulses, fall under gravity
   and PILE on a physics floor. Nothing like a tweened confetti. */
export function PhysicsConfetti() {
  const [pieces, setPieces] = useState<{ id: number; x: number; y: number; c: string; w: number; h: number }[]>([]);
  const idRef = useRef(0);
  const COLORS = ['var(--acid)', 'var(--accent)', 'var(--accent-2)', 'var(--accent-3)', '#ffd166'];

  const blast = () => {
    const batch = Array.from({ length: 26 }, () => ({
      id: idRef.current++,
      x: (Math.random() - 0.5) * 160,
      y: -40 - Math.random() * 160,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
    }));
    setPieces((p) => [...p.slice(-40), ...batch]);
    setTimeout(() => setPieces((p) => p.filter((q) => !batch.includes(q))), 4200);
  };

  return (
    <div style={{ position: 'relative', height: 230, width: '100%', overflow: 'hidden', borderRadius: 12, border: '1px dashed var(--border)' }}>
      {/* physics floor */}
      <vibe.div
        physics="fixed"
        style={{
          position: 'absolute', left: -20, right: -20, bottom: 8, height: 14,
          background: 'linear-gradient(180deg, rgba(216,255,62,0.3), rgba(216,255,62,0.08))',
          borderTop: '1px solid rgba(216,255,62,0.5)', borderRadius: 4,
        }}
      />
      <button className="btn btn-primary" onClick={blast} style={{ position: 'absolute', left: '50%', top: 14, transform: 'translateX(-50%)', zIndex: 5 }}>
        blast
      </button>
      <AnimatePresence>
        {pieces.map((p) => (
          <vibe.div
            key={p.id}
            physics
            initial={{ x: p.x, y: p.y }}
            animate={{ x: p.x + (Math.random() - 0.5) * 80, y: p.y + Math.random() * 60 }}
            exit={{ opacity: 0 }}
            restitution={0.35}
            friction={0.5}
            linearDamping={0.1}
            style={{
              position: 'absolute', left: '50%', top: '30%',
              width: p.w, height: p.h, background: p.c, borderRadius: 2,
              pointerEvents: 'none',
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* Shockwave — click anywhere: a ring of bodies bursts outward and collides */
export function Shockwave() {
  const [rings, setRings] = useState<{ id: number; x: number; y: number }[]>([]);
  const idRef = useRef(0);
  const ref = useRef<HTMLDivElement>(null);

  const detonate = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const id = idRef.current++;
    setRings((s) => [...s.slice(-3), { id, x, y }]);
    setTimeout(() => setRings((s) => s.filter((q) => q.id !== id)), 2200);
  };

  return (
    <div
      ref={ref}
      onClick={detonate}
      style={{
        position: 'relative', height: 230, width: '100%', cursor: 'crosshair',
        borderRadius: 12, border: '1px dashed var(--border)', overflow: 'hidden',
        background: 'radial-gradient(300px 150px at 50% 50%, rgba(255,92,138,0.05), transparent)',
      }}
    >
      {rings.map((ring) => (
        <React.Fragment key={ring.id}>
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <vibe.div
                key={i}
                physics
                initial={{ x: ring.x, y: ring.y }}
                animate={{ x: ring.x + Math.cos(a) * 160, y: ring.y + Math.sin(a) * 160 }}
                exit={{ opacity: 0 }}
                restitution={0.5}
                friction={0.4}
                style={{
                  position: 'absolute', left: '50%', top: '50%',
                  width: 8, height: 8, borderRadius: '50%',
                  background: i % 2 ? 'var(--accent-3)' : 'var(--acid)',
                  pointerEvents: 'none',
                }}
              />
            );
          })}
        </React.Fragment>
      ))}
      <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-dim)', pointerEvents: 'none' }}>
        click anywhere — bodies collide & scatter
      </div>
    </div>
  );
}
