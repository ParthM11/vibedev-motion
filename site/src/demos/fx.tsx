import React, { useMemo, useRef, useState } from 'react';
import { vibe, SVGPhysics, VibeParallaxLayer } from 'vibedev-motion';

/* ------------------------------------------------------------------ */
/*  SVG physics chain — a real simulated rope pinned at both ends      */
/* ------------------------------------------------------------------ */
function ChainSvg() {
  const [pts, setPts] = useState<{ x: number; y: number }[] | null>(null);
  return (
    <svg width="100%" height="100%" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid meet" style={{ overflow: 'visible' }}>
      <SVGPhysics
        path="M 15 30 C 110 150, 290 150, 385 30"
        segmentCount={16}
        physics={true}
        onUpdate={setPts}
      />
      {pts && pts.length > 1 && (
        <>
          <polyline
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {pts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={i === 0 || i === pts.length - 1 ? 5 : 3}
              fill={i === 0 || i === pts.length - 1 ? 'var(--accent-2)' : 'var(--accent)'} />
          ))}
        </>
      )}
    </svg>
  );
}

export function SvgChain() {
  return (
    <div className="chain-wrap" style={{ height: '100%', padding: '10px 20px', position: 'relative' }}>
      <ChainSvg />
      <div style={{
        position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)',
        fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-dim)',
        pointerEvents: 'none', whiteSpace: 'nowrap',
      }}>
        SVGPhysics · 16-body revolute chain
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Particle morph — animate={{x,y}} becomes real physics targets      */
/* ------------------------------------------------------------------ */
function ringTargets(n: number, cx: number, cy: number, r: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}
function gridTargets(n: number, cx: number, cy: number, w: number, h: number) {
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => ({
    x: cx - w / 2 + (i % cols) * (w / cols) + w / cols / 2,
    y: cy - h / 2 + Math.floor(i / cols) * (h / rows) + h / rows / 2,
  }));
}
function waveTargets(n: number, cx: number, cy: number, w: number) {
  return Array.from({ length: n }, (_, i) => ({
    x: cx - w / 2 + (i / (n - 1)) * w,
    y: cy + Math.sin(i * 0.55) * 34,
  }));
}

export function ParticleMorph() {
  const [mode, setMode] = useState<'grid' | 'ring' | 'wave'>('grid');
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 420, h: 210 });

  React.useEffect(() => {
    const measure = () => {
      if (ref.current) setSize({ w: ref.current.clientWidth, h: ref.current.clientHeight });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const N = 48;
  const cx = size.w / 2;
  const cy = size.h / 2;
  const targets = useMemo(() => {
    if (mode === 'ring') return ringTargets(N, cx, cy, Math.min(size.w, size.h) * 0.36);
    if (mode === 'wave') return waveTargets(N, cx, cy, size.w * 0.8);
    return gridTargets(N, cx, cy, size.w * 0.72, size.h * 0.66);
  }, [mode, size, N]);

  return (
    <div ref={ref} style={{ position: 'relative', height: '100%', width: '100%' }}>
      {targets.map((t, i) => (
        <vibe.div
          key={i}
          physics="dynamic"
          linearDamping={0.4}
          angularDamping={0.6}
          animate={{ x: t.x, y: t.y }}
          transition={{ visualDuration: 0.9, bounce: 0.28 }}
          style={{
            position: 'absolute',
            width: 10, height: 10, borderRadius: '50%',
            background: 'rgba(0,229,199,0.7)',
            boxShadow: '0 0 8px rgba(0,229,199,0.5)',
            pointerEvents: 'none',
          }}
        />
      ))}
      <div style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8 }}>
        {(['grid', 'ring', 'wave'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`theme-pill ${mode === m ? 'active' : ''}`}
            style={{ padding: '6px 14px', fontSize: '0.78rem' }}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Scroll-reactive widgets — fast scrolling shakes the physics world  */
/* ------------------------------------------------------------------ */
export function ScrollZone() {
  const zoneRef = useRef<HTMLDivElement>(null);
  const [items] = useState(() => Array.from({ length: 14 }, (_, i) => i));
  return (
    <div className="scroll-zone" ref={zoneRef}>
      {items.map((i) => (
        <VibeParallaxLayer key={i} depth={0.4 + (i % 4) * 0.25} intensity={30}>
          <div style={{
            padding: '10px 14px', marginBottom: 8, borderRadius: 10,
            background: 'var(--surface-2)', border: '1px solid var(--border)',
            fontFamily: 'var(--mono)', fontSize: '0.8rem', color: 'var(--text-dim)',
          }}>
            layer_{String(i).padStart(2, '0')} · depth {(0.4 + (i % 4) * 0.25).toFixed(2)}
          </div>
        </VibeParallaxLayer>
      ))}
      <div className="scroll-hint">scroll fast — ScrollPhysics shakes every body on the page</div>
    </div>
  );
}
