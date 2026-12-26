import * as THREE from 'three';
import { records, type Record as ProjectRecord } from '../../data/records';
import { createShuimoMaterial, createPaperCutoutMaterial } from '../engine/shaders/shuimoMaterial';
import { readingArea } from './readingArea';
import type { BuiltRealm, FocusTarget, SceneBuildContext } from './types';

const HEADLINE_ORDER = ['betterpalo', 'selectory', 'eatseetira'];

function getOrderedFeatured(): ProjectRecord[] {
  const featured = records.filter(r => r.featured);
  const stories = featured
    .filter(r => r.category)
    .sort((a, b) => HEADLINE_ORDER.indexOf(a.id) - HEADLINE_ORDER.indexOf(b.id));
  const volumes = featured.filter(r => !r.category);
  return [...stories, ...volumes];
}

function getAssetFilename(id: string): string {
  return id === 'betterpalo' || id === 'selectory' ? `${id}.jpg` : `${id}.webp`;
}

export function buildHandscrollWork(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-work';

  const featured = getOrderedFeatured();
  const mats: THREE.ShaderMaterial[] = [];
  const stationGroups: {
    id: string;
    root: THREE.Group;
    label: THREE.CanvasTexture;
    cover?: THREE.Mesh;
    hovered: boolean;
    focus: FocusTarget;
  }[] = [];

  const rollerMat = createShuimoMaterial({
    inkColor: '#1f1b17',
    midWashColor: '#4c4237',
    lightWashColor: '#9e8f7c',
    inkStrength: 1.0,
    rimStrength: 0.62,
    fogNear: 18,
    fogFar: 46,
  });
  mats.push(rollerMat);

  const gallery = new THREE.Group();
  gallery.position.set(1.1, 2.15, -101.5);
  gallery.rotation.y = -.153;
  group.add(gallery);
  const gold = new THREE.MeshBasicMaterial({ color: '#c59a57' });
  const walnut = new THREE.MeshBasicMaterial({ map: ctx.loadTexture('walnut.webp') });
  const dowel = new THREE.CylinderGeometry(.064, .064, 3.7, 12);
  const collar = new THREE.CylinderGeometry(.075, .075, .085, 12);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(37, 15.4),
    createPaperCutoutMaterial(ctx.loadTexture('karst.webp'), { opacity: .44, fogNear: 18, fogFar: 48 }));
  backdrop.position.set(1, 1.1, -109);
  group.add(backdrop);

  featured.forEach((project, idx) => {
    const station = new THREE.Group();
    const backingMat = createShuimoMaterial({
      paperColor: '#fcf3e3',
      inkColor: '#3a3027',
      midWashColor: '#cfc0aa',
      lightWashColor: '#efe2ce',
      inkStrength: 0.44,
      rimStrength: 0.48,
      fogNear: 18,
      fogFar: 46,
    });
    mats.push(backingMat);
    const backing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.32, 0.06), backingMat);
    station.add(backing);

    const tex = ctx.loadTexture(getAssetFilename(project.id));
    const artMat = new THREE.MeshBasicMaterial({ map: tex });
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 1.72), artMat);
    artMesh.position.set(0, .16, .04);
    station.add(artMesh);
    // The two live site captures appear on inspection, beneath painted covers.
    let cover: THREE.Mesh | undefined;
    if (project.id === 'betterpalo' || project.id === 'selectory') {
      const sheet = new THREE.PlaneGeometry(3.12, 1.72);
      const uv = sheet.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, uv.getY(i) * .5 + (project.id === 'betterpalo' ? .5 : 0));
      }
      cover = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ map: ctx.loadTexture('scroll-covers.webp') }));
      cover.position.set(0, .16, .046);
      station.add(cover);
    }

    const border = new THREE.Mesh(new THREE.PlaneGeometry(3.46, 2.36), walnut);
    border.position.z = -.04;
    station.add(border);
    for (const y of [-1.19, 1.19]) {
      const rod = new THREE.Mesh(dowel, rollerMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.y = y;
      station.add(rod);
      for (const side of [-1, 1]) {
        const band = new THREE.Mesh(collar, gold);
        band.rotation.z = Math.PI / 2;
        band.position.set(side * 1.74, y, 0);
        station.add(band);
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 96;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#faf0df';
    g.fillRect(0, 0, 768, 96);
    g.fillStyle = '#88202a';
    g.fillRect(4, 9, 80, 78);
    g.font = 'bold 46px monospace';
    g.fillStyle = '#fff3df';
    g.fillText(String(idx + 1).padStart(2, '0'), 16, 64);
    g.fillStyle = '#30251e';
    g.font = 'bold 57px Georgia';
    g.fillText(project.shortName ?? project.name, 108, 67, 640);
    const label = new THREE.CanvasTexture(canvas);
    label.colorSpace = THREE.SRGBColorSpace;
    const caption = new THREE.Mesh(new THREE.PlaneGeometry(3.12, .39), new THREE.MeshBasicMaterial({ map: label }));
    caption.position.set(0, -.925, .044);
    station.add(caption);
    gallery.add(station);

    const entry = {
      id: project.id,
      root: station,
      label,
      cover,
      hovered: false,
      focus: {
        id: 'work-' + project.id,
        position: new THREE.Vector3(-.42, 2.47, -91.66),
        lookAt: gallery.position.clone(),
      },
    };
    stationGroups.push(entry);

    ctx.registerInteractive({
      id: `work-${project.id}`,
      realm: 'work',
      label: `${String(idx + 1).padStart(2, '0')} ${project.shortName ?? project.name} · Inspect Case Study`,
      mesh: station,
      onHover: (hovered) => {
        entry.hovered = hovered;
        backingMat.uniforms.uAccentMix.value = hovered ? .36 : 0;
        if (hovered) ctx.sound.playPluck(idx % 6);
      },
      onClick: () => {
        ctx.sound.playSealStamp();
        ctx.focusCamera(entry.focus);
        ctx.setActiveCardData('work', project.id);
      },
    });
  });

  let lastFocus: string | null | undefined;
  return {
    id: 'work',
    group,
    dispose() {
      for (const station of stationGroups) station.label.dispose();
    },
    update(elapsed, delta, _scrollT, inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;
      const focus = ctx.focusId();
      const inspecting = focus?.startsWith('work-') ?? false;
      const area = readingArea(ctx.camera, inspecting ? 9.95 : 12.45);
      const columns = inspecting ? 1 : area.width / area.height > 1.35 ? 3 : 2;
      const rows = inspecting ? 1 : Math.ceil(featured.length / columns);
      const scale = Math.min(area.width / (columns * 3.94), area.height / (rows * 2.85));
      for (const m of mats) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uInkStrength.value = inkMood === 'deep' ? 1.1 : inkMood === 'mist' ? .62 : .86;
      }
      stationGroups.forEach((station, index) => {
        const root = station.root;
        root.visible = !inspecting || station.focus.id === focus;
        if (!root.visible) return;
        if (station.cover) station.cover.visible = !inspecting;
        const col = inspecting ? 0 : index % columns - (columns - 1) / 2;
        const row = inspecting ? 0 : (rows - 1) / 2 - Math.floor(index / columns);
        const lift = !ctx.reducedMotion && !inspecting ? Math.sin(elapsed + index) * .028 : 0;
        const z = station.hovered && !inspecting ? .18 : 0;
        const ease = inspecting && !ctx.reducedMotion && (lastFocus === focus || lastFocus === null) ? 1 - Math.exp(-14 * delta) : 1;
        root.position.x = THREE.MathUtils.lerp(root.position.x, area.x + col * 3.94 * scale, ease);
        root.position.y = THREE.MathUtils.lerp(root.position.y, area.y + (row * 2.85 + lift) * scale, ease);
        root.position.z = THREE.MathUtils.lerp(root.position.z, z, ctx.reducedMotion ? 1 : Math.min(1, delta * 10));
        root.rotation.y = -col * .075;
        root.scale.setScalar(THREE.MathUtils.lerp(root.scale.x, scale, ease));
      });
      lastFocus = focus;
    },
    getFocusForItem(itemId: string): FocusTarget | null {
      const found = stationGroups.find(s => s.id === itemId);
      return found ? found.focus : null;
    },
  };
}
