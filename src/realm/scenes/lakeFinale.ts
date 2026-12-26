import * as THREE from 'three';
import { createShuimoMaterial, createPaperCutoutMaterial } from '../engine/shaders/shuimoMaterial';
import { createInkWaterMaterial } from '../engine/shaders/waterShader';
import { createMistMaterial } from '../engine/shaders/mistShader';
import type { BuiltRealm, SceneBuildContext } from './types';

function createPagodaEaveGeometry(radius: number, height: number): THREE.LatheGeometry {
  // Concave upturned traditional Chinese pavilion roof profile.
  const pts = [
    new THREE.Vector2(0.02, height),
    new THREE.Vector2(radius * 0.25, height * 0.72),
    new THREE.Vector2(radius * 0.58, height * 0.34),
    new THREE.Vector2(radius * 0.88, height * 0.14),
    new THREE.Vector2(radius, height * 0.22), // Graceful upturned eave lip!
  ];
  return new THREE.LatheGeometry(pts, 6);
}

function createEclipseShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTransit;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float rSun = length(p);
        float rMoon = length(p - vec2(uTransit * 0.22, 0.0));

        // Feathered solar corona glowing in warm amber and cinnabar wash.
        float corona = exp(-max(0.0, rSun - 0.43) * 6.5) * smoothstep(1.0, 0.42, rSun);
        float sunDisc = smoothstep(0.45, 0.425, rSun);
        float moonMask = smoothstep(0.455, 0.435, rMoon);

        vec3 coronaCol = mix(vec3(0.53, 0.125, 0.165), vec3(0.95, 0.72, 0.46), smoothstep(0.75, 0.42, rSun));
        vec3 sunCol = mix(vec3(0.84, 0.32, 0.22), vec3(0.98, 0.85, 0.62), smoothstep(0.45, 0.1, rSun));
        vec3 inkMoon = vec3(0.11, 0.10, 0.09);

        vec3 col = coronaCol;
        col = mix(col, sunCol, sunDisc);
        col = mix(col, inkMoon, moonMask);

        float alpha = clamp(corona * 0.78 + sunDisc + moonMask, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    uniforms: {
      uTransit: { value: 0.12 },
    },
  });
}

export function buildLakeFinale(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-lake';
  const origin = new THREE.Vector3(0, 0, -300);
  group.position.copy(origin);

  const isLite = ctx.tier === 'mobile-lite';
  const mats: THREE.ShaderMaterial[] = [];

  // 1. Circular Moon-Gate (Yuèdòngmén) welcoming visitors from the cosmic archive into the lakeside world.
  const gateMat = createShuimoMaterial({
    paperColor: '#f8eedc',
    inkColor: '#2c251f',
    midWashColor: '#766757',
    lightWashColor: '#dfd1bc',
    inkStrength: 0.82,
    rimStrength: 0.62,
    fogNear: 12,
    fogFar: 38,
  });
  mats.push(gateMat);

  const moonGate = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.18, 12, 48), gateMat);
  moonGate.position.set(0.4, 2.75, 13.5);
  group.add(moonGate);

  // 2. Interactive Ink-Ripple Lake Surface.
  const water = createInkWaterMaterial('#faf0df');
  const lakePlane = new THREE.Mesh(new THREE.PlaneGeometry(38, 26, 1, 1), water.material);
  lakePlane.rotation.x = -Math.PI / 2;
  lakePlane.position.set(0.5, -0.05, -2.5);
  group.add(lakePlane);

  // 3. Distant Misty Shore Cutout (reusing public/lake.webp).
  const lakeTex = ctx.loadTexture('lake.webp');
  const shoreMat = createPaperCutoutMaterial(lakeTex, { opacity: 0.88, fogNear: 14, fogFar: 46 });
  const shorePlane = new THREE.Mesh(new THREE.PlaneGeometry(31, 10.8), shoreMat);
  shorePlane.position.set(0.8, 3.6, -12.6);
  group.add(shorePlane);

  // 4. Stylized 3D Lakeside Pavilion with upturned curved eaves on right rocky shore.
  const pavilion = new THREE.Group();
  pavilion.position.set(5.1, 0.02, -4.6);
  pavilion.rotation.y = -0.32;

  const rockMat = createShuimoMaterial({
    inkColor: '#25211d',
    midWashColor: '#695f55',
    lightWashColor: '#d0c4b2',
    inkStrength: 0.85,
    rimStrength: 0.65,
    fogNear: 12,
    fogFar: 38,
  });
  const roofMat = createShuimoMaterial({
    inkColor: '#1e1a17',
    midWashColor: '#4c443c',
    lightWashColor: '#a89d8d',
    inkStrength: 0.96,
    rimStrength: 0.72,
    side: THREE.DoubleSide,
    fogNear: 12,
    fogFar: 38,
  });
  mats.push(rockMat, roofMat);

  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.95, 0.45, 9), rockMat);
  rockBase.position.y = 0.16;
  pavilion.add(rockBase);

  const pillarGeo = new THREE.CylinderGeometry(0.045, 0.052, 1.72, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pillar = new THREE.Mesh(pillarGeo, roofMat);
    pillar.position.set(Math.cos(a) * 0.94, 1.24, Math.sin(a) * 0.94);
    pavilion.add(pillar);
  }

  // Two hexagonal rails and a beam tie the open bays together.
  for (const y of [.52, .72, 1.98]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(.94, y > 1 ? .065 : .027, 5, 6), roofMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = y;
    pavilion.add(rail);
  }

  const lowerRoof = new THREE.Mesh(createPagodaEaveGeometry(1.85, 0.72), roofMat);
  lowerRoof.position.y = 2.02;
  pavilion.add(lowerRoof);

  const upperRoof = new THREE.Mesh(createPagodaEaveGeometry(1.06, 0.56), roofMat);
  upperRoof.position.y = 2.66;
  pavilion.add(upperRoof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), roofMat);
  finial.position.y = 3.26;
  pavilion.add(finial);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#9c222d' }),
  );
  lantern.position.set(0, 1.78, 0);
  lantern.scale.y = 1.28;
  pavilion.add(lantern);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .58, 5), roofMat);
  cord.position.y = 1.84;
  pavilion.add(cord);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(.015, .04, .17, 6), lantern.material);
  tassel.position.y = 1.51;
  pavilion.add(tassel);
  group.add(pavilion);

  ctx.registerInteractive({
    id: 'lake-pavilion',
    realm: 'lake',
    label: 'Lakeside Pavilion · Community & Involvement',
    mesh: pavilion,
    onHover: (hovered) => {
      roofMat.uniforms.uAccentMix.value = hovered ? 0.25 : 0;
      if (hovered) ctx.sound.playPluck(4);
    },
    onClick: () => {
      ctx.sound.playSealStamp();
      ctx.setActiveCardData('lake', 'community');
    },
  });

  // 5. Gently bobbing wooden sampan boat placed clearly center-right of the floating card.
  const boat = new THREE.Group();
  boat.position.set(0.85, 0.05, -2.2);
  boat.rotation.y = 0.22;

  // Taper both ends of the sampan and lift the gunwales above the waterline.
  const hullShape = new THREE.BoxGeometry(2.25, .24, .72, 12);
  const vertices = hullShape.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const t = vertices.getX(i) / 1.125;
    const y = vertices.getY(i);
    vertices.setY(i, y + t * t * .21);
    vertices.setZ(i, vertices.getZ(i) * (1 - .87 * t * t) * (y > 0 ? 1 : .62));
  }
  hullShape.computeVertexNormals();
  const hull = new THREE.Mesh(hullShape, roofMat);
  boat.add(hull);
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.82, 12, 1, false, 0, Math.PI),
    gateMat,
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.position.set(-0.15, 0.11, 0);
  boat.add(canopy);
  const hoop = new THREE.TorusGeometry(.305, .016, 4, 14, Math.PI);
  for (const x of [-.55, -.35, -.15, .05, .25]) {
    const rib = new THREE.Mesh(hoop, roofMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(x, .11, 0);
    boat.add(rib);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.016, .025, 1.55, 6), roofMat);
  pole.rotation.z = -.94;
  pole.position.set(.73, .23, .34);
  boat.add(pole);
  group.add(boat);

  ctx.registerInteractive({
    id: 'lake-boat',
    realm: 'lake',
    label: 'Drifting Sampan · About Kent & Current Work',
    mesh: boat,
    onHover: (hovered) => {
      if (hovered) ctx.sound.playWaterDrop();
    },
    onClick: () => {
      ctx.sound.playPluck(2);
      ctx.setActiveCardData('lake', 'about');
    },
  });

  // 6. Feathered 3D Solar Eclipse Shader over the serene horizon.
  const eclipseMat = createEclipseShaderMaterial();
  const eclipsePlane = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9), eclipseMat);
  eclipsePlane.position.set(0.2, 5.4, -11.5);
  group.add(eclipsePlane);

  ctx.registerInteractive({
    id: 'lake-eclipse',
    realm: 'lake',
    label: 'Solar Eclipse · Contact & Collaborations',
    mesh: eclipsePlane,
    onClick: () => {
      ctx.sound.playSealStamp();
      ctx.setActiveCardData('lake', 'contact');
    },
  });

  // Low lake mist layer.
  const mistMat = createMistMaterial({ opacity: 0.34, speed: 0.02, scale: 3.4 });
  const mistPlane = new THREE.Mesh(new THREE.PlaneGeometry(28, 5.0), mistMat);
  mistPlane.position.set(0.5, 1.25, -8.5);
  group.add(mistPlane);

  let lastRippleTime = -10;

  return {
    id: 'lake',
    group,
    onPointerMove(raycaster: THREE.Raycaster, elapsed: number) {
      if (isLite) return;
      if (elapsed - lastRippleTime < 0.16) return;
      const hits = raycaster.intersectObject(lakePlane, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        water.spawnRipple(pt.x, pt.z, elapsed, 0.95);
        lastRippleTime = elapsed;
        ctx.sound.playWaterDrop();
      }
    },
    update(elapsed, _delta, _scrollT, inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;

      const moodBoost = inkMood === 'deep' ? 1.2 : inkMood === 'mist' ? 0.72 : 1.0;
      for (const m of mats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uInkStrength.value = 0.9 * moodBoost;
      }
      water.material.uniforms.uTime.value = elapsed;
      mistMat.uniforms.uTime.value = elapsed;

      if (!ctx.reducedMotion && elapsed - lastRippleTime > 2.4) {
        water.spawnRipple(origin.x + 0.85, origin.z - 2.2, elapsed, 0.65);
        lastRippleTime = elapsed;
      }

      if (!ctx.reducedMotion) {
        boat.position.y = 0.05 + Math.sin(elapsed * 1.1) * 0.045;
        boat.rotation.z = Math.sin(elapsed * 0.85) * 0.028;
        eclipseMat.uniforms.uTransit.value = Math.sin(elapsed * 0.22);
      }
    },
  };
}
