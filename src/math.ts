/**
 * Normalizes an angle into the range [-PI, PI].
 */
export function normalizeAngle(angle: number): number {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Checks whether targetAngle is within an arc defined by arcCenterAngle and arcWidthRad.
 */
export function isAngleWithinArc(targetAngle: number, arcCenterAngle: number, arcWidthRad: number): boolean {
  const diff = Math.abs(normalizeAngle(targetAngle - arcCenterAngle));
  return diff <= arcWidthRad / 2;
}

/**
 * Euclidean distance between two points.
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function distanceSq(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

/**
 * Converts polar coordinates to 2D Cartesian coordinates.
 */
export function polarToCartesian(cx: number, cy: number, r: number, angle: number): { x: number; y: number } {
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle)
  };
}

/**
 * Converts Cartesian coordinates to polar relative to center (cx, cy).
 */
export function cartesianToPolar(cx: number, cy: number, x: number, y: number): { r: number; angle: number } {
  const dx = x - cx;
  const dy = y - cy;
  return {
    r: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx)
  };
}

/**
 * Linearly interpolates between a and b.
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Clamps value between min and max.
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
