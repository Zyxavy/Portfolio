import * as THREE from 'three';
import { systems, type System } from '../../data/systems';
import type { BuiltRealm, SceneBuildContext } from './types';
import { readingArea } from './readingArea';

function createNodeLabelTexture(title: string, caption: string, active: boolean, compact: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 128;
  const g = canvas.getContext('2d')!;

  g.fillStyle = active ? '#88202a' : '#faf0df';
  g.fillRect(0, 0, canvas.width, canvas.height);

  g.strokeStyle = active ? '#faf0df' : '#574335';
  g.lineWidth = 4;
  g.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  // Corner cinnabar ticks (Báimiáo architectural blueprint marks).
  g.strokeStyle = active ? '#ffe8c7' : '#88202a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(6, 26); g.lineTo(6, 6); g.lineTo(26, 6);
  g.moveTo(canvas.width - 26, canvas.height - 6);
  g.lineTo(canvas.width - 6, canvas.height - 6);
  g.lineTo(canvas.width - 6, canvas.height - 26);
  g.stroke();

  g.fillStyle = active ? '#fff5e6' : '#191815';
  g.textAlign = 'center';
  if (compact) {
    g.font = 'bold 49px Georgia';
    const split = title.indexOf(' ');
    if (split > 0 && g.measureText(title).width > 292) {
      g.fillText(title.slice(0, split), 160, 55, 288);
      g.fillText(title.slice(split + 1), 160, 105, 288);
    } else {
      g.fillText(title, 160, 80, 288);
    }
  } else {
    g.font = 'bold 35px Georgia';
    g.fillText(title, 160, 57, 292);
    g.fillStyle = active ? '#f8dcc0' : '#6c5644';
    g.font = '500 23px sans-serif';
    g.fillText(caption, 160, 96, 288);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBlueprintSystems(ctx: SceneBuildContext): BuiltRealm {
  const group = new THREE.Group();
  group.name = 'realm-systems';
  group.position.set(1.4, 2.2, -150);
  group.rotation.y = -.116;
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(32, 13.33),
    new THREE.MeshBasicMaterial({ map: ctx.loadTexture('karst.webp'), opacity: .23, transparent: true, depthWrite: false }));
  backdrop.position.set(0, -2, -6);
  group.add(backdrop);

  const stageGroup = new THREE.Group();
  group.add(stageGroup);

  let activeSystemIndex = 0;
  let activeRoute = 0;
  let compact = false;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
  stageGroup.add(paper);
  const flows: { path: SVGPathElement; length: number; bead: THREE.Mesh }[] = [];
  const beadShape = new THREE.SphereGeometry(8, 10, 8);
  const beadInk = new THREE.MeshBasicMaterial({ color: '#ba362c' });
  const nodeShape = new THREE.BoxGeometry(226, 90, 10);
  const edge = new THREE.MeshBasicMaterial({ color: '#65412e' });
  // Keep the same targets registered when a project or route changes.
  const nodes = Array.from({ length: Math.max(...systems.map(s => s.nodes.length)) }, (_, index) => {
    const face = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(nodeShape, [edge, edge, edge, edge, face, edge]);
    stageGroup.add(mesh);
    const hit = {
      id: 'system-node-' + index, realm: 'systems' as const, label: '', mesh,
      onHover(hovered: boolean) { face.color.set(hovered ? '#ffcf92' : '#ffffff'); },
      onClick() {
        ctx.sound.playPluck(4);
        ctx.openSystemModal(systems[activeSystemIndex].id, index);
      },
    };
    ctx.registerInteractive(hit);
    return { mesh, face, hit };
  });

  function renderSystem(sys: System, routeIdx: number) {
    for (const flow of flows) stageGroup.remove(flow.bead);
    flows.length = 0;
    activeRoute = routeIdx;
    compact = readingArea(ctx.camera, 11.28).width < 5;
    const route = sys.routes[routeIdx] ?? sys.routes[0];
    const active = new Set<number>();
    const height = sys.height;
    // Use the same 1120-unit coordinates and paths as the detailed SVG view.
    const board = document.createElement('canvas');
    board.width = 2240;
    board.height = height * 2;
    const g = board.getContext('2d')!;
    g.scale(2, 2);
    g.fillStyle = '#fff5e2';
    g.fillRect(0, 0, 1120, height);
    g.strokeStyle = '#745438';
    g.lineWidth = 3;
    g.strokeRect(2, 2, 1116, height - 4);
    for (const [name, x, y, w, h] of sys.zones) {
      g.fillStyle = '#f3e6cf';
      g.fillRect(x, y, w, h);
      g.strokeStyle = '#ae9272';
      g.lineWidth = 1.5;
      g.strokeRect(x, y, w, h);
      g.font = compact ? 'bold 24px Georgia' : 'bold 20px Georgia';
      g.fillStyle = '#664936';
      g.fillText(name, x + 12, y + 26, w - 24);
    }
    g.save();
    for (const [from, , to, d, kind] of route[2]) {
      active.add(from);
      active.add(to);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      const length = path.getTotalLength();
      g.strokeStyle = kind === 'optional' ? '#87603d' : '#992429';
      g.lineWidth = 4;
      g.setLineDash(kind === 'async' ? [10, 6] : []);
      g.stroke(new Path2D(d));
      const end = path.getPointAtLength(length);
      const prev = path.getPointAtLength(length - 3);
      g.save();
      g.translate(end.x, end.y);
      g.rotate(Math.atan2(end.y - prev.y, end.x - prev.x));
      g.fillStyle = g.strokeStyle;
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(-26, -10);
      g.lineTo(-26, 10);
      g.fill();
      g.restore();
      const bead = new THREE.Mesh(beadShape, beadInk);
      stageGroup.add(bead);
      flows.push({ path, length, bead });
    }
    g.restore();
    for (const [, , , , , label] of route[2]) {
      if (!label || compact) continue;
      const [title, x, y] = label;
      g.font = '600 18px sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#80252b';
      g.fillText(title, x, y, 146);
    }
    // Different systems have different canvas heights. Allocate a fresh GPU
    // texture rather than uploading into the previous diagram's storage.
    paper.material.map?.dispose();
    paper.material.map = new THREE.CanvasTexture(board);
    paper.material.map.colorSpace = THREE.SRGBColorSpace;
    paper.material.needsUpdate = true;
    paper.scale.set(1120, height, 1);
    nodes.forEach(({ mesh, face, hit }, i) => {
      const node = sys.nodes[i];
      mesh.visible = !!node;
      if (!node) return;
      const [name, caption, , x, y] = node;
      hit.label = name + ' · ' + caption;
      face.map?.dispose();
      face.map = createNodeLabelTexture(name, caption, active.has(i), compact);
      face.needsUpdate = true;
      mesh.position.set(x - 560, height / 2 - y, active.has(i) ? 16 : 6);
    });
  }

  // Defer canvas allocation and path measurement until the blueprint is near.

  ctx.registerInteractive({
    id: 'systems-stage',
    realm: 'systems',
    label: 'Inspect nodes and paths',
    mesh: paper,
    onClick: () => {
      ctx.sound.playPluck(4);
      ctx.openSystemModal(systems[activeSystemIndex].id);
    },
  });

  return {
    id: 'systems',
    group,
    dispose() {
      paper.material.map?.dispose();
      for (const { face } of nodes) face.map?.dispose();
    },
    update(elapsed, _delta, _scrollT, _inkMood, isNear) {
      group.visible = isNear;
      if (!isNear) return;
      const area = readingArea(ctx.camera, 11.28);
      if (!paper.material.map || compact !== (area.width < 5)) renderSystem(systems[activeSystemIndex], activeRoute);
      stageGroup.position.set(area.x, area.y, 0);
      const height = systems[activeSystemIndex].height;
      stageGroup.scale.setScalar(Math.min(area.width / 1150, area.height / (height + 40)));
      flows.forEach(({ path, length, bead }, i) => {
        bead.visible = !ctx.reducedMotion;
        if (!bead.visible) return;
        const p = path.getPointAtLength(((elapsed * .38 + i * .23) % 1) * length);
        bead.position.set(p.x - 560, height / 2 - p.y, 5);
      });
    },
    selectItem(itemId: string) {
      const [sysId, routeStr] = itemId.split(':');
      const idx = systems.findIndex(s => s.id === sysId);
      if (idx >= 0) {
        activeSystemIndex = idx;
        renderSystem(systems[idx], Number(routeStr) || 0);
      }
    },
  };
}
