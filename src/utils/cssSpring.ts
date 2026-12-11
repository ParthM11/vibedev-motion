import { VibePhysics } from '../types';
import { calcSpringPhysics, solveSpringStep } from './spring';

/**
 * springToCss — converts a VibeDev spring ({ visualDuration, bounce } or raw
 * { stiffness, damping, mass }) into a production CSS `linear()` easing
 * curve. This is the same trick Motion+ uses for zero-JS animation:
 * the spring is numerically integrated once, sampled at evenly spaced
 * times, and emitted as `transition-timing-function: linear(...)`.
 *
 * @example
 * springToCss({ visualDuration: 0.6, bounce: 0.3 })
 * // → "linear(0, 0.094, 0.303, ..., 1.02, 0.99, 1)"
 */
export function springToCss(
  transition: VibePhysics | { visualDuration?: number; bounce?: number } | number,
  samples = 17
): string {
  const physics =
    typeof transition === 'number'
      ? { visualDuration: transition }
      : calcSpringPhysics({ ...transition });

  const { stiffness = 100, damping = 10, mass = 1 } = physics;

  // Integrate the spring 0 → 1 and find when it settles.
  const dt = 1 / 240;
  let value = 0;
  let velocity = 0;
  let t = 0;
  const maxT = 4;
  const stops: number[] = [0];

  // First pass: find settle time.
  let settleT = maxT;
  {
    let v = 0, vel = 0, tt = 0;
    while (tt < maxT) {
      const s = solveSpringStep(v, 1, vel, { stiffness, damping, mass }, dt);
      v = s.value; vel = s.velocity; tt += dt;
      if (tt > 0.05 && Math.abs(v - 1) < 0.0008 && Math.abs(vel) < 0.005) {
        settleT = tt + dt * 4;
        break;
      }
    }
  }

  // Second pass: sample at evenly spaced times for linear().
  for (let i = 1; i <= samples; i++) {
    const targetT = (settleT * i) / samples;
    while (t < targetT && t < maxT) {
      const s = solveSpringStep(value, 1, velocity, { stiffness, damping, mass }, dt);
      value = s.value; velocity = s.velocity; t += dt;
    }
    stops.push(Math.round(value * 10000) / 10000);
  }

  // Guarantee exact endpoints.
  stops[0] = 0;
  stops[samples] = Math.abs(stops[samples] - 1) < 0.02 ? 1 : stops[samples];

  return `linear(${stops.join(', ')})`;
}

/** Convenience: returns a full CSS transition shorthand. */
export function springToTransition(
  transition: VibePhysics | { visualDuration?: number; bounce?: number } | number,
  property = 'all'
): string {
  const p = typeof transition === 'number' ? { visualDuration: transition } : transition;
  const dur =
    typeof p === 'object' && p && 'visualDuration' in p && p.visualDuration
      ? `${p.visualDuration}s`
      : '0.5s';
  return `${property} ${dur} ${springToCss(p)}`;
}
