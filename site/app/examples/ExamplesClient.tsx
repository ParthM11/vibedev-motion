'use client';
import { VibeProvider, PhysicsProvider, ScrollPhysics } from 'vibedev-motion';
import { EXAMPLES, ExampleCard } from '../../src/examples';
import Link from 'next/link';

export default function ExamplesClient() {
  return (
    <VibeProvider initialVibe="apple">
      <PhysicsProvider>
        <ScrollPhysics intensity={0.4} />
        <nav className="nav">
          <div className="container nav-inner">
            <Link className="logo" href="/"><span className="logo-mark" />vibedev-motion</Link>
            <div className="nav-links">
              <Link href="/">home</Link>
              <Link href="/examples">examples</Link>
            </div>
            <Link className="nav-cta" href="/#install">npm i vibedev-motion</Link>
          </div>
        </nav>
        <div className="container" style={{ paddingTop: 60, paddingBottom: 120 }}>
          <div className="section-head" style={{ marginBottom: 50 }}>
            <div className="section-tag">// examples — every demo is live</div>
            <h1 style={{ fontSize: 'clamp(2.2rem,5vw,3.6rem)', letterSpacing: '-0.04em', lineHeight: 1.02, marginBottom: 14 }}>
              Examples that <span style={{ background: 'linear-gradient(100deg, var(--acid), var(--accent-2))', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>hit harder</span>.
            </h1>
            <p>
              The motion.dev example taxonomy — text, buttons, cursor, gallery, FX,
              transitions, loading, scroll, layout — rebuilt on rigid-body physics.
              Anything marked <span className="chip accent" style={{ fontSize: '0.68rem' }}>physics</span> is running real Rapier bodies.
            </p>
            <Link href="/" style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem', color: 'var(--acid)', marginTop: 10, display: 'inline-block' }}>← back to homepage</Link>
          </div>

          {EXAMPLES.map((cat) => (
            <section key={cat.name} style={{ marginBottom: 80 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginBottom: 8, flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '1.5rem', letterSpacing: '-0.02em' }}>{cat.name}</h2>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '0.78rem', color: 'var(--text-dim)' }}>{cat.blurb}</span>
              </div>
              <div style={{ height: 1, background: 'var(--border)', marginBottom: 26 }} />
              <div className="demo-grid">
                {cat.items.map((ex) => (
                  <ExampleCard key={ex.title} ex={ex} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </PhysicsProvider>
    </VibeProvider>
  );
}
