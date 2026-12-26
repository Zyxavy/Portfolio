import * as THREE from 'three';

// Convert the area between the reader and chapter rail into world units at the
// resting camera distance. Keep the stage in world space during camera travel.
export function readingArea(camera: THREE.PerspectiveCamera, distance: number) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const units = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / h;
  const compact = w <= 980;
  const left = compact ? 14 : Math.min(40, w * .03) + 410;
  const right = w - (w <= 680 ? 14 : 165);
  const top = compact ? 72 : 82;
  const bottom = compact ? h * .59 - 70 : h - 74;
  return {
    x: (left + right - w) * .5 * units,
    y: (h - top - bottom) * .5 * units,
    width: Math.max(80, right - left) * units,
    height: Math.max(80, bottom - top) * units,
  };
}
