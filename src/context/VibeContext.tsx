import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { VibeType, VibeTheme, VIBE_CONFIGS, VibeTransition } from '../types';

/**
 * A snapshot of an element's layout state, used for shared-element
 * (layoutId) hand-offs and physics spawn points. Positions are stored
 * in *container pixel space* (relative to the element's offsetParent),
 * velocities in Rapier world units.
 */
export interface LayoutSnapshot {
  /** Container-space center, pixels (y-down). */
  x: number;
  y: number;
  /** Element size, pixels. */
  width: number;
  height: number;
  /** Linear velocity at snapshot time, world units. */
  vx?: number;
  vy?: number;
  /** Angular velocity at snapshot time, rad/s. */
  w?: number;
}

/**
 * Module-level registry. Shared-element transitions must survive across
 * provider boundaries and unmount/remount cycles, so the store lives at
 * module scope. The VibeProvider simply exposes it through context.
 */
export const layoutSnapshotRegistry = new Map<string, LayoutSnapshot>();

export const peekLayoutSnapshot = (id: string): LayoutSnapshot | undefined =>
  layoutSnapshotRegistry.get(id);

export const registerLayoutSnapshot = (id: string, data: LayoutSnapshot) => {
  layoutSnapshotRegistry.set(id, data);
};

interface VibeContextProps {
  vibe: VibeTheme;
  setVibe: (type: VibeType) => void;
  transition?: VibeTransition;
  layoutRegistry: Map<string, LayoutSnapshot>;
  registerLayout: (id: string, data: LayoutSnapshot) => void;
}

const DEFAULT_CONTEXT: VibeContextProps = {
  vibe: VIBE_CONFIGS.apple,
  setVibe: () => {},
  transition: undefined,
  layoutRegistry: layoutSnapshotRegistry,
  registerLayout: registerLayoutSnapshot,
};

const VibeContext = createContext<VibeContextProps>(DEFAULT_CONTEXT);

export function VibeProvider({
  children,
  initialVibe = 'apple',
  transition,
}: {
  children: ReactNode;
  initialVibe?: VibeType;
  transition?: VibeTransition;
}) {
  const [vibeType, setVibeType] = useState<VibeType>(initialVibe);

  const value = useMemo<VibeContextProps>(
    () => ({
      vibe: VIBE_CONFIGS[vibeType],
      setVibe: (type: VibeType) => setVibeType(type),
      transition,
      layoutRegistry: layoutSnapshotRegistry,
      registerLayout: registerLayoutSnapshot,
    }),
    [vibeType, transition]
  );

  return <VibeContext.Provider value={value}>{children}</VibeContext.Provider>;
}

/**
 * Returns the active vibe theme. Works without a VibeProvider — falls
 * back to the 'apple' preset so vibe.* components degrade gracefully.
 */
export function useVibeTheme(): VibeContextProps {
  return useContext(VibeContext);
}
