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
  /* NOTE: React.Children.map re-keys children (position-prefixed escaped
     keys), which breaks AnimatePresence's key-based exit tracking and
     leaves exiting ghosts mounted forever. forEach + cloneElement keeps
     the original keys intact. */
  const mapped: React.ReactNode[] = [];
  React.Children.forEach(children, (child) => {
    if (
      physicsExit &&
      React.isValidElement(child) &&
      (child.type as any)?.__isVibe
    ) {
      mapped.push(
        React.cloneElement(child as React.ReactElement<any>, {
          physicsExit: true,
        })
      );
    } else {
      mapped.push(child);
    }
  });

  return <FramerAnimatePresence {...props}>{mapped}</FramerAnimatePresence>;
};

export const AnimatePresence = VibeAnimatePresence;
