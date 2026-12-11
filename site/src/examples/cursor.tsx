import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, vibe } from 'vibedev-motion';

/* CursorLens — a spring-lagged ring that trails the pointer (desktop) */
export function CursorLens() {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState({ x: -100, y: -100, inside: false });
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 260, damping: 24, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 260, damping: 24, mass: 0.6 });
  const scale = useSpring(useMotionValue(1), { stiffness: 300, damping: 20 });
  React.useEffect(() => {
    const move = (e: MouseEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      x.set(e.clientX - r.left);
      y.set(e.clientY - r.top);
    };
    const enter = () => scale.set(1.6);
    const leave = () => scale.set(1);
    window.addEventListener('mousemove', move);
    ref.current?.addEventListener('mouseenter', enter);
    ref.current?.addEventListener('mouseleave', leave);
    return () => window.removeEventListener('mousemove', move);
  }, []);
  return (
    <div
      ref={ref}
      style={{
        position: 'relative', width: '100%', height: 220, borderRadius: 14,
        border: '1px dashed var(--border)', overflow: 'hidden',
        background: 'radial-gradient(300px 160px at 50% 40%, rgba(216,255,62,0.05), transparent)',
      }}
    >
      <motion.div
        style={{
          position: 'absolute', left: 0, top: 0, x: sx, y: sy, scale,
          width: 44, height: 44, marginLeft: -22, marginTop: -22,
          borderRadius: '50%', border: '1.5px solid var(--acid)',
          boxShadow: '0 0 20px var(--glow)', pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)', fontFamily: 'var(--mono)', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
        move your cursor — spring lag
      </div>
    </div>
  );
}

/* MagneticCard — whole card leans toward the pointer with 3D-ish parallax */
export function MagneticCard() {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 140, damping: 16 });
  const sry = useSpring(ry, { stiffness: 140, damping: 16 });
  return (
    <motion.div
      ref={ref}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        rx.set(((e.clientY - r.top) / r.height - 0.5) * -14);
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 14);
      }}
      onMouseLeave={() => { rx.set(0); ry.set(0); }}
      style={{
        rotateX: srx, rotateY: sry, transformPerspective: 700,
        width: '100%', height: 190, borderRadius: 16,
        border: '1px solid var(--border)', background: 'var(--surface-2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--mono)', fontSize: '0.85rem', color: 'var(--text-dim)',
      }}
    >
      hover — the card tilts
    </motion.div>
  );
}

/* DockMagnify — macOS-style magnification dock (pure motion values) */
export function DockMagnify() {
  const mouseX = useMotionValue(Infinity);
  const icons = ['◈', '✦', '◉', '⬢', '✧'];
  return (
    <div
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      style={{
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 14,
        height: 120, borderRadius: 16, border: '1px dashed var(--border)',
        background: 'var(--surface)', paddingBottom: 16,
      }}
    >
      {icons.map((ic) => (
        <DockIcon key={ic} mouseX={mouseX} icon={ic} />
      ))}
    </div>
  );
}

function DockIcon({ mouseX, icon }: { mouseX: any; icon: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const dist = useTransform(mouseX, (val: number) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });
  const sizeSync = useTransform(dist, [-120, 0, 120], [44, 68, 44]);
  const size = useSpring(sizeSync, { mass: 0.1, stiffness: 180, damping: 12 });
  return (
    <motion.div
      ref={ref}
      style={{
        width: size, height: size, borderRadius: 14,
        background: 'linear-gradient(135deg, rgba(0,229,199,0.25), rgba(124,108,255,0.2))',
        border: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '1.2rem', color: 'var(--text)',
      }}
    >
      {icon}
    </motion.div>
  );
}
