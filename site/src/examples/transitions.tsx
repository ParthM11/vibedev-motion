import React, { useState } from 'react';
import { vibe, AnimatePresence, motion } from 'vibedev-motion';

/* PhysicsTabs — switching tabs plays Impulse-FLIP on the incoming panel and
   physicsExit-ejects the outgoing one. A page-transition primitive built
   on real rigid bodies. */
const TABS = [
  { id: 'alpha', label: 'α alpha', body: 'The incoming panel is FLIP-launched: it measures its layout slot, teleports the Rapier body by the delta, then springs back — Impulse-FLIP.' },
  { id: 'beta', label: 'β beta', body: 'The outgoing panel is not tweened away — physicsExit applies an impulse and angular velocity, so it tumbles off under gravity.' },
  { id: 'gamma', label: 'γ gamma', body: 'No keyframes were harmed. Every transition you see is a force, a collision, or a spring-tracked target.' },
];

export function PhysicsTabs() {
  const [tab, setTab] = useState(0);
  const t = TABS[tab];
  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {TABS.map((tb, i) => (
          <button
            key={tb.id}
            onClick={() => setTab(i)}
            style={{
              fontFamily: 'var(--mono)', fontSize: '0.78rem', cursor: 'pointer',
              padding: '8px 16px', borderRadius: 999,
              border: i === tab ? '1px solid var(--acid)' : '1px solid var(--border)',
              background: i === tab ? 'var(--acid-dim)' : 'var(--surface)',
              color: i === tab ? 'var(--acid)' : 'var(--text-dim)',
              transition: 'all 0.2s',
            }}
          >
            {tb.label}
          </button>
        ))}
      </div>
      <div style={{ position: 'relative', height: 120, overflow: 'hidden' }}>
        <AnimatePresence physicsExit>
          <vibe.div
            key={t.id}
            physics
            layout="physics"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ visualDuration: 0.5, bounce: 0.25 }}
            style={{
              position: 'absolute', left: 0, right: 0, top: 0,
              padding: '22px 24px', borderRadius: 14,
              border: '1px solid var(--border)', background: 'var(--surface-2)',
              fontSize: '0.92rem', color: 'var(--text-dim)', lineHeight: 1.6,
            }}
          >
            {t.body}
          </vibe.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* DeleteToWin — removing the last item triggers a full physicsExit chain */
export function DeleteToWin() {
  const [items, setItems] = useState(['kepler', 'newton', 'einstein', 'turing']);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', padding: 14 }}>
      <AnimatePresence physicsExit>
        {items.map((name) => (
          <vibe.div
            key={name}
            physics
            layout="physics"
            transition={{ visualDuration: 0.4, bounce: 0.3 }}
            style={{
              padding: '12px 16px', borderRadius: 10,
              border: '1px solid var(--border)', background: 'var(--surface-2)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              fontFamily: 'var(--mono)', fontSize: '0.85rem',
            }}
          >
            <span>{name}</span>
            <button
              className="del"
              onClick={() => setItems((p) => p.filter((i) => i !== name))}
            >×</button>
          </vibe.div>
        ))}
      </AnimatePresence>
      {items.length === 0 && (
        <motion.button
          className="btn btn-primary"
          style={{ alignSelf: 'center' }}
          onClick={() => setItems(['kepler', 'newton', 'einstein', 'turing'])}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        >
          respawn legends
        </motion.button>
      )}
    </div>
  );
}
