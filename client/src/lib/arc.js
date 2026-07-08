// Minimal polar-to-cartesian helpers for building SVG annular sector paths
// (the "stadium bowl" ring segments). Angle 0 = 12 o'clock, increasing clockwise.

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/**
 * Build an SVG `<path>` d-attribute string for an annular sector (a "ring
 * segment" between an inner and outer radius, spanning a clockwise arc).
 * @param {number} cx - Center X of the ring.
 * @param {number} cy - Center Y of the ring.
 * @param {number} innerR - Inner radius.
 * @param {number} outerR - Outer radius.
 * @param {number} startAngle - Start angle in degrees (0 = 12 o'clock, clockwise).
 * @param {number} endAngle - End angle in degrees.
 * @returns {string} SVG path d-attribute.
 */
export function annularSectorPath(cx, cy, innerR, outerR, startAngle, endAngle) {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

/**
 * Compute the cartesian coordinates of the midpoint along an arc at radius
 * `r`, halfway between `startAngle` and `endAngle`. Used for label placement.
 * @param {number} cx - Center X.
 * @param {number} cy - Center Y.
 * @param {number} r - Radius.
 * @param {number} startAngle - Start angle in degrees.
 * @param {number} endAngle - End angle in degrees.
 * @returns {{x: number, y: number}} Cartesian midpoint.
 */
export function midpoint(cx, cy, r, startAngle, endAngle) {
  return polarToCartesian(cx, cy, r, (startAngle + endAngle) / 2);
}
