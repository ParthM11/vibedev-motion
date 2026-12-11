export * from './hooks/useGravityUI';
export * from './hooks/useEnvironmentalLight';
export * from './hooks/useAutoExperience';
export * from './hooks/useVibeLayout';
export * from './hooks/useVibeScroll';
export * from './hooks/useVibeInView';
export { usePhysicsDrag } from './hooks/usePhysicsDrag';
export { useBody, measureContainerBox } from './physics/useBody';
export type { UseBodyOptions, BodyBox, BodyPhysicsProps } from './physics/useBody';
export { PIXELS_PER_UNIT } from './physics/constants';
export * from './context/VibeContext';
export * from './components/VibeReveal';
export * from './components/vibe';
export { AnimatePresence } from './components/AnimatePresence';
export { Reorder } from './components/Reorder';
export * from './components/scroll/VibeProgress';
export * from './components/scroll/VibeHorizontalScroll';
export * from './components/scroll/VibeParallaxLayer';
export * from './motion/ScrollPhysics';
export * from './motion/SVGPhysics';
export * from './physics/PhysicsProvider';
export * from './types';
export * from './presets';
export { springToCss, springToTransition } from './utils/cssSpring';

// Re-export the full Framer Motion API. Explicit local exports above take
// precedence over star-exported names (AnimatePresence, Reorder, ...).
export * from 'framer-motion';
