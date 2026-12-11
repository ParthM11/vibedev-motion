import React, { useEffect, useState } from 'react';
import { motion, useInView, stagger } from 'vibedev-motion';

/* SplitReveal — per-character spring reveal on scroll into view */
export function SplitReveal({ text = 'physics in every pixel' }: { text?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const chars = text.split('');
  return (
    <div ref={ref} style={{ fontSize: '1.9rem', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
      {chars.map((c, i) => (
        <motion.span
          key={i}
          style={{ display: 'inline-block' }}
          initial={{ y: '110%', opacity: 0, rotate: 6 }}
          animate={inView ? { y: 0, opacity: 1, rotate: 0 } : {}}
          transition={{ type: 'spring', visualDuration: 0.7, bounce: 0.35, delay: i * 0.025 }}
        >
          {c === ' ' ? ' ' : c}
        </motion.span>
      ))}
    </div>
  );
}

/* TextScramble — decode effect, classic motion.dev text example */
const GLYPHS = '!<>-_\\/[]{}—=+*^?#________';
export function TextScramble({ text = 'VIBEV.DEV' }: { text?: string }) {
  const [out, setOut] = useState(text.replace(/./g, ' '));
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    let frame = 0;
    const total = text.length * 4;
    const id = setInterval(() => {
      frame++;
      setOut(
        text
          .split('')
          .map((c, i) => {
            if (c === ' ') return ' ';
            if (frame / 4 > i) return c;
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join('')
      );
      if (frame > total) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [inView, text]);
  return (
    <div ref={ref} style={{ fontFamily: 'var(--mono)', fontSize: '2rem', fontWeight: 600, letterSpacing: '0.08em', color: 'var(--acid)' }}>
      {out}
    </div>
  );
}

/* WaveText — infinite per-letter wave via variants + repeat */
export function WaveText({ text = 'wave' }: { text?: string }) {
  const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.06, repeat: Infinity, repeatDelay: 0.6 } },
  };
  const letter = {
    hidden: { y: 0, opacity: 0.45 },
    show: {
      y: [0, -14, 0],
      opacity: [0.45, 1, 0.45],
      transition: { duration: 1.4, ease: 'easeInOut' as const },
    },
  };
  return (
    <motion.div
      variants={container} initial="hidden" animate="show"
      style={{ fontSize: '2.4rem', fontWeight: 700, letterSpacing: '-0.02em', display: 'flex' }}
    >
      {text.split('').map((c, i) => (
        <motion.span key={i} variants={letter} style={{ display: 'inline-block' }}>{c}</motion.span>
      ))}
    </motion.div>
  );
}

/* RollingText — vertical roll on hover (odometer style) */
export function RollingText() {
  const words = ['smooth', 'physical', 'alive'];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % words.length), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <div style={{ fontSize: '1.6rem', fontWeight: 600, height: '1.4em', overflow: 'hidden' }}>
      <motion.div
        animate={{ y: `-${i * 100}%` }}
        transition={{ type: 'spring', visualDuration: 0.6, bounce: 0.25 }}
        style={{ display: 'flex', flexDirection: 'column' }}
      >
        {words.map((w) => (
          <span key={w} style={{ height: '1.4em', color: 'var(--acid)' }}>{w}</span>
        ))}
      </motion.div>
    </div>
  );
}
