import React from 'react';
import { SplitReveal, TextScramble, WaveText, RollingText } from './text';
import { MagneticButton, PhysicsFlick, LikeBurst, TogglePhysics } from './buttons';
import { CursorLens, MagneticCard, DockMagnify } from './cursor';
import { DraggableGallery, Coverflow } from './gallery';
import { PhysicsConfetti, Shockwave } from './fx';
import { PhysicsTabs, DeleteToWin } from './transitions';
import { PhysicsLoader, PulseDots, VelocitySkew } from './loading';
import { GravityButtons, DragCards, FlipGrid, ThemeLab } from '../demos/core';
import { ExitList, ReorderDemo, RevealStack } from '../demos/lists';
import { SvgChain, ParticleMorph, ScrollZone } from '../demos/fx';

export interface Example {
  title: string;
  desc: string;
  code: string;
  Demo: React.ComponentType;
  physics?: boolean;
}

export interface ExampleCategory {
  name: string;
  blurb: string;
  items: Example[];
}

export const EXAMPLES: ExampleCategory[] = [
  {
    name: 'Text',
    blurb: 'Per-character springs, decode effects, infinite waves.',
    items: [
      { title: 'Split reveal', desc: 'Characters spring up out of a mask, staggered.', physics: false,
        code: `<motion.span initial={{ y: '110%' }} animate={{ y: 0 }}\n  transition={{ type: 'spring', visualDuration: .7, bounce: .35 }} />`,
        Demo: SplitReveal },
      { title: 'Text scramble', desc: 'Decode effect on scroll into view.', physics: false,
        code: `useInView(ref, { once: true }) → interval swaps glyphs until resolved`,
        Demo: TextScramble },
      { title: 'Wave text', desc: 'Infinite per-letter y-wave via variants.', physics: false,
        code: `variants + staggerChildren + repeat: Infinity`,
        Demo: WaveText },
      { title: 'Rolling text', desc: 'Odometer roll between words.', physics: false,
        code: `animate={{ y: '-100%' }} spring`,
        Demo: RollingText },
    ],
  },
  {
    name: 'Buttons & inputs',
    blurb: 'Magnetic pulls, physics flick, particle bursts, spring toggles.',
    items: [
      { title: 'Magnetic button', desc: 'Cursor pulls the button with spring lag.', physics: false,
        code: `onMouseMove → useMotionValue → useSpring → style={{x,y}}`,
        Demo: MagneticButton },
      { title: 'Physics flick', desc: 'A real body you can grab and throw vertically.', physics: true,
        code: `<vibe.button physics drag="y" restitution={0.6} />`,
        Demo: PhysicsFlick },
      { title: 'Confetti burst', desc: 'Click fires 10 real rigid bodies.', physics: true,
        code: `setBurst → <vibe.div physics animate={{x,y}} /> × 10`,
        Demo: LikeBurst },
      { title: 'Physics toggle', desc: 'Knob is a Rapier body with Impulse-FLIP.', physics: true,
        code: `<vibe.div physics layout="physics" animate={{ x: on ? 44 : 0 }} />`,
        Demo: TogglePhysics },
    ],
  },
  {
    name: 'Cursor',
    blurb: 'Spring-lagged lenses, 3D tilt, magnification docks.',
    items: [
      { title: 'Cursor lens', desc: 'A ring trails the pointer with spring physics.', physics: false,
        code: `useMotionValue + useSpring(stiffness 260)`,
        Demo: CursorLens },
      { title: 'Magnetic card', desc: 'Card tilts in 3D toward the pointer.', physics: false,
        code: `rotateX/rotateY springs + transformPerspective`,
        Demo: MagneticCard },
      { title: 'Dock magnify', desc: 'macOS-style magnification dock.', physics: false,
        code: `useTransform(distance → [44,68,44]) → useSpring`,
        Demo: DockMagnify },
      { title: 'Gravity field', desc: 'Bodies magnetize to the cursor — real forces.', physics: true,
        code: `<vibe.div physics gravityUI={{ strength: 1.2, range: 260 }} />`,
        Demo: GravityButtons },
    ],
  },
  {
    name: 'Gallery',
    blurb: 'Draggable physics cards and 3D coverflow.',
    items: [
      { title: 'Physics gallery', desc: 'Five rigid-body cards — grab and flick them.', physics: true,
        code: `<vibe.div physics drag="x" dragConstraints={…} restitution />`,
        Demo: DraggableGallery },
      { title: 'Coverflow', desc: '3D coverflow rail driven by drag motion values.', physics: false,
        code: `drag="x" → useTransform(x → rotateY/z/opacity)`,
        Demo: Coverflow },
      { title: 'Throwable drag', desc: 'Cards you can grab, drag and throw.', physics: true,
        code: `<vibe.div physics drag restitution={0.55} />`,
        Demo: DragCards },
    ],
  },
  {
    name: 'FX',
    blurb: 'Click detonations, particle morphs, SVG chains — all rigid bodies.',
    items: [
      { title: 'Physics confetti', desc: 'Bodies blast out, collide, and pile on a floor.', physics: true,
        code: `physics="fixed" floor + animate targets + gravity`,
        Demo: PhysicsConfetti },
      { title: 'Shockwave', desc: 'Click anywhere: a ring of bodies scatters.', physics: true,
        code: `14 bodies × ring angles → animate={{x,y}}`,
        Demo: Shockwave },
      { title: 'Particle morph', desc: '48 bodies snap between grid/ring/wave formations.', physics: true,
        code: `animate={{ x, y }} → spring-tracked physics targets`,
        Demo: ParticleMorph },
      { title: 'SVG rope', desc: 'A path simulated as a pinned Rapier joint chain.', physics: true,
        code: `<SVGPhysics path={d} segments={n} />`,
        Demo: SvgChain },
    ],
  },
  {
    name: 'Transitions',
    blurb: 'Page transitions and exits powered by Impulse-FLIP + physicsExit.',
    items: [
      { title: 'Physics tabs', desc: 'Tab switch = FLIP launch + gravity eject.', physics: true,
        code: `<AnimatePresence physicsExit> + layout="physics"`,
        Demo: PhysicsTabs },
      { title: 'Delete to win', desc: 'Remove every legend; respawn the stack.', physics: true,
        code: `physicsExit ejects each body with spin`,
        Demo: DeleteToWin },
      { title: 'physicsExit list', desc: 'Deleted items tumble off under gravity.', physics: true,
        code: `exit impulse + viewport-exit safeToRemove`,
        Demo: ExitList },
    ],
  },
  {
    name: 'Loading',
    blurb: 'Loaders made of colliding bodies, not spinners.',
    items: [
      { title: 'Physics loader', desc: 'Bodies rain into a box and pile up forever.', physics: true,
        code: `initial spawn offsets + animate targets + floor`,
        Demo: PhysicsLoader },
      { title: 'Pulse dots', desc: 'Staggered spring pulses on rigid bodies.', physics: true,
        code: `animate={{ y: [0,-26,0] }} delay stagger`,
        Demo: PulseDots },
    ],
  },
  {
    name: 'Scroll',
    blurb: 'Velocity-driven skew, scroll-reactive bodies, pinned galleries.',
    items: [
      { title: 'Velocity skew', desc: 'Headline skews with scroll velocity.', physics: false,
        code: `useScroll(container) → useVelocity → useSpring → skewX`,
        Demo: VelocitySkew },
      { title: 'Scroll-reactive', desc: 'Fast scroll injects impulses into every body.', physics: true,
        code: `<ScrollPhysics intensity={0.8} />`,
        Demo: ScrollZone },
      { title: 'Scroll reveals', desc: 'whileInView reveals inherit the active preset.', physics: false,
        code: `<VibeReveal> + whileInView springs`,
        Demo: RevealStack },
    ],
  },
  {
    name: 'Layout & lists',
    blurb: 'Impulse-FLIP grids, reorderable physics lists, theme engine.',
    items: [
      { title: 'Impulse-FLIP grid', desc: 'layout="physics" — cells shove each other.', physics: true,
        code: `layout="physics" → measure delta → spring target`,
        Demo: FlipGrid },
      { title: 'Reorder', desc: 'Drag to reorder with theme-aware springs.', physics: false,
        code: '<Reorder.Group> + VibeMotion physics upgrade',
        Demo: ReorderDemo },
      { title: 'Theme engine', desc: 'apple / cyber / minimal / glitch live switch.', physics: false,
        code: `<VibeProvider initialVibe="cyber">`,
        Demo: ThemeLab },
    ],
  },
];

export function ExampleCard({ ex }: { ex: Example }) {
  return (
    <div className="demo-card" style={{ gridColumn: 'span 6' }}>
      <div className="demo-title">
        {ex.title}
        {ex.physics && <span className="chip accent" style={{ marginLeft: 8 }}>physics</span>}
      </div>
      <div className="demo-sub">{ex.desc}</div>
      <div className="demo-stage" style={{ minHeight: 230 }}>{<ex.Demo />}</div>
      <div className="code-block" style={{ marginTop: 14, fontSize: '0.74rem', padding: '12px 14px' }}>
        {ex.code}
      </div>
    </div>
  );
}
