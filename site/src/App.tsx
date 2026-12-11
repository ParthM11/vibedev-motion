import React from 'react';
import {
  VibeProvider,
  PhysicsProvider,
  vibe,
  ScrollPhysics,
  VibeProgress,
  VibeHorizontalScroll,
  stagger,
} from 'vibedev-motion';
import { GravityButtons, DragCards, FlipGrid, ThemeLab } from './demos/core';
import { ExitList, ReorderDemo, RevealStack } from './demos/lists';
import { SvgChain, ParticleMorph, ScrollZone } from './demos/fx';

/* ------------------------------------------------------------------ */
/*  Nav + ticker                                                       */
/* ------------------------------------------------------------------ */
function Nav() {
  return (
    <nav className="nav">
      <div className="container nav-inner">
        <a className="logo" href="#top"><span className="logo-mark" />vibedev-motion</a>
        <div className="nav-links">
          <a href="#playground">playground</a>
          <a href="/examples">examples</a>
          <a href="#features">features</a>
          <a href="#install">install</a>
          <a href="#api">api</a>
        </div>
        <a className="nav-cta" href="#install">npm i vibedev-motion</a>
      </div>
    </nav>
  );
}

function Ticker() {
  const words = ['rigid-body physics', 'impulse-flip', 'rapier wasm', '60hz fixed-step', 'motionvalues', 'zero re-renders', 'cursor gravity', 'physics exits'];
  const row = [...words, ...words];
  return (
    <div className="ticker">
      <div className="ticker-track">
        {row.map((w, i) => (
          <span key={i}>{i % 2 === 0 ? <b>{w}</b> : w}<span style={{ margin: '0 28px', color: 'var(--border)' }}>✦</span></span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Hero — live physics playground right in the header                */
/* ------------------------------------------------------------------ */
function HeroOrbs() {
  const orbs = [
    { c: 'var(--accent)', s: 64, x: 60, y: -140, r: 0.75 },
    { c: 'var(--accent-2)', s: 44, x: 190, y: -60, r: 0.6 },
    { c: 'var(--accent-3)', s: 38, x: 330, y: -190, r: 0.8 },
    { c: '#ffd166', s: 28, x: 460, y: -110, r: 0.65 },
    { c: 'var(--accent)', s: 22, x: 250, y: -230, r: 0.9 },
  ];
  return (
    <div className="hero-visual">
      {/* floor */}
      <vibe.div
        physics="fixed"
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: 18,
          background: 'linear-gradient(180deg, rgba(0,229,199,0.22), rgba(0,229,199,0.05))',
          borderTop: '1px solid rgba(0,229,199,0.35)',
        }}
      />
      {orbs.map((o, i) => (
        <vibe.div
          key={i}
          physics={true}
          drag
          initial={{ x: o.x, y: o.y }}
          restitution={o.r}
          friction={0.35}
          linearDamping={0.25}
          className="orb"
          style={{
            width: o.s, height: o.s,
            background: o.c,
            boxShadow: `0 0 ${o.s / 2}px ${o.c}66`,
            position: 'absolute',
          }}
        />
      ))}
      <div style={{
        position: 'absolute', bottom: 26, left: '50%', transform: 'translateX(-50%)',
        fontFamily: 'var(--mono)', fontSize: '0.75rem', color: 'var(--text-dim)',
        pointerEvents: 'none',
      }}>
        live rapier world — drag the orbs
      </div>
    </div>
  );
}

function Hero() {
  return (
    <header className="hero" id="top">
      <div className="container">
        <div className="hero-badge"><span className="dot" /> v1.25 · rapier wasm · framer motion</div>
        <h1>
          UI that <span className="grad">obeys physics</span>,<br />not keyframes.
        </h1>
        <p>
          VibeDev Motion runs a real rigid-body simulation under your React tree.
          Elements collide, get thrown, magnetize to your cursor, and rearrange
          themselves with Impulse-FLIP — the layout animation Framer Motion
          never had.
        </p>
        <div className="hero-actions">
          <a href="#playground" className="btn btn-primary">Open the playground</a>
          <a href="#install" className="btn">npm install</a>
        </div>
        <HeroOrbs />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  Demo card wrapper                                                  */
/* ------------------------------------------------------------------ */
function DemoCard({ title, sub, chips, children, wide, tall }: any) {
  return (
    <div className={`demo-card ${wide ? 'wide' : ''}`}>
      <div className="demo-title">{title}</div>
      <div className="demo-sub">{sub}</div>
      <div className={`demo-stage ${tall ? 'tall' : ''}`}>{children}</div>
      {chips && (
        <div className="demo-foot">
          {chips.map((c: string, i: number) => (
            <span key={i} className={`chip ${i === 0 ? 'accent' : ''}`}>{c}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sections                                                           */
/* ------------------------------------------------------------------ */
function Playground() {
  return (
    <section className="section" id="playground">
      <div className="container">
        <div className="section-head">
          <div className="section-tag">01 // live demos — every one is the real library</div>
          <h2>The Playground</h2>
          <p>Everything below is running on the actual <code>vibedev-motion</code> package installed from this repo. No mocks.</p>
        </div>
        <div className="demo-grid">
          <DemoCard title="Cursor Gravity" sub="Bodies magnetize toward the pointer — real forces, real momentum." chips={['gravityUI', 'useBody']}>
            <GravityButtons />
          </DemoCard>

          <DemoCard title="Throwable Drag" sub="Drag is a spring target now. Flick to throw; bodies bounce and collide." chips={['drag', 'impulse']} tall>
            <DragCards />
          </DemoCard>

          <DemoCard title="Impulse-FLIP Grid" sub={'layout="physics" — cells shove each other with rigid-body collisions.'} chips={['layout', 'rapier']} wide>
            <FlipGrid />
          </DemoCard>

          <DemoCard title="Theme Engine" sub="apple / cyber / minimal / glitch presets rewrite every spring live." chips={['VibeProvider', 'setVibe']}>
            <ThemeLab />
          </DemoCard>

          <DemoCard title="Particle Morph" sub="animate={{x,y}} becomes physics targets — 48 bodies snap into formations." chips={['animate→target', '48 bodies']} tall>
            <ParticleMorph />
          </DemoCard>

          <DemoCard title="SVG Rope" sub="An SVG path simulated as a pinned chain of Rapier bodies." chips={['SVGPhysics', 'joints']} tall>
            <SvgChain />
          </DemoCard>

          <DemoCard title="physicsExit" sub="Deleted items are ejected by gravity and spin off — no exit tween." chips={['AnimatePresence', 'physicsExit']}>
            <ExitList />
          </DemoCard>

          <DemoCard title="Reorder" sub="Drag to reorder — theme-aware springs, physics upgrade available." chips={['Reorder.Group']}>
            <ReorderDemo />
          </DemoCard>

          <DemoCard title="Scroll-Reactive" sub="Fast page scroll injects impulses into every dynamic body." chips={['ScrollPhysics', 'useVibeScroll']} wide>
            <ScrollZone />
          </DemoCard>

          <DemoCard title="Scroll Reveals" sub="VibeReveal entries inherit the active preset's physics." chips={['VibeReveal', 'whileInView']}>
            <RevealStack />
          </DemoCard>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function HorizontalGallery() {
  return (
    <section style={{ padding: '40px 0 90px' }}>
      <div className="container">
        <div className="section-head" style={{ marginBottom: 30 }}>
          <div className="section-tag">02 // scroll choreography</div>
          <h2 style={{ fontSize: '1.7rem' }}>Pinned horizontal scroll</h2>
        </div>
        <VibeHorizontalScroll intensity={1} gap={24} containerHeight="260vh">
          {['Momentum', 'Inertia', 'Collision', 'Velocity', 'Impulse'].map((w) => (
            <div key={w} style={{
              height: '60vh', borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.4rem', fontWeight: 700, letterSpacing: '-0.02em',
              background: 'linear-gradient(140deg, rgba(124,108,255,0.16), rgba(0,229,199,0.10))',
              border: '1px solid var(--border)', color: 'var(--text-dim)',
            }}>
              {w}
            </div>
          ))}
        </VibeHorizontalScroll>
      </div>
    </section>
  );
}

function Features() {
  const feats = [
    ['🧠', 'Dual-core engine', 'Rapier WASM simulates at a fixed 60 Hz while Framer Motion owns the React tree. One shared heartbeat, zero per-frame re-renders.'],
    ['🧲', 'Impulse-FLIP', 'Layout changes become forces. Grid reorders make cells physically shove each other — collisions, not tweens.'],
    ['🎯', 'animate → physics', 'animate={{x,y}} targets become spring-tracked body positions. Declarative API, physical result.'],
    ['🖱️', 'Force-based drag', 'Pointer becomes a spring target. Flick to throw; momentum, restitution and friction all apply.'],
    ['🌈', 'Theme presets', 'apple / cyber / minimal / glitch — one context switch re-tunes every spring in the tree.'],
    ['📦', 'Graceful core', 'No providers? vibe.* is just motion.*. Physics upgrades transparently when Rapier loads.'],
  ];
  return (
    <section className="section" id="features" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="section-head">
          <div className="section-tag">03 // why vibedev</div>
          <h2>Not a wrapper. An engine.</h2>
          <p>motion.dev orchestrates tweens. VibeDev Motion orchestrates forces.</p>
        </div>
        <div className="feature-grid">
          {feats.map(([ico, t, d]) => (
            <div className="feature" key={t}>
              <div className="ico">{ico}</div>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function CodeSection({ title, code }: { title: string; code: string }) {
  return (
    <div>
      <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>{title}</h3>
      <div className="code-block" dangerouslySetInnerHTML={{ __html: highlight(code) }} />
    </div>
  );
}

function highlight(src: string) {
  return src
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(\/\/[^\n]*)/g, '<span class="c">$1</span>')
    .replace(/(import[^\n]*|from '[^']*')/g, '<span class="k">$1</span>')
    .replace(/('[^']*')/g, '<span class="s">$1</span>')
    .replace(/\b(const|let|return|function|export|default|new|true|false|null)\b/g, '<span class="k">$1</span>')
    .replace(/\b(vibe|motion|VibeProvider|PhysicsProvider|useBody|useGravityUI|useVibeScroll)\b/g, '<span class="f">$1</span>');
}

function Install() {
  return (
    <section className="section" id="install" style={{ paddingTop: 30 }}>
      <div className="container">
        <div className="section-head">
          <div className="section-tag">04 // get started</div>
          <h2>Three components. Infinite physics.</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 22 }}>
          <CodeSection title="1 · Install" code={`npm install vibedev-motion
npm install @dimforge/rapier2d framer-motion`} />
          <CodeSection title="2 · Wrap your app" code={`import { VibeProvider, PhysicsProvider, vibe } from 'vibedev-motion';

<VibeProvider initialVibe="apple">
  <PhysicsProvider>
    <App />
  </PhysicsProvider>
</VibeProvider>`} />
          <CodeSection title="3 · Drop in physics" code={`<vibe.div
  physics={true}
  drag
  layout="physics"
  transition={{ visualDuration: 0.5, bounce: 0.3 }}
  animate={{ x: targetX, y: targetY }}
  gravityUI={{ strength: 1.4, range: 300 }}
>
  I obey physics now.
</vibe.div>`} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function ApiSection() {
  const hooks = [
    ['useBody', 'Link any element to a Rapier rigid body. Returns MotionValues + impulse/target controls.'],
    ['usePhysicsDrag', 'Pointer-as-spring-target dragging with grab offset, axis lock & constraints.'],
    ['useVibeScroll', 'Scroll metrics + velocity + optional spring smoothing.'],
    ['useVibeInView', 'Viewport detection that can fire world impulses / gravity shifts.'],
    ['useVibeLayout', 'Standalone FLIP layout hook with theme springs.'],
    ['useGravityUI', 'Cursor-magnetism springs (standalone version).'],
    ['useAutoExperience', 'Zero-config DOM scanner — retrofits magnetism onto selectors.'],
    ['useEnvironmentalLight', 'Cursor-as-light-source: dynamic box-shadows via CSS vars.'],
  ];
  const components = [
    ['vibe.*', 'Proxy over ~100 HTML/SVG tags — motion.* with physics superpowers.'],
    ['PhysicsProvider', 'Owns the Rapier world: fixed 60 Hz stepping + shared sync.'],
    ['VibeProvider', 'Theme engine: apple / cyber / minimal / glitch presets.'],
    ['AnimatePresence', 'physicsExit ejects bodies with momentum on removal.'],
    ['Reorder', 'Drag-to-reorder with theme physics (Impulse-FLIP upgrade).'],
    ['ScrollPhysics', 'Scroll velocity → continuous force on every dynamic body.'],
    ['VibeChain', 'SVG path simulated as a pinned rigid-body chain.'],
    ['VibeReveal', 'whileInView reveals driven by the active preset.'],
    ['VibeProgress / VibeParallaxLayer / VibeHorizontalScroll', 'Scroll-choreography primitives.'],
  ];
  return (
    <section className="section" id="api" style={{ paddingTop: 20 }}>
      <div className="container">
        <div className="section-head">
          <div className="section-tag">05 // api surface</div>
          <h2>Everything is typed, everything is tree-shakeable</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 22 }}>
          <div className="api-wrap">
            <table className="api-table">
              <thead><tr><th>Hook</th><th>What it does</th></tr></thead>
              <tbody>
                {hooks.map(([n, d]) => <tr key={n}><td><code>{n}</code></td><td style={{ color: 'var(--text-dim)' }}>{d}</td></tr>)}
              </tbody>
            </table>
          </div>
          <div className="api-wrap">
            <table className="api-table">
              <thead><tr><th>Component</th><th>What it does</th></tr></thead>
              <tbody>
                {components.map(([n, d]) => <tr key={n}><td><code>{n}</code></td><td style={{ color: 'var(--text-dim)' }}>{d}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
        <p style={{ marginTop: 18, color: 'var(--text-dim)', fontSize: '0.85rem' }}>
          Plus the full <code>framer-motion</code> API re-exported — <code>motion.*</code>,{' '}
          <code>useScroll</code>, <code>useSpring</code>, <code>stagger</code>, <code>VIBE_PRESETS</code>.
        </p>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="logo"><span className="logo-mark" style={{ width: 22, height: 22 }} /> vibedev-motion</div>
        <div>MIT © Synthron AI Technologies — built for the next generation of the web.</div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '0.78rem' }}>rapier2d · 60hz fixed-step · motionvalues</div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
export default function App() {
  return (
    <VibeProvider initialVibe="apple">
      <PhysicsProvider>
        <VibeProgress color="linear-gradient(90deg, var(--acid), var(--accent-2))" height={3} />
        <ScrollPhysics intensity={0.5} />
        <Nav />
        <Hero />
        <Ticker />
        <Playground />
        <HorizontalGallery />
        <Features />
        <Install />
        <ApiSection />
        <Footer />
      </PhysicsProvider>
    </VibeProvider>
  );
}
