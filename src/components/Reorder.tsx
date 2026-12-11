import React from 'react';
import { Reorder as FramerReorder } from 'framer-motion';
import { VibeMotion } from './vibe';
import { useVibeTheme } from '../context/VibeContext';

/**
 * Reorder: physics-aware reordering list.
 *
 * Group/Item mirror the Framer Motion Reorder API. Each item renders its
 * content through VibeMotion, so reorders animate with the active vibe
 * theme's spring physics. When a PhysicsProvider is present and items use
 * `layout="physics"`, reorders become genuine rigid-body Impulse-FLIP
 * moves — items collide and shove each other into place.
 */
export const Reorder = {
  Group: ({ values, onReorder, children, ...props }: any) => {
    return (
      <FramerReorder.Group values={values} onReorder={onReorder} {...props}>
        {children}
      </FramerReorder.Group>
    );
  },
  Item: React.forwardRef(({ value, children, physics, transition, layout, as = 'div', ...props }: any, ref: any) => {
    const { transition: providerTransition } = useVibeTheme();
    return (
      <FramerReorder.Item value={value} {...props} ref={ref}>
        <VibeMotion
          as={as}
          physics={physics === false ? undefined : physics}
          layout={physics ? 'physics' : layout}
          transition={transition ?? providerTransition}
        >
          {children}
        </VibeMotion>
      </FramerReorder.Item>
    );
  }),
};
