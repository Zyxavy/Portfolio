import * as THREE from 'three';
import type { RealmId, SceneBuildContext } from './types';

const corners = {
  plum: [-1, 1],
  pine: [1, 1],
  lotus: [-1, -1],
  bamboo: [1, -1],
} as const;

type Plant = keyof typeof corners;
// Fraction of frame height. Leave space around the technical diagrams.
const framing: Record<RealmId, Partial<Record<Plant, number>>> = {
  study: { plum: .42, bamboo: .36 },
  peaks: { pine: .34, bamboo: .26 },
  work: { plum: .33, bamboo: .27 },
  systems: { pine: .24 },
  skills: { lotus: .32 },
  archive: { pine: .32, lotus: .26 },
  lake: { lotus: .36, pine: .4 },
};

export function createPaintedFrame(ctx: SceneBuildContext, scene: THREE.Scene) {
  const frame = new THREE.Group();
  scene.add(frame);
  const atlas = ctx.loadTexture('botanicals.webp');
  const layers = (Object.keys(corners) as Plant[]).map(plant => {
    const [column, y] = corners[plant];
    // Mirror the lotus away from the project reader on the left.
    const x = plant === 'lotus' ? 1 : column;
    const map = atlas.clone();
    map.repeat.set(x === column ? .496 : -.496, .496);
    map.offset.set(x !== column ? .498 : column > 0 ? .502 : .002, y > 0 ? .502 : .002);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map, depthWrite: false, depthTest: false, transparent: true,
    }));
    sprite.renderOrder = y > 0 ? 10 : 11;
    sprite.center.set((x + 1) / 2, (y + 1) / 2);
    frame.add(sprite);
    return { sprite, plant, x, y, map };
  });

  let ready = false;
  return {
    update(realm: RealmId, distance: number, anchor: THREE.Vector3) {
      if (!ready && atlas.image) {
        for (const { map } of layers) map.needsUpdate = true;
        ready = true;
      }
      const camera = ctx.camera;
      frame.position.copy(camera.position);
      frame.quaternion.copy(camera.quaternion);
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fade = 1 - THREE.MathUtils.smoothstep(distance, .012, .078);
      const dx = ctx.reducedMotion ? 0 : Math.tanh(camera.position.x - anchor.x);
      const dy = ctx.reducedMotion ? 0 : Math.tanh(camera.position.y - anchor.y);
      for (const { sprite, plant, x, y } of layers) {
        const size = realm === 'work' && window.innerWidth <= 980 ? undefined : framing[realm][plant];
        sprite.visible = !!size && fade > 0 && !!atlas.image;
        if (!sprite.visible || !size) continue;
        const depth = y > 0 ? 1.8 : 1;
        const h = halfHeight * depth;
        const span = h * Math.min(size * 2, camera.aspect * .88);
        sprite.scale.setScalar(span);
        sprite.position.set(
          x * (h * camera.aspect + span * .12) - dx * span * .13 / depth,
          y * (h + span * .1) - dy * span * .15 / depth, -depth,
        );
        sprite.material.opacity = fade * (ctx.isFocused() ? .24 : y > 0 ? .78 : .91);
      }
    },
    dispose() {
      for (const { map, sprite } of layers) {
        map.dispose();
        sprite.material.dispose();
      }
    },
  };
}
