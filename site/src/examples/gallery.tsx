import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, vibe } from 'vibedev-motion';

const CARDS = [
  { t: 'coverflow', c: 'linear-gradient(135deg,#00e5c7,#7c6cff)' },
  { t: 'momentum', c: 'linear-gradient(135deg,#7c6cff,#ff5c8a)' },
  { t: 'inertia', c: 'linear-gradient(135deg,#ff5c8a,#ffd166)' },
  { t: 'collision', c: 'linear-gradient(135deg,#ffd166,#00e5c7)' },
  { t: 'velocity', c: 'linear-gradient(135deg,#00e5c7,#ff5c8a)' },
];

/* DraggableGallery — physics cards you can flick through; each card is a
   real Rapier body with drag + restitution. Signature vibe example. */
export function DraggableGallery() {
  const [idx, setIdx] = useState(2);
  return (
    <div style={{ position: 'relative', height: 210, width: '100%', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
        display: 'flex', gap: 26, alignItems: 'center',
      }}>
        {CARDS.map((c, i) => (
          <GalleryCard key={c.t} card={c} active={i === idx} onClick={() => setIdx(i)} />
        ))}
      </div>
      <div style={{
        position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)',
        fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-dim)',
      }}>
        click a card — or grab & flick any card sideways
      </div>
    </div>
  );
}

function GalleryCard({ card, active, onClick }: { card: any; active: boolean; onClick: () => void }) {
  return (
    <vibe.div
      physics
      drag="x"
      dragConstraints={{ left: -70, right: 70, top: 0, bottom: 0, elastic: 0.2 } as any}
      restitution={0.4}
      friction={0.4}
      linearDamping={0.3}
      transition={{ visualDuration: 0.4, bounce: 0.3 }}
      onClick={onClick}
      style={{
        width: active ? 130 : 96, height: active ? 160 : 120,
        borderRadius: 16, cursor: 'grab', touchAction: 'none',
        background: card.c, opacity: active ? 1 : 0.65,
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        paddingBottom: 12, border: '1px solid rgba(255,255,255,0.15)',
        boxShadow: active ? '0 20px 50px rgba(0,0,0,0.5)' : 'none',
        fontFamily: 'var(--mono)', fontSize: '0.78rem', color: '#fff',
        transition: 'width 0.3s, height 0.3s, opacity 0.3s',
      }}
    >
      {card.t}
    </vibe.div>
  );
}

/* Coverflow — classic 3D coverflow via drag + useTransform */
export function Coverflow() {
  const x = useMotionValue(0);
  const dragRef = useRef<HTMLDivElement>(null);
  const cards = [0, 1, 2, 3, 4, 5];
  return (
    <div style={{ perspective: 900, height: 200, display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
      <motion.div
        ref={dragRef}
        drag="x"
        dragConstraints={{ left: -420, right: 420 }}
        dragElastic={0.08}
        style={{ x, display: 'flex', gap: 18, cursor: 'grab' }}
        whileTap={{ cursor: 'grabbing' }}
      >
        {cards.map((i) => (
          <CoverCard key={i} index={i} x={x} />
        ))}
      </motion.div>
    </div>
  );
}

function CoverCard({ index, x }: { index: number; x: any }) {
  const slot = index * 118;
  const rotate = useTransform(x, (v: number) => {
    const rel = slot + v;
    const dist = Math.abs(rel);
    return Math.max(-55, Math.min(55, rel * -0.35));
  });
  const z = useTransform(x, (v: number) => {
    const rel = Math.abs(slot + v);
    return 100 - rel * 0.6;
  });
  const opacity = useTransform(x, (v: number) => {
    const rel = Math.abs(slot + v);
    return Math.max(0.35, 1 - rel / 700);
  });
  return (
    <motion.div
      style={{
        width: 100, height: 140, borderRadius: 14, rotateY: rotate, z, opacity,
        transformStyle: 'preserve-3d',
        background: `linear-gradient(${140 + index * 30}deg, hsl(${190 + index * 40} 80% 55% / .8), hsl(${250 + index * 30} 70% 45% / .8))`,
        border: '1px solid rgba(255,255,255,0.18)', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--mono)', fontSize: '0.8rem', color: '#fff',
      }}
    >
      {index + 1}
    </motion.div>
  );
}
