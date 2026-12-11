---
name: vibedev-motion
description: Build physics-driven React UI with vibedev-motion — Rapier rigid-body simulation under Framer Motion. Use when asked for physics animations, draggable/spring UI, Impulse-FLIP layouts, cursor gravity, or anything beyond tween-based motion.
---

# VibeDev Motion

`vibedev-motion` layers a real 2D rigid-body simulation (Rapier WASM, fixed 60 Hz)
on top of Framer Motion. Elements are Rapier bodies; React gets transforms via
MotionValues — zero re-renders per frame.

## Install & bundler setup

```bash
npm install vibedev-motion @dimforge/rapier2d framer-motion
```

Rapier ships a raw `.wasm` import. Bundler requirements:

- **Vite**: `vite-plugin-wasm` + `build.target: 'esnext'` (+ `vite-plugin-top-level-await`)
- **Next.js**: `experiments.asyncWebAssembly` + `experiments.topLevelAwait`, and render
  physics components client-only (`next/dynamic` `ssr:false` or `'use client'` + mounted gate)
- **webpack**: same two experiments

## Providers — OPTIONAL but recommended

```tsx
<VibeProvider initialVibe="apple">   {/* theme: apple | cyber | minimal | glitch */}
  <PhysicsProvider>                   {/* owns the Rapier world + 60Hz step loop */}
    <App />
  </PhysicsProvider>
</VibeProvider>
```

Without providers `vibe.*` degrades to plain `motion.*` — nothing crashes.

## Core API

### `vibe.*` — proxy over ~100 HTML/SVG tags

```tsx
<vibe.div physics drag layout="physics" gravityUI animate={{ x: 100, y: -40 }} />
```

Physics props: `physics` | `'fixed'`, `drag` | `'x'` | `'y'` | constraints object,
`layout="physics"` (Impulse-FLIP), `gravityUI`, `restitution`, `friction`,
`density`/`mass`, `linearDamping`, `angularDamping`, `gravityScale`, `ccd`,
`canSleep`, `lockRotations`, `lockTranslations`.

Motion props (all of framer-motion): `initial`, `animate`, `exit`, `whileHover`,
`whileTap`, `whileInView`, `variants`, `transition={{ visualDuration, bounce }}`.

**`animate={{x,y}}` becomes physics targets** — the body spring-tracks them.
Non-transform keys (opacity, scale…) still tween via framer.

### Physics layout — `layout="physics"`

Layout changes measure the delta, teleport the Rapier body by the FLIP offset,
then spring it back — cells physically shove each other. NEVER pass `layout` /
`layoutId` to plain `motion.*` on elements that also use physics props; vibe
strips them automatically.

### Exits — `<AnimatePresence physicsExit>`

Removed children get a real impulse + spin and unmount when they leave the
viewport (with an unconditional fallback timer). Inject only onto `vibe.*`
children — the wrapper detects them via `__isVibe`.

### Hooks

- `useBody(opts)` → `{ body, transform, x, y, rotate, setTarget, clearTarget, applyImpulsePx }`
- `usePhysicsDrag(control, ref, opts, ppu, measure)` — pointer-as-spring-target drag
- `useVibeScroll()` → scrollY/velocity wrappers
- `useVibeInView(opts)` — viewport detection with world-impulse support
- `useGravityUI(opts)` — standalone cursor magnetism
- `springToCss(transition)` / `springToTransition(t, prop)` — convert
  `{visualDuration, bounce}` springs to CSS `linear()` easing curves (zero-JS animation)

### Components

`Reorder` (drag-to-reorder), `VibeReveal`, `ScrollPhysics` (scroll velocity →
impulses on all dynamic bodies), `SVGPhysics` (path → pinned joint chain),
`VibeProgress`, `VibeHorizontalScroll`, `VibeParallaxLayer`, `VibeChain`,
`VibeFilter.Turbulence`, `VibePath`.

`motion` is re-exported wholesale — the full framer-motion API works inside
`vibe.*` and standalone.

## Gotchas (learned the hard way)

1. **All impulses are mass-scaled internally** — `applyImpulsePx` and spring
   targets already account for body mass. Don't double-scale.
2. **`forEachRigidBody` callbacks cannot call body methods** (Rapier 0.11
   borrow rules) — collect handles inside the callback, act outside.
3. **Physics elements render `position:absolute`** driven by Rapier transforms;
   a placeholder preserves their layout slot. Mixing physics and flow content
   in one parent needs care.
4. **Units**: positions/transforms are screen pixels; `pixelsPerUnit` (default
   100) converts to sim units. `layout="physics"` FLIP deltas use px→unit ×0.01.
5. **Rapier panics are survivable** — the step loop catches `world.step`
   errors and reschedules; a NaN body can still poison a world, so keep
   velocities sane (the library mass-scales all internal forces for this).
6. `vibe.*` proxy caches component types per tag — safe to use in render.

## Live examples

The companion site renders every example against this exact package:
text, buttons, cursor, gallery, FX, transitions, loading, scroll, layout.
Physics-marked examples run real Rapier bodies.
