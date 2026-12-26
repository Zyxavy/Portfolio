import * as THREE from 'three';
import { createShuimoMaterial, createPaperCutoutMaterial } from '../engine/shaders/shuimoMaterial';
import { createMistMaterial } from '../engine/shaders/mistShader';
import type { BuiltRealm, SceneBuildContext } from './types';

function createLotusPetalGeometry(): THREE.BufferGeometry {
  // Interior vertices let the light roll across the cupped face of each petal.
  const geo = new THREE.PlaneGeometry(1, 1, 6, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + .5;
    const u = pos.getX(i) * 2;
    const width = .09 * Math.pow(Math.sin(t * Math.PI), .72);
    pos.setXYZ(i, u * width, t * .36, .065 * Math.sin(t * Math.PI) - .45 * u * u * width);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildStudioDesk(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-study';

  const mats: THREE.ShaderMaterial[] = [];

  const desk = new THREE.Group();
  group.add(desk);
  const gold = new THREE.MeshBasicMaterial({ color: '#e7b96c' });
  const lacquer = new THREE.MeshBasicMaterial({ color: '#381e18' });
  const railMat = createShuimoMaterial({
    paperColor: '#ae7951', inkColor: '#271915', midWashColor: '#593122',
    lightWashColor: '#84523b', rimStrength: .48,
  });
  mats.push(railMat);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(7.4, .22, 4.3), railMat);
  tableTop.position.set(.45, -.115, -.1);
  desk.add(tableTop);
  const veneer = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 4.3),
    new THREE.MeshBasicMaterial({ map: ctx.loadTexture('walnut.webp'), color: '#ead9cb' }));
  veneer.rotation.x = -Math.PI / 2;
  veneer.position.set(.45, 0, -.1);
  desk.add(veneer);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(7.12, .25, 4.05), lacquer);
  apron.position.set(.45, -.34, -.1);
  desk.add(apron);
  const leg = new THREE.BoxGeometry(.32, 5, .32);
  for (const x of [-2.63, 3.53]) {
    const support = new THREE.Mesh(leg, railMat);
    support.position.set(x, -2.88, 1.56);
    desk.add(support);
  }
  const lip = new THREE.Mesh(new THREE.BoxGeometry(7.41, .018, 4.31), gold);
  lip.position.set(.45, -.139, -.1);
  desk.add(lip);

  // A single stationary shadow layer keeps the props grounded without a shadow pass.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 600;
  const g = canvas.getContext('2d')!;
  g.scale(canvas.width / 7.4, canvas.height / 4.3);
  g.translate(3.25, 2.25);
  function shadow(x: number, z: number, width: number, length: number, angle = 0) {
    g.save();
    // Cast only the blurred shadow onto the canvas, with the solid shape offscreen.
    g.translate(x + .04 - 7.4, z + .045);
    g.shadowOffsetX = canvas.width;
    g.rotate(angle);
    g.shadowColor = 'rgba(24, 9, 6, .78)';
    g.shadowBlur = 16;
    g.fillStyle = '#150a06';
    g.beginPath();
    g.roundRect(-width / 2, -length / 2, width, length, Math.min(width, length) * .22);
    g.fill();
    g.restore();
  }
  const shadeMap = new THREE.CanvasTexture(canvas);
  const shade = new THREE.Mesh(veneer.geometry, new THREE.MeshBasicMaterial({
    map: shadeMap, transparent: true, depthWrite: false,
  }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(.45, .003, -.1);
  desk.add(shade);

  const moonWindow = new THREE.Group();
  group.add(moonWindow);
  // Concentric lacquer mouldings and the sill of the moon window.
  for (const [radius, thickness, finish] of [
    [3.45, .115, railMat], [3.29, .024, gold], [3.21, .035, lacquer],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 8, 72), finish);
    ring.position.set(.75, 2.85, -4.4);
    moonWindow.add(ring);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(15, .14, .38), railMat);
  sill.position.set(.75, .4, -4.35);
  moonWindow.add(sill);

  const landscapeTex = ctx.loadTexture('landscape.webp');
  const backdropMat = createPaperCutoutMaterial(landscapeTex, { opacity: 0.56, fogNear: 8, fogFar: 28 });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 6.2), backdropMat);
  backdrop.position.set(1.2, 2.95, -6.2);
  group.add(backdrop);

  const windowMistMat = createMistMaterial({ opacity: 0.45, speed: 0.025, scale: 3.0 });
  const windowMist = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), windowMistMat);
  windowMist.position.set(0.8, 1.35, -5.2);
  group.add(windowMist);

  // 1. UNROLLED XUAN SCROLL (Positioned cleanly center-right so floating card never covers it).
  const scrollGroup = new THREE.Group();
  scrollGroup.position.set(0.65, 0.03, -0.25);

  shadow(.65, -.25, 3.6, 2.14);
  const scrollMat = createShuimoMaterial({
    paperColor: '#fdf5e7',
    inkColor: '#191815',
    midWashColor: '#5c5247',
    lightWashColor: '#dfd3bf',
    inkStrength: 0.85,
    rimStrength: 0.28,
    map: ctx.loadTexture('handscroll.webp'),
    mapBlend: 0.94,
    fogNear: 14,
    fogFar: 34,
  });
  mats.push(scrollMat);

  const scrollGeo = new THREE.PlaneGeometry(3.35, 2.08, 24, 6);
  const posAttr = scrollGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const edgeCurl = Math.pow(Math.abs(x) / 1.675, 4) * 0.085;
    posAttr.setZ(i, edgeCurl);
  }
  scrollGeo.computeVertexNormals();
  const scrollSheet = new THREE.Mesh(scrollGeo, scrollMat);
  scrollSheet.rotation.x = -Math.PI / 2;
  scrollGroup.add(scrollSheet);

  const rollerGeo = new THREE.CylinderGeometry(0.082, 0.082, 2.28, 16);
  const capGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.11, 16);
  const cinnabarMat = createShuimoMaterial({
    inkColor: '#68141d',
    midWashColor: '#88202a',
    lightWashColor: '#b5494e',
    accentColor: '#88202a',
    accentMix: 0.62,
    inkStrength: 1.0,
    rimStrength: 0.48,
    fogNear: 14,
    fogFar: 34,
  });
  mats.push(cinnabarMat);

  for (const dir of [-1, 1]) {
    const roller = new THREE.Mesh(rollerGeo, railMat);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(dir * 1.7, 0.08, 0);
    scrollGroup.add(roller);
    for (const end of [-1, 1]) {
      const cap = new THREE.Mesh(capGeo, cinnabarMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(dir * 1.7, 0.08, end * 1.16);
      scrollGroup.add(cap);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(.092, .092, .036, 16), gold);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(dir * 1.7, .08, end * 1.09);
      scrollGroup.add(collar);
    }
  }

  const scrollMistMat = createMistMaterial({ opacity: 0.3, speed: 0.065, scale: 3.6 });
  const scrollMist = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 1.88), scrollMistMat);
  scrollMist.rotation.x = -Math.PI / 2;
  scrollMist.position.y = 0.13;
  scrollGroup.add(scrollMist);
  desk.add(scrollGroup);

  let scrollHovered = false;
  ctx.registerInteractive({
    id: 'desk-scroll',
    realm: 'study',
    label: 'Unrolled Xuan Scroll · Enter Shanshui Peaks',
    mesh: scrollGroup,
    onHover: (hovered) => {
      scrollHovered = hovered;
      scrollMat.uniforms.uAccentMix.value = hovered ? 0.16 : 0;
      if (hovered) ctx.sound.playBrushSweep();
    },
    onClick: () => {
      ctx.sound.playBrushSweep();
      ctx.jumpToRealm('peaks');
    },
  });

  // Carved slate inkstone with a raised lip and a pool of liquid ink.
  const inkstoneGroup = new THREE.Group();
  inkstoneGroup.position.set(2.97, .01, .21);
  shadow(2.97, .21, .84, 1.04);
  const stoneMat = createShuimoMaterial({
    paperColor: '#89847e',
    inkColor: '#161513',
    midWashColor: '#36322e',
    lightWashColor: '#69625a',
    inkStrength: 1.15,
    rimStrength: 0.8,
    fogNear: 14,
    fogFar: 34,
  });
  mats.push(stoneMat);

  const stoneBody = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(.36, 0), new THREE.Vector2(.43, .055),
    new THREE.Vector2(.44, .15), new THREE.Vector2(.4, .195), new THREE.Vector2(.34, .185),
    new THREE.Vector2(.3, .12), new THREE.Vector2(0, .12),
  ], 32), stoneMat);
  stoneBody.scale.z = 1.24;
  inkstoneGroup.add(stoneBody);
  const stoneRim = new THREE.Mesh(new THREE.TorusGeometry(.389, .008, 5, 32), gold);
  stoneRim.rotation.x = Math.PI / 2;
  stoneRim.scale.y = 1.24;
  stoneRim.position.y = .196;
  inkstoneGroup.add(stoneRim);

  const liquidInkMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c);
        float ring = sin(r * 28.0 - uTime * 3.8) * 0.5 + 0.5;
        float sheen = smoothstep(0.55, 0.95, ring) * (0.14 + uPulse * 0.35) * smoothstep(0.5, 0.05, r);
        vec3 base = vec3(0.08, 0.075, 0.07);
        vec3 col = mix(base, vec3(0.58, 0.49, 0.42), sheen);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
    },
  });
  const inkPool = new THREE.Mesh(new THREE.CircleGeometry(.324, 32), liquidInkMat);
  inkPool.rotation.x = -Math.PI / 2;
  inkPool.scale.y = 1.24;
  inkPool.position.y = .15;
  inkstoneGroup.add(inkPool);
  desk.add(inkstoneGroup);

  let inkPulse = 0;
  ctx.registerInteractive({
    id: 'desk-inkstone',
    realm: 'study',
    label: 'Inkstone · Shift Ink Wash Density',
    mesh: inkstoneGroup,
    onHover: (hovered) => {
      stoneMat.uniforms.uAccentMix.value = hovered ? 0.28 : 0;
      if (hovered) inkPulse = Math.max(inkPulse, 0.65);
    },
    onClick: () => {
      inkPulse = 1.3;
      ctx.sound.playWaterDrop();
      ctx.cycleInkMood();
    },
  });

  // 3. CALLIGRAPHY BRUSH (毛笔) placed gracefully in foreground right-of-card.
  const brushGroup = new THREE.Group();
  brushGroup.position.set(.52, .01, 1.31);
  brushGroup.rotation.y = .16;
  shadow(.52, 1.31, 2.11, .105, -.16);

  const restMat = createShuimoMaterial({
    paperColor: '#f7eee0',
    inkColor: '#3a342c',
    midWashColor: '#9c9282',
    lightWashColor: '#e4dac9',
    inkStrength: 0.58,
    rimStrength: 0.62,
    fogNear: 14,
    fogFar: 34,
  });
  mats.push(restMat);
  // A three-peak porcelain brush rest with a saddle between the peaks.
  const rest = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(.155, 0), new THREE.Vector2(.13, .085),
    new THREE.Vector2(.058, .19), new THREE.Vector2(0, .21),
  ], 12);
  for (const z of [-.16, 0, .16]) {
    const peak = new THREE.Mesh(rest, restMat);
    peak.position.z = z;
    peak.scale.y = z === 0 ? .79 : 1.18;
    brushGroup.add(peak);
  }

  const brushPivot = new THREE.Group();
  brushPivot.position.y = .22;
  const bamboo = createShuimoMaterial({
    paperColor: '#ffe5ab', inkColor: '#472518', midWashColor: '#975128',
    lightWashColor: '#d79c50', grainScale: 8,
  });
  mats.push(bamboo);
  function sleeve(x: number, length: number, radius: number, finish: THREE.Material) {
    const piece = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), finish);
    piece.rotation.z = Math.PI / 2;
    piece.position.x = x;
    brushPivot.add(piece);
  }
  sleeve(-.11, 1.62, .046, bamboo);
  sleeve(-.86, .18, .052, lacquer);
  sleeve(.63, .22, .058, lacquer);
  for (const x of [-.92, -.78, .54, .68, .72]) sleeve(x, .018, .061, gold);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(.055, .012, 5, 12), cinnabarMat);
  loop.position.x = -1;
  brushPivot.add(loop);
  const tip = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(.044, 0), new THREE.Vector2(.065, .066),
    new THREE.Vector2(.057, .15), new THREE.Vector2(.025, .265), new THREE.Vector2(0, .36),
  ], 14), stoneMat);
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = .74;
  brushPivot.add(tip);
  brushGroup.add(brushPivot);
  // Keep a stationary hit area under the shaft as the brush rises on hover.
  const brushHit = new THREE.Mesh(new THREE.BoxGeometry(2.15, .34, .29), lacquer);
  brushHit.position.y = .22;
  brushHit.visible = false;
  brushGroup.add(brushHit);
  desk.add(brushGroup);

  let brushHovered = false;
  let brushArcTimer = 0;
  function exploreWork() {
    brushArcTimer = 1;
    ctx.sound.playBrushSweep();
    ctx.jumpToRealm('work');
  }
  ctx.registerInteractive({
    id: 'desk-brush',
    realm: 'study',
    label: 'Calligraphy Brush · Explore Selected Work',
    mesh: brushGroup,
    onHover: (hovered) => {
      brushHovered = hovered;
      if (hovered) ctx.sound.playPluck(3);
    },
    onClick: exploreWork,
  });

  // 4. CINNABAR SEAL STAMP (印章) - Refined stone seal on right foreground.
  const sealGroup = new THREE.Group();
  sealGroup.position.set(1.99, .02, 1.23);
  sealGroup.rotation.y = -.25;
  shadow(1.99, 1.23, .4, .4, .25);
  const sealBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.36), restMat);
  sealBody.position.y = 0.29;
  sealGroup.add(sealBody);

  const sealBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), cinnabarMat);
  sealBase.position.y = 0.04;
  sealGroup.add(sealBase);

  const sealCap = new THREE.Mesh(new THREE.BoxGeometry(.39, .07, .39), cinnabarMat);
  sealCap.position.y = .57;
  sealGroup.add(sealCap);
  const sealFinial = new THREE.Mesh(new THREE.TorusGeometry(.107, .037, 8, 20), cinnabarMat);
  sealFinial.position.y = .69;
  sealGroup.add(sealFinial);
  for (const y of [.105, .515]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(.368, .022, .368), gold);
    band.position.y = y;
    sealGroup.add(band);
  }
  const mark = new THREE.Mesh(new THREE.TorusGeometry(.077, .012, 4, 4), cinnabarMat);
  mark.position.set(0, .315, .182);
  sealGroup.add(mark);
  desk.add(sealGroup);

  let sealStampAnim = 0;
  ctx.registerInteractive({
    id: 'desk-seal',
    realm: 'study',
    label: 'Cinnabar Seal · Kent Identity & Links',
    mesh: sealGroup,
    onHover: (hovered) => {
      sealFinial.scale.setScalar(hovered ? 1.2 : 1.0);
      if (hovered) ctx.sound.playPluck(5);
    },
    onClick: () => {
      sealStampAnim = 1.0;
      ctx.sound.playSealStamp();
      ctx.openIdentityCard();
    },
  });

  // 5. LOTUS INCENSE VESSEL (莲花香炉 - Genesis Lotus homage) with curved porcelain petals.
  const lotusGroup = new THREE.Group();
  lotusGroup.position.set(2.98, .01, -1.19);
  shadow(2.98, -1.19, .74, .66);
  const celadonMat = createShuimoMaterial({
    paperColor: '#f4ecde',
    inkColor: '#2c332d',
    midWashColor: '#768274',
    lightWashColor: '#d2d8cc',
    inkStrength: 0.76,
    rimStrength: 0.65,
    side: THREE.DoubleSide,
    fogNear: 14,
    fogFar: 34,
  });
  mats.push(celadonMat);

  const bowl = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(.19, 0), new THREE.Vector2(.2, .055), new THREE.Vector2(.16, .08),
    new THREE.Vector2(.29, .14), new THREE.Vector2(.32, .21), new THREE.Vector2(.27, .24),
    new THREE.Vector2(0, .225),
  ], 24), celadonMat);
  lotusGroup.add(bowl);
  for (const [radius, y] of [[.2, .052], [.32, .205]]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, .012, 5, 24), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    lotusGroup.add(band);
  }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(.116, 12, 8), gold);
  heart.position.y = .34;
  lotusGroup.add(heart);
  const porcelain = createShuimoMaterial({
    paperColor: '#fff4e2', inkColor: '#a84c4b', midWashColor: '#df9286',
    lightWashColor: '#f8cfbc', rimStrength: .35, side: THREE.DoubleSide,
  });
  mats.push(porcelain);
  const petalGeo = createLotusPetalGeometry();
  for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
    const count = ringIdx === 0 ? 8 : 6;
    const radius = ringIdx === 0 ? 0.24 : 0.16;
    const tilt = ringIdx === 0 ? .82 : .35;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + ringIdx * 0.35;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(angle) * radius, 0.14 + ringIdx * 0.05, Math.sin(angle) * radius);
      pivot.rotation.y = -angle + Math.PI / 2;
      const petal = new THREE.Mesh(petalGeo, ringIdx === 0 ? celadonMat : porcelain);
      petal.scale.x = 1.55;
      petal.rotation.x = tilt;
      pivot.add(petal);
      lotusGroup.add(pivot);
    }
  }

  const smokeMat = createMistMaterial({ color: '#faf0df', tintColor: '#cfc2ae', opacity: 0.42, speed: 0.14, scale: 2.2 });
  const smokePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.9), smokeMat);
  smokePlane.position.set(0, 1.18, 0);
  smokePlane.raycast = () => {};
  lotusGroup.add(smokePlane);
  desk.add(lotusGroup);

  // A porcelain brush pot on the far side balances the tools by the right roller.
  const pot = new THREE.Group();
  pot.position.set(-1.91, .01, -.89);
  shadow(-1.91, -.89, .64, .58);
  const jar = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(.24, 0), new THREE.Vector2(.25, .06), new THREE.Vector2(.3, .11),
    new THREE.Vector2(.29, .65), new THREE.Vector2(.31, .7), new THREE.Vector2(.26, .71),
    new THREE.Vector2(.24, .58), new THREE.Vector2(0, .57),
  ], 16), celadonMat);
  pot.add(jar);
  const trim = new THREE.TorusGeometry(.3, .016, 6, 20);
  for (const y of [.13, .67]) {
    const rim = new THREE.Mesh(trim, gold);
    rim.position.y = y;
    rim.rotation.x = Math.PI / 2;
    pot.add(rim);
  }
  const handles = new THREE.CylinderGeometry(.033, .038, .84, 10);
  const hairs = new THREE.LatheGeometry([
    new THREE.Vector2(.032, 0), new THREE.Vector2(.047, .08), new THREE.Vector2(0, .29),
  ], 10);
  for (const [i, tilt] of [-.3, -.09, .14, .34].entries()) {
    const pen = new THREE.Group();
    pen.rotation.z = tilt;
    pen.position.set(-tilt * .29, .56 - (i % 2) * .16, i % 2 ? .075 : -.06);
    const handle = new THREE.Mesh(handles, i % 2 ? cinnabarMat : bamboo);
    handle.position.y = .42;
    const hair = new THREE.Mesh(hairs, stoneMat);
    hair.position.y = .84;
    pen.add(handle, hair);
    pot.add(pen);
  }
  desk.add(pot);
  ctx.registerInteractive({
    id: 'desk-brush-pot',
    realm: 'study',
    label: 'Brush Pot · Explore Selected Work',
    mesh: pot,
    onClick: exploreWork,
  });

  ctx.registerInteractive({
    id: 'desk-lotus',
    realm: 'study',
    label: 'Genesis Lotus Vessel · Toggle Ambient Soundscape',
    mesh: lotusGroup,
    onHover: (hovered) => {
      celadonMat.uniforms.uAccentMix.value = hovered ? 0.3 : 0;
    },
    onClick: () => {
      ctx.sound.toggleAudio();
    },
  });

  return {
    id: 'study',
    group,
    dispose() {
      shadeMap.dispose();
    },
    update(elapsed, delta, _scrollT, inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;

      // Keep the desk above the bottom sheet on narrow screens.
      const aspect = ctx.camera.aspect;
      const portrait = aspect < 1;
      const scale = portrait ? Math.min(.62, aspect * .85) : Math.min(1, aspect * .55);
      sill.visible = !portrait;
      moonWindow.position.y = portrait ? 2.25 : 0;
      desk.scale.setScalar(scale);
      desk.rotation.x = portrait ? .45 : .24;
      desk.position.set(portrait ? .24 - scale * .55 : .17, portrait ? 1.8 : .55, -.22);

      const moodBoost = inkMood === 'deep' ? 1.24 : inkMood === 'mist' ? 0.72 : 1.0;
      for (const m of mats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uInkStrength.value = (m === railMat || m === stoneMat ? 1.04 : 0.76) * moodBoost;
      }

      scrollMistMat.uniforms.uTime.value = elapsed;
      scrollMistMat.uniforms.uOpacity.value = scrollHovered ? 0.52 : 0.28;
      windowMistMat.uniforms.uTime.value = elapsed;
      smokeMat.uniforms.uTime.value = elapsed;
      smokeMat.uniforms.uOpacity.value = ctx.sound.isAudioEnabled() ? 0.56 : 0.28;

      liquidInkMat.uniforms.uTime.value = elapsed;
      inkPulse = Math.max(0, inkPulse - delta * 1.1);
      liquidInkMat.uniforms.uPulse.value = inkPulse;

      const targetBrushY = brushHovered ? 0.4 : 0.22;
      brushPivot.position.y = THREE.MathUtils.lerp(brushPivot.position.y, targetBrushY, Math.min(1, delta * 8));
      brushPivot.rotation.z = THREE.MathUtils.lerp(
        brushPivot.rotation.z,
        brushHovered ? 0.1 + Math.sin(elapsed * 3) * 0.04 : 0,
        Math.min(1, delta * 8),
      );
      if (brushArcTimer > 0) {
        brushArcTimer = Math.max(0, brushArcTimer - delta * 1.4);
        brushPivot.rotation.y = Math.sin(brushArcTimer * Math.PI) * 0.5;
      }

      if (sealStampAnim > 0) {
        sealStampAnim = Math.max(0, sealStampAnim - delta * 3.5);
        sealGroup.position.y = 0.02 - Math.sin(sealStampAnim * Math.PI) * 0.04;
      }
    },
  };
}
