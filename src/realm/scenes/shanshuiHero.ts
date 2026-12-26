import * as THREE from 'three';
import { createShuimoMaterial, createPaperCutoutMaterial } from '../engine/shaders/shuimoMaterial';
import { createMistMaterial } from '../engine/shaders/mistShader';
import type { BuiltRealm, SceneBuildContext } from './types';

// Bend the painted ridgeline around the valley so the flanks pass the camera
// at different depths. The middle stays open for the distant river and Mars.
function valleyRelief() {
  const geo = new THREE.PlaneGeometry(24, 10, 48, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, x * x * .026 + .32 * Math.sin(x * 1.7) + .12 * p.getY(i));
  }
  return geo;
}

export function buildShanshuiHero(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-peaks';
  group.position.set(0, 0, -50);

  const isLite = ctx.tier === 'mobile-lite';
  const ridge = new THREE.Mesh(valleyRelief(), new THREE.MeshBasicMaterial({
    map: ctx.loadTexture('karst.webp'), transparent: true, depthWrite: false, color: '#f5e8d4',
  }));
  ridge.renderOrder = 2;
  group.add(ridge);

  const distance = new THREE.Mesh(new THREE.PlaneGeometry(45, 18),
    createPaperCutoutMaterial(ctx.loadTexture('landscape.webp'), { opacity: .64, fogNear: 22, fogFar: 52 }));
  distance.position.set(2, 2, -15);
  group.add(distance);

  const far = new THREE.Mesh(new THREE.PlaneGeometry(42, 17.5),
    createPaperCutoutMaterial(ctx.loadTexture('karst.webp'), { opacity: .34, fogNear: 19, fogFar: 46 }));
  far.rotation.y = Math.PI;
  far.position.set(6, .3, -10);
  group.add(far);

  // Rising Crimson Mars behind the peaks (interactive!).
  const marsTex = ctx.loadTexture('moons.webp');
  const marsMat = createShuimoMaterial({
    paperColor: '#f6d8c4',
    inkColor: '#61131b',
    midWashColor: '#88202a',
    lightWashColor: '#cf675c',
    accentColor: '#88202a',
    accentMix: 0.32,
    inkStrength: 0.9,
    rimStrength: 0.4,
    map: marsTex,
    mapBlend: 0.88,
    fogNear: 20,
    fogFar: 55,
  });


  const marsMesh = new THREE.Mesh(new THREE.SphereGeometry(2.3, isLite ? 20 : 32, isLite ? 20 : 32), marsMat);
  const { position, uv } = marsMesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .165 + position.getX(i) * .065, .165 + position.getY(i) * .065);
  }
  marsMesh.position.set(1.75, 5.8, -9);
  group.add(marsMesh);

  let marsHovered = false;
  ctx.registerInteractive({
    id: 'peaks-mars',
    realm: 'peaks',
    label: 'Crimson Mars · Jump to Archive Orrery',
    mesh: marsMesh,
    onHover: (hovered) => {
      marsHovered = hovered;
      marsMat.uniforms.uAccentMix.value = hovered ? 0.56 : 0.32;
      if (hovered) ctx.sound.playPluck(6);
    },
    onClick: () => {
      ctx.sound.playBrushSweep();
      ctx.jumpToRealm('archive');
    },
  });

  // Volumetric FBM ink-mist ribbons drifting across the valley floor.
  const mistMats: THREE.ShaderMaterial[] = [];
  const mistCount = isLite ? 3 : 4;
  const mistConfigs: [x: number, y: number, z: number, w: number, h: number, speed: number][] = [
    [-0.5, 0.3, 3.4, 22, 5.2, 0.036],
    [2.5, 1.3, -1.8, 24, 5.8, -0.028],
    [-1.5, 2.0, -6.4, 26, 6.4, 0.022],
    [1.0, 0.6, 6.5, 18, 4.4, -0.03],
  ];
  for (let i = 0; i < mistCount; i++) {
    const [x, y, z, w, h, speed] = mistConfigs[i];
    const m = createMistMaterial({ opacity: 0.48, speed, scale: 3.1 + i * 0.35 });
    mistMats.push(m);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    plane.position.set(x, y, z);
    plane.renderOrder = z > 0 ? 3 : 1;
    group.add(plane);
  }

  // Instanced flock of ink birds soaring across the canyon.
  const birdCount = isLite ? 8 : 16;
  const silhouette = new THREE.Shape();
  silhouette.moveTo(-.42, .13);
  silhouette.bezierCurveTo(-.23, .14, -.14, .13, 0, .01);
  silhouette.bezierCurveTo(.15, .12, .22, .16, .42, .13);
  silhouette.quadraticCurveTo(.15, .09, .025, -.035);
  silhouette.lineTo(.045, -.09);
  silhouette.lineTo(0, -.065);
  silhouette.lineTo(-.045, -.09);
  silhouette.lineTo(-.025, -.035);
  silhouette.quadraticCurveTo(-.16, .09, -.42, .13);
  const wingGeo = new THREE.ShapeGeometry(silhouette, 6);
  const birdMat = new THREE.MeshBasicMaterial({ color: '#1f1c18', side: THREE.DoubleSide });
  const birds = new THREE.InstancedMesh(wingGeo, birdMat, birdCount);
  const birdSeeds = Array.from({ length: birdCount }, (_, i) => ({
    phase: i * 0.72,
    radius: 3.0 + (i % 5) * 1.1,
    height: 3.1 + (i % 4) * 0.72,
    speed: 0.24 + (i % 3) * 0.06,
    scale: .23 + (i % 4) * .057,
  }));
  group.add(birds);

  const dummy = new THREE.Object3D();

  return {
    id: 'peaks',
    group,
    update(elapsed, _delta, _scrollT, inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;

      const moodBoost = inkMood === 'deep' ? 1.22 : inkMood === 'mist' ? 0.72 : 1.0;
      const narrow = ctx.camera.aspect < 1;
      ridge.position.set(narrow ? -1.24 : -1.93, narrow ? 4.25 : 2.08, -2);
      ridge.scale.set(narrow ? .47 : Math.max(.86, ctx.camera.aspect * .55), narrow ? .65 : .91, .5);
      ridge.material.opacity = Math.min(1, .96 * moodBoost);
      marsMesh.position.x = narrow ? .28 : 1.42;
      marsMesh.scale.setScalar(narrow ? .61 : .88);
      marsMat.uniforms.uTime.value = elapsed;
      marsMat.uniforms.uInkStrength.value = moodBoost;
      for (const m of mistMats) {
        m.uniforms.uTime.value = elapsed;
      }

      marsMesh.position.y = (narrow ? 7.45 : 5.8) + (ctx.reducedMotion ? 0 : Math.sin(elapsed * .45) * .16);
      marsMesh.rotation.z = ctx.reducedMotion ? 0 : Math.sin(elapsed * .22) * (marsHovered ? .16 : .05);

      if (!ctx.reducedMotion || !birds.instanceMatrix.version) {
        for (let i = 0; i < birdCount; i++) {
          const b = birdSeeds[i];
          const t = (ctx.reducedMotion ? 0 : elapsed) * b.speed + b.phase;
          const x = Math.cos(t) * b.radius + 0.5;
          const z = Math.sin(t * 0.75) * 4.2 - 1.5;
          const y = b.height + Math.sin(t * 2.2) * 0.24;
          dummy.position.set(x, y, z);
          dummy.rotation.set(Math.sin(elapsed * 4 + b.phase) * .65, Math.cos(t) * .5, Math.sin(t) * .23);
          dummy.scale.setScalar(b.scale);
          dummy.updateMatrix();
          birds.setMatrixAt(i, dummy.matrix);
        }
        birds.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
