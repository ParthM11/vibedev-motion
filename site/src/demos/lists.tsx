import React, { useState } from 'react';
import {
  vibe, AnimatePresence, Reorder, VibeReveal,
} from 'vibedev-motion';

/* ------------------------------------------------------------------ */
/*  physicsExit — deleted items are ejected by gravity, not tweened     */
/* ------------------------------------------------------------------ */
export function ExitList() {
  const [items, setItems] = useState(() =>
    Array.from({ length: 4 }, (_, i) => ({ id: i, label: `Payload ${String.fromCharCode(65 + i)}` }))
  );
  const nextId = React.useRef(items.length);

  const add = () => {
    const id = nextId.current++;
    setItems((p) => [...p, { id, label: `Payload ${String.fromCharCode(65 + (id % 26))}` }]);
  };
  const remove = (id: number) => setItems((p) => p.filter((i) => i.id !== id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="exit-list" style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <AnimatePresence physicsExit>
          {items.map((it) => (
            <vibe.div
              key={it.id}
              physics
              layout="physics"
              transition={{ visualDuration: 0.5, bounce: 0.2 }}
            >
              <div className="exit-item">
                <span style={{ fontFamily: 'var(--mono)', fontSize: '0.85rem' }}>{it.label}</span>
                <button className="del" onClick={() => remove(it.id)}>×</button>
              </div>
            </vibe.div>
          ))}
        </AnimatePresence>
      </div>
      <button className="exit-add" onClick={add}>+ spawn payload</button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Reorder — drag to reorder; items animate with vibe springs         */
/* ------------------------------------------------------------------ */
export function ReorderDemo() {
  const [items, setItems] = useState(['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon']);
  return (
    <Reorder.Group
      axis="y"
      values={items}
      onReorder={setItems}
      className="reorder-list"
      style={{ height: '100%' }}
    >
      {items.map((item) => (
        <Reorder.Item key={item} value={item} className="reorder-item">
          <span style={{ fontSize: '0.9rem' }}>{item}</span>
          <span className="reorder-handle">⠿</span>
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
}

/* ------------------------------------------------------------------ */
/*  VibeReveal — scroll-triggered entries themed by the active vibe    */
/* ------------------------------------------------------------------ */
export function RevealStack() {
  return (
    <div className="reveal-stack">
      <VibeReveal delay={0}>
        <div className="reveal-card"><strong>First contact</strong><br /><span style={{ color: 'var(--text-dim)', fontSize: '0.82rem' }}>whileInView + theme springs</span></div>
      </VibeReveal>
      <VibeReveal delay={0.12} direction="left">
        <div className="reveal-card"><strong>Directional entry</strong><br /><span style={{ color: 'var(--text-dim)', fontSize: '0.82rem' }}>slides in from the side</span></div>
      </VibeReveal>
      <VibeReveal delay={0.24} direction="right">
        <div className="reveal-card"><strong>Staggered reveal</strong><br /><span style={{ color: 'var(--text-dim)', fontSize: '0.82rem' }}>pairs with stagger() delays</span></div>
      </VibeReveal>
    </div>
  );
}
