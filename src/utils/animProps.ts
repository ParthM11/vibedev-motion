/**
 * Helpers for the physics/motion boundary.
 *
 * When an element is physics-driven, Rapier owns x / y / rotate. Any
 * transform keys inside Framer Motion animation props would fight the
 * physics loop, so we strip them — while PRESERVING everything else
 * (opacity, scale, filters, variant structure).
 *
 * Conversely, numeric x/y targets inside `animate` / `whileInView` are
 * captured and converted into physics targets, so declarative APIs like
 * `animate={{ x: 120, y: -40 }}` produce genuine physical motion.
 */

const TRANSFORM_KEYS = new Set([
  'x', 'y', 'z',
  'translate', 'translateX', 'translateY', 'translateZ',
  'rotate', 'rotateX', 'rotateY', 'rotateZ',
]);

const ANIMATION_PROPS = [
  'initial',
  'animate',
  'exit',
  'whileHover',
  'whileTap',
  'whileFocus',
  'whileDrag',
  'whileInView',
  'variants',
] as const;

/** Recursively remove transform keys from an animation target/variant tree. */
function stripNode(value: any): any {
  if (Array.isArray(value)) {
    return value.map(stripNode);
  }
  if (value && typeof value === 'object') {
    // MotionValues / DOM nodes / class instances pass through untouched.
    if (typeof (value as any).get === 'function' && typeof (value as any).set === 'function') {
      return value;
    }
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (TRANSFORM_KEYS.has(k)) continue;
      out[k] = stripNode(v);
    }
    return out;
  }
  return value;
}

/**
 * Given a props object, return a shallow copy where every animation prop
 * has physics-owned transform keys removed. Non-animation props untouched.
 */
export function stripPhysicsTransformProps<T extends Record<string, any>>(props: T): T {
  const out: Record<string, any> = { ...props };
  for (const key of ANIMATION_PROPS) {
    if (key in out) out[key] = stripNode(out[key]);
  }
  return out as T;
}

export interface MotionTarget {
  x?: number;
  y?: number;
}

/**
 * Extract numeric x/y targets from an animation prop value.
 * Handles: target objects, variant-name strings (resolved via `variants`),
 * arrays of targets, and keyframe arrays (last keyframe wins).
 */
export function extractMotionTarget(source: any, variants?: any): MotionTarget | null {
  if (source == null) return null;

  let target = source;

  // Variant label -> look up in variants map
  if (typeof target === 'string') {
    if (!variants || typeof variants !== 'object') return null;
    target = variants[target];
  }

  // Sequence of targets -> use the last one
  if (Array.isArray(target)) {
    if (target.length === 0) return null;
    target = target[target.length - 1];
    if (typeof target === 'string' && variants) target = variants[target];
  }

  if (!target || typeof target !== 'object') return null;

  const pick = (k: 'x' | 'y'): number | undefined => {
    const v = target[k];
    if (typeof v === 'number') return v;
    if (Array.isArray(v)) {
      const last = v[v.length - 1];
      if (typeof last === 'number') return last;
      if (typeof last === 'string') {
        const n = parseFloat(last);
        return Number.isNaN(n) ? undefined : n;
      }
    }
    if (typeof v === 'string') {
      const n = parseFloat(v);
      return Number.isNaN(n) ? undefined : n;
    }
    return undefined;
  };

  const x = pick('x');
  const y = pick('y');
  if (x === undefined && y === undefined) return null;
  return { x, y };
}
