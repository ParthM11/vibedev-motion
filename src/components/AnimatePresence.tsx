import React, { PropsWithChildren } from 'react';
import { AnimatePresence as FramerAnimatePresence, AnimatePresenceProps } from 'framer-motion';

/**
 * VibeAnimatePresence: wraps Framer Motion's AnimatePresence and adds
 * `physicsExit` — when a vibe.* child is removed, its Rapier body is
 * ejected with momentum (gravity + spin) and the element unmounts once
 * it leaves the viewport, instead of playing a canned exit tween.
 *
 * The prop is only injected into children marked as vibe components so
 * it never leaks onto plain DOM elements.
 */
export const VibeAnimatePresence: React.FC<
  PropsWithChildren<
    AnimatePresenceProps & {
      physicsExit?: boolean;
    }
  >
> = ({ children, physicsExit, ...props }) => {
  return (
    <FramerAnimatePresence {...props}>
      {React.Children.map(children, (child) => {
        if (
          physicsExit &&
          React.isValidElement(child) &&
          (child.type as any)?.__isVibe
        ) {
          return React.cloneElement(child as React.ReactElement<any>, {
            physicsExit: true,
          });
        }
        return child;
      })}
    </FramerAnimatePresence>
  );
};

export const AnimatePresence = VibeAnimatePresence;
