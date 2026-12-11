/**
 * Internal coordinate-system constants.
 *
 * The Rapier simulation runs in "world units" with a y-up axis, while the
 * DOM runs in pixels with a y-down axis. All conversions between the two
 * go through the helpers below so the rest of the engine never has to
 * think about sign flips or scale factors.
 *
 * Convention: 1 world unit = PIXELS_PER_UNIT screen pixels.
 */

export const PIXELS_PER_UNIT = 100;

/** Fixed physics timestep (seconds). The provider accumulates real time
 *  and steps the world at a stable 60 Hz regardless of display refresh. */
export const FIXED_DT = 1 / 60;

/* ---------- screen px  ->  world units ---------- */

/** x pixel offset  ->  world x */
export const pxToWorldX = (px: number, ppu: number = PIXELS_PER_UNIT) =>
  px / ppu;

/** y pixel offset (screen, +down)  ->  world y (+up) */
export const pxToWorldY = (py: number, ppu: number = PIXELS_PER_UNIT) =>
  -py / ppu;

/* ---------- world units  ->  screen px ---------- */

/** world x  ->  x pixel offset */
export const worldToPxX = (wx: number, ppu: number = PIXELS_PER_UNIT) =>
  wx * ppu;

/** world y (+up)  ->  y pixel offset (+down) */
export const worldToPxY = (wy: number, ppu: number = PIXELS_PER_UNIT) =>
  -wy * ppu;

/** radians (world, CCW+)  ->  degrees for CSS rotate (CW+) */
export const worldRotToDeg = (rad: number) => -(rad * 180) / Math.PI;

/** degrees (CSS)  ->  radians (world) */
export const degToWorldRot = (deg: number) => -(deg * Math.PI) / 180;

export interface WorldVec {
  x: number;
  y: number;
}

/** Convert a pixel-space vector/point (y-down) into world units (y-up). */
export const pxVecToWorld = (
  v: { x: number; y: number },
  ppu: number = PIXELS_PER_UNIT
): WorldVec => ({ x: v.x / ppu, y: -v.y / ppu });

/** Convert a world-unit vector/point into pixel space (y-down). */
export const worldVecToPx = (
  v: { x: number; y: number },
  ppu: number = PIXELS_PER_UNIT
): WorldVec => ({ x: v.x * ppu, y: -v.y * ppu });
