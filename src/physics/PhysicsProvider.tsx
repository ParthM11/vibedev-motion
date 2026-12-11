import React, { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as RAPIER from '@dimforge/rapier2d';
import { PIXELS_PER_UNIT, FIXED_DT } from './constants';

export interface PhysicsContextValue {
  /** The Rapier world, or null while WASM is initializing / no provider. */
  world: RAPIER.World | null;
  /** True once the WASM world exists and the step loop is running. */
  ready: boolean;
  /** Screen-pixels per simulation unit. */
  pixelsPerUnit: number;
  /**
   * Register a per-frame callback. Invoked once per animation frame,
   * AFTER the world has been stepped, so subscribers always read
   * post-step transforms. Returns an unsubscribe function.
   */
  subscribe: (fn: () => void) => () => void;
  /** Manually step the simulation once (advanced use). */
  step: () => void;
}

const NOOP_UNSUB = () => () => {};

/**
 * Default context used when no <PhysicsProvider> is mounted.
 * Every consumer treats `world === null` as "physics disabled" and
 * degrades gracefully to plain Framer Motion behaviour.
 */
const DEFAULT_VALUE: PhysicsContextValue = {
  world: null,
  ready: false,
  pixelsPerUnit: PIXELS_PER_UNIT,
  subscribe: NOOP_UNSUB,
  step: () => {},
};

const PhysicsContext = createContext<PhysicsContextValue>(DEFAULT_VALUE);

async function initRapier(): Promise<typeof RAPIER | null> {
  try {
    const mod = RAPIER as any;
    if (typeof mod.init === 'function') await mod.init();
    else if (mod.default && typeof mod.default.init === 'function') await mod.default.init();
    return RAPIER;
  } catch {
    return null;
  }
}

export interface PhysicsProviderProps {
  children: React.ReactNode;
  /** World gravity in simulation units (y-up). Default earth-like. */
  gravity?: { x: number; y: number };
  /** Screen pixels per simulation unit. Default 100. */
  pixelsPerUnit?: number;
}

/**
 * PhysicsProvider owns the single Rapier world for a subtree.
 *
 * It runs a fixed-timestep (60 Hz) accumulator loop: real elapsed time is
 * quantised into physics steps, then every subscriber is notified once per
 * frame. This keeps simulation stable on 120/144 Hz displays and gives
 * per-body sync a single shared heartbeat instead of N competing rAF loops.
 */
export const PhysicsProvider: React.FC<PhysicsProviderProps> = ({
  children,
  gravity = { x: 0, y: -9.81 },
  pixelsPerUnit = PIXELS_PER_UNIT,
}) => {
  const [world, setWorld] = useState<RAPIER.World | null>(null);
  const eventQueue = useRef<RAPIER.EventQueue | null>(null);
  const rafRef = useRef<number>(0);
  const subsRef = useRef(new Set<() => void>());
  const frameCount = useRef(0);
  const worldRef = useRef<RAPIER.World | null>(null);
  const gravityRef = useRef(gravity);

  /* ---- WASM init (once) ---- */
  useEffect(() => {
    let alive = true;
    initRapier().then((rapier) => {
      if (!alive || !rapier) return;
      eventQueue.current = new rapier.EventQueue(true);
      const w = new rapier.World(gravityRef.current);
      worldRef.current = w;
      setWorld(w);
    });
    return () => {
      alive = false;
    };
  }, []);

  /* ---- live gravity updates ---- */
  useEffect(() => {
    gravityRef.current = gravity;
  }, [gravity.x, gravity.y]);

  useEffect(() => {
    if (world) world.gravity = gravity;
  }, [world, gravity.x, gravity.y]);

  /* ---- fixed-step simulation loop ---- */
  useEffect(() => {
    if (!world) return;
    let last = performance.now();
    let acc = 0;

    const loop = (now: number) => {
      try {
        const dt = Math.min((now - last) / 1000, 0.25);
        last = now;
        acc += dt;

        let steps = 0;
        while (acc >= FIXED_DT && steps < 5) {
          world.step(eventQueue.current!);
          acc -= FIXED_DT;
          steps++;
        }
        if (steps === 5) acc = 0; // drop backlog rather than spiral

        subsRef.current.forEach((fn) => {
          try {
            fn();
          } catch {
            /* a broken subscriber must not kill the loop */
          }
        });
        frameCount.current++;
      } catch (e) {
        /* the loop must never die — record once for debugging */
        if (!(window as any).__VIBE_LOOP_ERROR__) {
          (window as any).__VIBE_LOOP_ERROR__ = String(e);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [world]);

  /* ---- teardown ---- */
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      const w = worldRef.current;
      if (w) {
        try {
          w.free();
        } catch {
          /* already freed */
        }
        worldRef.current = null;
      }
      try {
        eventQueue.current?.free();
      } catch {
        /* noop */
      }
    };
  }, []);

  /* debug/testing handle */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__VIBE_PHYSICS__ = {
        get world() { return worldRef.current; },
        get ready() { return !!worldRef.current; },
        get subs() { return subsRef.current.size; },
        get frames() { return frameCount.current; },
      };
    }
    return () => {
      if (typeof window !== 'undefined') delete (window as any).__VIBE_PHYSICS__;
    };
  }, []);

  const subscribe = useCallback((fn: () => void) => {
    subsRef.current.add(fn);
    return () => {
      subsRef.current.delete(fn);
    };
  }, []);

  const step = useCallback(() => {
    if (worldRef.current && eventQueue.current) {
      worldRef.current.step(eventQueue.current);
    }
  }, []);

  const value = useMemo<PhysicsContextValue>(
    () => ({ world, ready: !!world, pixelsPerUnit, subscribe, step }),
    [world, pixelsPerUnit, subscribe, step]
  );

  return <PhysicsContext.Provider value={value}>{children}</PhysicsContext.Provider>;
};

/**
 * Returns the physics context. Never throws — when used outside a
 * PhysicsProvider it returns the inert default (world === null).
 */
export const usePhysics = (): PhysicsContextValue => useContext(PhysicsContext);
