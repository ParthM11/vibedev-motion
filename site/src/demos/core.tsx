import React, { useState, useRef } from 'react';
import { vibe, VibeProvider, PhysicsProvider, useVibeTheme } from 'vibedev-motion';

/* ------------------------------------------------------------------ */
/*  Magnetic gravity buttons — cursor pulls bodies toward pointer      */
/* ------------------------------------------------------------------ */
export function GravityButtons() {
  return (
    <div className="stage-center" style={{ minHeight: 220 }}>
      <vibe.button physics={true} className="phys-btn" gravityUI={{ strength: 1.4, range: 260 }}>
        Magnetic
      </vibe.button>
      <vibe.button physics={true} className="phys-btn" gravityUI={{ strength: 2.2, range: 320, axis: 'x' }}>
        X-Axis Only
      </vibe.button>
      <vibe.button physics={true} className="phys-btn" style={{ background: 'rgba(255,92,138,0.15)', borderColor: 'rgba(255,92,138,0.4)' }} gravityUI={{ strength: 1.8, range: 340 }}>
        Strong Pull
      </vibe.button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Throwable physics cards — flick them, they bounce on the floor     */
/* ------------------------------------------------------------------ */
export function DragCards() {
  const stageRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={stageRef} className="demo-stage tall" style={{ position: 'relative' }}>
      {/* floor: static collider spanning the stage bottom */}
      <vibe.div
        physics="fixed"
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: 16,
          background: 'rgba(0,229,199,0.15)', borderTop: '1px solid rgba(0,229,199,0.4)',
        }}
      />
      <div className="stage-center" style={{ height: '100%', alignItems: 'flex-start', paddingTop: 30 }}>
        <vibe.div physics={true} drag className="phys-card" restitution={0.7} friction={0.4}>A</vibe.div>
        <vibe.div physics={true} drag className="phys-card" style={{ background: 'linear-gradient(160deg, rgba(255,92,138,0.3), rgba(124,108,255,0.2))', borderColor: 'rgba(255,92,138,0.45)' }} restitution={0.5}>
          B
        </vibe.div>
        <vibe.div physics={true} drag="x" className="phys-card" style={{ background: 'linear-gradient(160deg, rgba(255,209,102,0.25), rgba(0,229,199,0.15))', borderColor: 'rgba(255,209,102,0.4)' }}>
          C
        </vibe.div>
      </div>
      <div className="scroll-hint" style={{ bottom: 22 }}>drag &amp; flick — they bounce off the floor</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Impulse-FLIP grid — layout="physics" makes cells collide           */
/* ------------------------------------------------------------------ */
export function FlipGrid() {
  const [items, setItems] = useState(() => Array.from({ length: 12 }, (_, i) => i));
  const shuffle = () => setItems((p) => [...p].sort(() => Math.random() - 0.5));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '10px 0' }}>
      <div className="flip-grid">
        {items.map((n) => (
          <vibe.div
            key={n}
            layout="physics"
            transition={{ visualDuration: 0.55, bounce: 0.25 }}
            className="flip-cell"
            style={{ position: 'relative' }}
          >
            {n}
          </vibe.div>
        ))}
      </div>
      <button className="btn btn-primary" onClick={shuffle} style={{ padding: '10px 22px', fontSize: '0.88rem' }}>
        Shuffle physics
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Theme lab — switch vibe presets, watch the spring ball             */
/* ------------------------------------------------------------------ */
const VIBES = ['apple', 'cyber', 'minimal', 'glitch'] as const;

function ThemeLabInner() {
  const { vibe: theme, setVibe } = useVibeTheme();
  const [x, setX] = useState(60);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '16px 18px', width: '100%' }}>
      <div className="theme-row" style={{ padding: 0 }}>
        {VIBES.map((v) => (
          <button
            key={v}
            className={`theme-pill ${theme.type === v ? 'active' : ''}`}
            onClick={() => setVibe(v)}
          >
            {v}
          </button>
        ))}
        <div className="theme-spring" />
      </div>
      <div className="spring-track">
        <vibe.div
          physics={true}
          animate={{ x }}
          transition={{ visualDuration: 0.7, bounce: theme.type === 'glitch' ? 0.7 : 0.35 }}
          className="spring-dot"
        />
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <input
          type="range" min={10} max={85} value={x}
          onChange={(e) => setX(Number(e.target.value))}
          style={{ flex: 1, accentColor: 'var(--accent)' }}
        />
        <span className="chip accent">x = {x}%</span>
      </div>
      <div className="spring-params" style={{ justifyContent: 'space-between' }}>
        <span>stiffness {theme.physics.stiffness}</span>
        <span>damping {theme.physics.damping}</span>
        <span>mass {theme.physics.mass}</span>
      </div>
    </div>
  );
}

export function ThemeLab() {
  return (
    <VibeProvider>
      <ThemeLabInner />
    </VibeProvider>
  );
}
