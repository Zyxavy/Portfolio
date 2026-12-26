import * as THREE from 'three';
import { createShuimoMaterial, createPaperCutoutMaterial } from '../engine/shaders/shuimoMaterial';
import type { BuiltRealm, SceneBuildContext } from './types';

function createBambooLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.28, 0.085, 0.68, 0.0);
  shape.quadraticCurveTo(0.28, -0.055, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 6);
  geo.computeVertexNormals();
  return geo;
}

export function buildInkSkills(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-skills';
  group.position.set(1.8, 0, -200);

  const isLite = ctx.tier === 'mobile-lite';
  const mats: THREE.ShaderMaterial[] = [];

  // Layered misty peaks painting backdrop (reusing public/peaks.webp).
  const peaksTex = ctx.loadTexture('peaks.webp');
  const peaksMat = createPaperCutoutMaterial(peaksTex, { opacity: 0.88, fogNear: 12, fogFar: 38 });
  const peaksPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), peaksMat);
  peaksPlane.position.set(2.2, 3.8, -5.6);
  group.add(peaksPlane);

  const plants = ctx.loadTexture('botanicals.webp');
  function painting(width: number, height: number, u: number, v: number, mirror: boolean) {
    const geo = new THREE.PlaneGeometry(width, height);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u + (mirror ? 1 - uv.getX(i) : uv.getX(i)) * .494, v + uv.getY(i) * .494);
    }
    const layer = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: plants, transparent: true, depthWrite: false,
    }));
    group.add(layer);
    return layer;
  }
  const bamboo = painting(8, 8, .503, .003, true);
  bamboo.position.set(-3.1, 2.5, -2);
  bamboo.material.opacity = .68;

  // Swaying 3D bamboo culms with tapered lanceolate ink-brush leaves.
  const bambooMat = createShuimoMaterial({
    inkColor: '#1f231e',
    midWashColor: '#565d53',
    lightWashColor: '#b7bdaf',
    inkStrength: 0.96,
    rimStrength: 0.7,
    side: THREE.DoubleSide,
    windStrength: ctx.reducedMotion ? 0 : 1.0,
    fogNear: 12,
    fogFar: 38,
  });
  mats.push(bambooMat);

  const stalkPositions: [x: number, z: number, height: number, tilt: number][] = [
    [-1.4, 0.8, 7.2, 0.06],
    [-0.7, -0.3, 6.5, -0.05],
    [3.8, 0.6, 7.4, -0.07],
    [4.6, -0.9, 6.6, 0.05],
  ];

  const leafGeo = createBambooLeafGeometry();
  for (const [x, z, h, tilt] of stalkPositions) {
    const stalk = new THREE.Group();
    stalk.scale.y = 1.6;
    stalk.position.set(x, -2.5, z);
    stalk.rotation.z = tilt;

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.074, h, 8, 8), bambooMat);
    cyl.position.y = h / 2;
    stalk.add(cyl);

    const nodes = Math.floor(h / 1.2);
    for (let n = 1; n <= nodes; n++) {
      const ny = n * 1.15;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 12), bambooMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ny;
      stalk.add(ring);

      if (n >= 1) {
        const dir = n % 2 === 0 ? 1 : -1;
        for (let l = 0; l < 3; l++) {
          const leaf = new THREE.Mesh(leafGeo, bambooMat);
          leaf.position.set(0, ny + 0.04, 0);
          leaf.rotation.set(0.12 * (l - 1), dir > 0 ? 0.25 * l : Math.PI - 0.25 * l, -0.22 - l * 0.24);
          leaf.scale.setScalar(0.82 + l * 0.14);
          stalk.add(leaf);
        }
      }
    }
    group.add(stalk);
  }

  // Overhanging plum blossom branch with instanced drifting crimson petals.
  const plum = painting(6.8, 6.8, .003, .503, true);
  plum.position.set(3.4, 5.3, .1);

  const petalCount = isLite ? 14 : 28;
  const petalGeo = new THREE.CircleGeometry(0.068, 5);
  const petalMat = new THREE.MeshBasicMaterial({ color: '#88202a', side: THREE.DoubleSide, transparent: true, opacity: 0.84 });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalSeeds = Array.from({ length: petalCount }, (_, i) => ({
    x: -1.8 + (i % 7) * 1.18,
    y: 1.4 + (i % 5) * 1.05,
    z: -1.8 + ((i * 3) % 5) * 0.85,
    speed: 0.24 + (i % 4) * 0.08,
    phase: i * 1.17,
  }));
  petals.visible = !ctx.reducedMotion;
  group.add(petals);

  const dummy = new THREE.Object3D();
  let activeDiscipline = 0;

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 5.5, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.position.set(-1.1, 2.2, 0.2);
  group.add(hitMesh);

  ctx.registerInteractive({
    id: 'skills-grove',
    realm: 'skills',
    label: 'Bamboo Grove · Cycle Discipline Mood',
    mesh: hitMesh,
    onHover: (hovered) => {
      bambooMat.uniforms.uAccentMix.value = hovered ? 0.22 : 0;
    },
    onClick: () => {
      activeDiscipline = (activeDiscipline + 1) % 3;
      ctx.sound.playPluck(activeDiscipline * 2);
      ctx.setActiveCardData('skills', String(activeDiscipline));
    },
  });

  return {
    id: 'skills',
    group,
    setFilter(index: number) {
      activeDiscipline = index;
      const windTable = [1.0, 1.55, 0.72];
      bambooMat.uniforms.uWindStrength.value = ctx.reducedMotion ? 0 : windTable[index] ?? 1.0;
    },
    update(elapsed, _delta, _scrollT, inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;

      plum.position.x = ctx.camera.aspect < 1 ? 2.05 : 3.4;
      plum.rotation.z = ctx.reducedMotion ? 0 : Math.sin(elapsed * .5) * .015;
      const moodBoost = inkMood === 'deep' ? 1.2 : inkMood === 'mist' ? 0.72 : 1.0;
      for (const m of mats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uInkStrength.value = (activeDiscipline === 1 ? 1.12 : 0.94) * moodBoost;
      }

      if (!ctx.reducedMotion) {
        for (let i = 0; i < petalCount; i++) {
          const p = petalSeeds[i];
          const fall = (elapsed * p.speed + p.phase) % 5.8;
          dummy.position.set(
            p.x + Math.sin(elapsed * 0.9 + p.phase) * 0.5 - fall * 0.26,
            5.4 - fall,
            p.z + Math.cos(elapsed * 0.7 + p.phase) * 0.32,
          );
          dummy.rotation.set(elapsed * 1.1 + p.phase, elapsed * 0.8, p.phase);
          dummy.scale.setScalar(0.85 + (i % 3) * 0.2);
          dummy.updateMatrix();
          petals.setMatrixAt(i, dummy.matrix);
        }
        petals.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
