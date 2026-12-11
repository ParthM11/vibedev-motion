import React, { useRef, useState, useEffect } from 'react';
import { motion, useTransform } from 'framer-motion';
import { useVibeScroll } from '../../hooks/useVibeScroll';

export interface VibeHorizontalScrollProps {
  children: React.ReactNode[];
  /** Horizontal travel multiplier. 1 = natural distance. */
  intensity?: number;
  gap?: number;
  containerHeight?: string;
  /** Width of each panel as a fraction of the viewport (0-1). */
  panelWidth?: number;
}

/**
 * VibeHorizontalScroll: a vertically-scrolled horizontal gallery.
 * Vertical scroll distance is converted into a horizontal slide,
 * measured in real pixels so the last panel always lands flush.
 */
export const VibeHorizontalScroll: React.FC<VibeHorizontalScrollProps> = ({
  children,
  intensity = 1.0,
  gap = 24,
  containerHeight = '300vh',
  panelWidth = 0.62,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);

  const { scrollYProgress } = useVibeScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
    smooth: true,
    stiffness: 70,
    damping: 15,
  });

  /* measure the real overflow: track width minus viewport width */
  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      const container = containerRef.current;
      if (!track || !container) return;
      const overflow = track.scrollWidth - container.clientWidth;
      setDistance(Math.max(0, overflow * intensity));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [children.length, intensity, gap, panelWidth]);

  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  return (
    <div ref={containerRef} style={{ height: containerHeight, position: 'relative' }}>
      <div
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <motion.div
          ref={trackRef}
          style={{
            x,
            display: 'flex',
            gap: `${gap}px`,
            padding: '0 6vw',
            willChange: 'transform',
          }}
        >
          {children.map((child, i) => (
            <div key={i} style={{ flexShrink: 0, width: `${panelWidth * 100}vw` }}>
              {child}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};
