import * as THREE from 'three';
import { records } from '../../data/records';
import { createShuimoMaterial } from '../engine/shaders/shuimoMaterial';
import type { BuiltRealm, FocusTarget, SceneBuildContext } from './types';

// Bake the caption and broken brush halo once per selection change.
function paintMoon(tex: THREE.CanvasTexture, atlas: HTMLImageElement, index: number, no: string, lit: boolean) {
  const g = tex.image.getContext('2d')!;
  const cell = atlas.width / 3;
  g.clearRect(0, 0, 320, 320);
  g.drawImage(atlas, index % 3 * cell + 2, Math.floor(index / 3) * cell + 2,
    cell - 4, cell - 4, 32, 15, 256, 256);
  if (lit) {
    g.strokeStyle = '#962b29';
    for (const [radius, width, start, end] of [[136, 5, 1.8, 7.5], [142, 2, 3.6, 6.6]]) {
      g.lineWidth = width;
      g.beginPath();
      g.arc(160, 143, radius, start, end);
      g.stroke();
    }
  }
  g.fillStyle = lit ? '#88202a' : '#302a24';
  g.beginPath();
  g.roundRect(91, 248, 138, 66, 10);
  g.fill();
  g.fillStyle = '#fff6e5';
  g.font = 'bold 58px monospace';
  g.textAlign = 'center';
  g.fillText(no, 160, 301);
  tex.needsUpdate = true;
}

export function buildCosmicArchive(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-archive';
  // Reserve the lower portion for the mobile sheet and the left side for desktop notes.
  function fitOrbit() {
    const { aspect, fov } = ctx.camera;
    const height = 2 * 10.9 * Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const portrait = aspect < 1;
    const scale = portrait ? Math.min(height * aspect / 11.8, height / 21) : Math.min(.87, aspect * .49);
    group.scale.setScalar(scale);
    group.position.set(1.3 + (portrait ? 0 : height * aspect * .105), 3 + height * (portrait ? .195 : .025), -250);
  }
  fitOrbit();

  function moonFocus(id: string, sprite: THREE.Sprite): FocusTarget {
    const scale = group.scale.x;
    const portrait = ctx.camera.aspect < 1;
    const lookAt = sprite.getWorldPosition(new THREE.Vector3());
    lookAt.x -= portrait ? 0 : .52 * scale;
    lookAt.y -= portrait ? .88 * scale : 0;
    return {
      id: 'archive-' + id,
      position: lookAt.clone().addScaledVector(new THREE.Vector3(-.3, .4, portrait ? 4.7 : 3.8), scale),
      lookAt,
    };
  }

  const isLite = ctx.tier === 'mobile-lite';
  const archive = records.filter(r => !r.featured);

  const orrery = new THREE.Group();
  orrery.rotation.z = -0.24;
  orrery.rotation.x = 0.45;
  group.add(orrery);

  // Central painted ink Saturn.
  const atlas = ctx.loadTexture('moons.webp');
  const saturnMat = createShuimoMaterial({
    paperColor: '#f5e7d0',
    inkColor: '#251f19',
    midWashColor: '#6f5e4d',
    lightWashColor: '#cfc0aa',
    inkStrength: 0.96,
    rimStrength: 0.72,
    map: atlas,
    mapBlend: 0.8,
    fogNear: 16,
    fogFar: 46,
  });
  const saturn = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, isLite ? 20 : 32, isLite ? 20 : 32),
    saturnMat,
  );
  // Project the banded wash onto the globe without wrapping the painted limb around its equator.
  const { position, uv } = saturn.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .83 + position.getX(i) * .083, .165 + position.getY(i) * .083);
  }
  saturn.rotation.x = -.45;
  orrery.add(saturn);

  // Concentric brushed ink-stroke rings.
  const ringConfigs: [inner: number, outer: number, opacity: number][] = [
    [2.32, 2.48, 0.65],
    [2.62, 3.16, 0.32],
    [3.28, 3.35, 0.56],
    [3.88, 3.94, 0.34],
  ];
  for (const [inner, outer, opacity] of ringConfigs) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, isLite ? 40 : 64),
      new THREE.MeshBasicMaterial({
        color: '#573d2c',
        depthWrite: false,
        side: THREE.DoubleSide,
        transparent: true,
        opacity,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    orrery.add(ring);
  }

  // 7 interactive orbiting moons rendered as crisp camera-facing circular ink medallions (006 - 012).
  interface MoonNode {
    id: string;
    sprite: THREE.Sprite;
    angle: number;
    radiusX: number;
    radiusZ: number;
    texture: THREE.CanvasTexture;
    paintedLit?: boolean;
    hovered: boolean;
  }

  const moons: MoonNode[] = [];
  let activeMoonId = archive[0]?.id ?? '';
  let anyHovered = false;

  archive.forEach((project, idx) => {
    const angle = (idx / archive.length) * Math.PI * 2 + 0.4;
    const radiusX = 4.35;
    const radiusZ = 2.4;

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
    sprite.position.set(Math.cos(angle) * radiusX, Math.sin(angle) * 2.05, -Math.sin(angle) * radiusZ);
    sprite.renderOrder = 2;
    orrery.add(sprite);

    const node: MoonNode = {
      id: project.id,
      sprite,
      angle,
      radiusX,
      radiusZ,
      texture,
      hovered: false,
    };
    moons.push(node);

    ctx.registerInteractive({
      id: `archive-${project.id}`,
      realm: 'archive',
      label: `${project.no} ${project.name} · Inspect Archive Record`,
      mesh: sprite,
      onHover: (hovered) => {
        node.hovered = hovered;
        anyHovered = moons.some(m => m.hovered);
        if (hovered) {
          activeMoonId = project.id;
          syncMoonVisuals();
          ctx.setActiveCardData('archive', project.id);
          ctx.sound.playPluck(idx % 7);
        }
      },
      onClick: () => {
        activeMoonId = project.id;
        syncMoonVisuals();
        ctx.sound.playSealStamp();
        ctx.focusCamera(moonFocus(project.id, sprite));
        ctx.setActiveCardData('archive', project.id);
      },
    });
  });

  function syncMoonVisuals() {
    moons.forEach((m, index) => {
      const lit = m.id === activeMoonId || m.hovered;
      m.sprite.scale.setScalar(lit ? 1.92 : 1.55);
      if (atlas.image instanceof HTMLImageElement && lit !== m.paintedLit) {
        paintMoon(m.texture, atlas.image, index, archive[index].no, lit);
        m.paintedLit = lit;
      }
    });
  }
  syncMoonVisuals();

  // Subtle floating ink-dust stars around the cosmic wash.
  const starCount = isLite ? 45 : 110;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 18;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#3b3229', size: 0.065, transparent: true, opacity: 0.52 }),
  );
  group.add(stars);

  let orbitPhase = 0;

  return {
    id: 'archive',
    group,
    dispose() {
      for (const moon of moons) {
        moon.texture.dispose();
        moon.sprite.material.dispose();
      }
    },
    selectItem(itemId: string) {
      activeMoonId = itemId;
      syncMoonVisuals();
    },
    getFocusForItem(itemId: string): FocusTarget | null {
      const found = moons.find(m => m.id === itemId);
      if (!found) return null;
      return moonFocus(itemId, found.sprite);
    },
    update(elapsed, delta, _scrollT, inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;
      if (!ctx.isFocused()) fitOrbit();

      if (atlas.image && moons[0]?.paintedLit === undefined) {
        syncMoonVisuals();
      }
      saturnMat.uniforms.uTime.value = elapsed;
      saturnMat.uniforms.uInkStrength.value = inkMood === 'deep' ? 1.18 : inkMood === 'mist' ? 0.74 : 0.96;

      if (!ctx.reducedMotion) {
        if (!ctx.isFocused() && !anyHovered) orbitPhase += delta * .095;
        for (const m of moons) {
          const a = m.angle + orbitPhase;
          m.sprite.position.set(Math.cos(a) * m.radiusX, Math.sin(a) * 2.05, -Math.sin(a) * m.radiusZ);
        }
      }
    },
  };
}

