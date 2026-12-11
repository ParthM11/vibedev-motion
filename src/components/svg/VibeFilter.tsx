import React from 'react';
import { motion, useTransform } from 'framer-motion';
import { useVibeScroll } from '../../hooks/useVibeScroll';

export interface VibeTurbulenceProps {
  id: string;
  baseFrequency?: number;
  numOctaves?: number;
  seed?: number;
  /** How strongly scroll velocity excites the turbulence (0..1-ish). */
  reactivity?: number;
}

/**
 * VibeTurbulence: an SVG turbulence filter whose distortion frequency is
 * driven by scroll velocity — scrolling literally "agitates" the filter.
 */
export const VibeTurbulence: React.FC<VibeTurbulenceProps> = ({
  id,
  baseFrequency = 0.05,
  numOctaves = 2,
  seed = 1,
  reactivity = 0.6,
}) => {
  const { velocity } = useVibeScroll();

  /* |velocity| (px/frame) -> 0..1 excitation -> frequency multiplier */
  const frequency = useTransform(velocity.y, (v) => {
    const excitation = Math.min(Math.abs(v) / 25, 1);
    return baseFrequency * (1 + excitation * reactivity * 4);
  });

  return (
    <filter id={id}>
      <motion.feTurbulence
        type="fractalNoise"
        baseFrequency={frequency}
        numOctaves={numOctaves}
        seed={seed}
        result="noise"
      />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="20" />
    </filter>
  );
};

export const VibeFilter = {
  Turbulence: VibeTurbulence
};
