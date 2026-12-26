import { createPaintedFrame } from './paintedFrame';
import * as THREE from 'three';
import { buildStudioDesk } from './studioDesk';
import { buildShanshuiHero } from './shanshuiHero';
import { buildHandscrollWork } from './handscrollWork';
import { buildBlueprintSystems } from './blueprintSystems';
import { buildInkSkills } from './inkSkills';
import { buildCosmicArchive } from './cosmicArchive';
import { buildLakeFinale } from './lakeFinale';
import type {
  BuiltRealm,
  FocusTarget,
  InkMood,
  InteractiveHit,
  RealmId,
  RealmWaypoint,
  SceneBuildContext,
} from './types';

// Exact 1-to-1 t values for a 7-control-point CatmullRom spline (t = i / 6).
export const REALM_WAYPOINTS: RealmWaypoint[] = [
  {
    id: 'study',
    label: 'Study',
    styleTag: 'Painter’s Desk',
    t: 0 / 6,
    hash: '#top',
    atmosphere: { paperColor: new THREE.Color('#faf0df'), inkStrength: 0.92, fogNear: 10, fogFar: 34, mistOpacity: 0.34 },
  },
  {
    id: 'peaks',
    label: 'Peaks',
    styleTag: 'Shānshuǐ',
    t: 1 / 6,
    hash: '#top',
    atmosphere: { paperColor: new THREE.Color('#faf0df'), inkStrength: 1.0, fogNear: 12, fogFar: 38, mistOpacity: 0.46 },
  },
  {
    id: 'work',
    label: 'Work',
    styleTag: 'Chángjuàn',
    t: 2 / 6,
    hash: '#records',
    atmosphere: { paperColor: new THREE.Color('#faf0df'), inkStrength: 0.94, fogNear: 14, fogFar: 42, mistOpacity: 0.38 },
  },
  {
    id: 'systems',
    label: 'Systems',
    styleTag: 'Báimiáo',
    t: 3 / 6,
    hash: '#engineering',
    atmosphere: { paperColor: new THREE.Color('#f7eedf'), inkStrength: 0.96, fogNear: 14, fogFar: 44, mistOpacity: 0.22 },
  },
  {
    id: 'skills',
    label: 'Skills',
    styleTag: 'Huāniǎo',
    t: 4 / 6,
    hash: '#capabilities',
    atmosphere: { paperColor: new THREE.Color('#f6efe2'), inkStrength: 0.96, fogNear: 12, fogFar: 38, mistOpacity: 0.35 },
  },
  {
    id: 'archive',
    label: 'Archive',
    styleTag: 'Xīngkōng',
    t: 5 / 6,
    hash: '#archive',
    atmosphere: { paperColor: new THREE.Color('#f4ead9'), inkStrength: 1.0, fogNear: 14, fogFar: 42, mistOpacity: 0.28 },
  },
  {
    id: 'lake',
    label: 'Lake',
    styleTag: 'Jiāngnán',
    t: 6 / 6,
    hash: '#contact',
    atmosphere: { paperColor: new THREE.Color('#faf0df'), inkStrength: 0.92, fogNear: 14, fogFar: 42, mistOpacity: 0.38 },
  },
];

// Each realm sits in its own 50-unit sanctuary along -Z so adjacent paintings dissolve cleanly into xuan-paper mist.
export const SPLINE_POSITIONS: THREE.Vector3[] = [
  new THREE.Vector3(-0.35, 2.75, 5.45),    // 0. Study Desk (z = 0)
  new THREE.Vector3(-0.8, 3.3, -40.0),     // 1. Shānshuǐ Valley (z = -50)
  new THREE.Vector3(-0.8, 2.55, -89.2),    // 2. Chángjuàn Handscroll Gallery (z = -100)
  new THREE.Vector3(0.1, 2.55, -138.8),    // 3. Báimiáo System Blueprint (z = -150)
  new THREE.Vector3(0.2, 2.7, -190.0),     // 4. Pòmò & Huāniǎo Skills (z = -200)
  new THREE.Vector3(0.0, 3.55, -239.2),    // 5. Xīngkōng Saturn Orrery (z = -250)
  new THREE.Vector3(-0.2, 2.55, -290.8),   // 6. Jiāngnán Lake Finale (z = -300)
];

export const SPLINE_LOOK_TARGETS: THREE.Vector3[] = [
  new THREE.Vector3(0.35, 0.72, -0.35),    // 0. Study Desk
  new THREE.Vector3(1.4, 2.55, -54.5),     // 1. Shānshuǐ Valley
  new THREE.Vector3(1.1, 2.15, -101.5),    // 2. Chángjuàn Handscroll Gallery
  new THREE.Vector3(1.4, 2.2, -150.0),     // 3. Báimiáo System Blueprint
  new THREE.Vector3(1.6, 2.45, -200.5),    // 4. Pòmò & Huāniǎo Skills
  new THREE.Vector3(1.3, 3.0, -250.0),     // 5. Xīngkōng Saturn Orrery
  new THREE.Vector3(0.9, 1.85, -305.5),    // 6. Jiāngnán Lake Finale
];

export interface WorldDirector {
  scene: THREE.Scene;
  realms: Map<RealmId, BuiltRealm>;
  hits: InteractiveHit[];
  activeRealm: RealmId;
  inkMood: InkMood;
  cycleInkMood: () => InkMood;
  getWaypointForT: (t: number) => RealmWaypoint;
  update: (elapsed: number, delta: number, scrollT: number) => RealmWaypoint;
  handlePointerMove: (raycaster: THREE.Raycaster, elapsed: number) => InteractiveHit | null;
  handleClick: (raycaster: THREE.Raycaster) => InteractiveHit | null;
  resolveHashTarget: (hash: string) => { realm: RealmId; itemId?: string; focus?: FocusTarget | null } | null;
  dispose: () => void;
}

export function createWorldDirector(ctx: SceneBuildContext): WorldDirector {
  const scene = new THREE.Scene();
  const bgColor = new THREE.Color('#faf0df');
  scene.background = bgColor;
  const frame = createPaintedFrame(ctx, scene);

  const hits: InteractiveHit[] = [];
  const wrappedCtx: SceneBuildContext = {
    ...ctx,
    registerInteractive(hit: InteractiveHit) {
      hits.push(hit);
    },
  };

  const builtList: BuiltRealm[] = [
    buildStudioDesk(wrappedCtx),
    buildShanshuiHero(wrappedCtx),
    buildHandscrollWork(wrappedCtx),
    buildBlueprintSystems(wrappedCtx),
    buildInkSkills(wrappedCtx),
    buildCosmicArchive(wrappedCtx),
    buildLakeFinale(wrappedCtx),
  ];

  const realms = new Map<RealmId, BuiltRealm>();
  for (const r of builtList) {
    realms.set(r.id, r);
    scene.add(r.group);
  }

  let activeRealm: RealmId = 'study';
  let inkMood: InkMood = 'classic';
  let hoveredHit: InteractiveHit | null = null;
  const tmpColor = new THREE.Color();

  function getWaypointForT(t: number): RealmWaypoint {
    let best = REALM_WAYPOINTS[0];
    let bestDist = Infinity;
    for (const wp of REALM_WAYPOINTS) {
      const d = Math.abs(wp.t - t);
      if (d < bestDist) {
        bestDist = d;
        best = wp;
      }
    }
    return best;
  }

  function interpolateBackground(t: number) {
    for (let i = 0; i < REALM_WAYPOINTS.length - 1; i++) {
      const a = REALM_WAYPOINTS[i];
      const b = REALM_WAYPOINTS[i + 1];
      if (t >= a.t && t <= b.t) {
        const alpha = (t - a.t) / Math.max(0.0001, b.t - a.t);
        tmpColor.copy(a.atmosphere.paperColor).lerp(b.atmosphere.paperColor, alpha);
        bgColor.copy(tmpColor);
        return;
      }
    }
  }

  function findHit(raycaster: THREE.Raycaster): InteractiveHit | null {
    const visibleHits = hits.filter(h => {
      const realm = realms.get(h.realm);
      return h.mesh.visible && (!realm || realm.group.visible);
    });
    const roots = visibleHits.map(h => h.mesh);
    const intersections = raycaster.intersectObjects(roots, true);
    if (intersections.length === 0) return null;

    let obj: THREE.Object3D | null = intersections[0].object;
    while (obj) {
      const match = visibleHits.find(h => h.mesh === obj);
      if (match) return match;
      obj = obj.parent;
    }
    return null;
  }

  const director: WorldDirector = {
    scene,
    realms,
    hits,
    get activeRealm() {
      return activeRealm;
    },
    get inkMood() {
      return inkMood;
    },
    cycleInkMood() {
      inkMood = inkMood === 'classic' ? 'deep' : inkMood === 'deep' ? 'mist' : 'classic';
      return inkMood;
    },
    getWaypointForT,
    update(elapsed: number, delta: number, scrollT: number): RealmWaypoint {
      interpolateBackground(scrollT);
      const wp = getWaypointForT(scrollT);
      activeRealm = wp.id;
      frame.update(wp.id, Math.abs(wp.t - scrollT), SPLINE_POSITIONS[REALM_WAYPOINTS.indexOf(wp)]);

      // Only show realms within 0.145 of scrollT (each step is 0.1667) so realms blend during travel
      // without ever photobombing when resting at a chapter!
      for (const item of REALM_WAYPOINTS) {
        const realm = realms.get(item.id);
        if (!realm) continue;
        const isNear = Math.abs(item.t - scrollT) < 0.145;
        realm.update(elapsed, delta, scrollT, inkMood, isNear);
      }
      return wp;
    },
    handlePointerMove(raycaster: THREE.Raycaster, elapsed: number): InteractiveHit | null {
      const lake = realms.get('lake');
      if (lake?.group.visible && lake.onPointerMove) {
        lake.onPointerMove(raycaster, elapsed);
      }

      const match = findHit(raycaster);
      if (match !== hoveredHit) {
        hoveredHit?.onHover?.(false);
        hoveredHit = match;
        hoveredHit?.onHover?.(true);
      }
      return hoveredHit;
    },
    handleClick(raycaster: THREE.Raycaster): InteractiveHit | null {
      const match = findHit(raycaster);
      if (match) {
        match.onClick();
      }
      return match;
    },
    resolveHashTarget(hash: string) {
      if (!hash) return null;
      const clean = hash.replace(/^#/, '');
      if (clean === 'records') return { realm: 'work' };
      if (clean === 'engineering') return { realm: 'systems' };
      if (clean === 'capabilities') return { realm: 'skills' };
      if (clean === 'archive') return { realm: 'archive' };
      if (clean === 'now' || clean === 'public-sector' || clean === 'contact') return { realm: 'lake' };

      if (clean.startsWith('design-')) {
        const id = clean.slice('design-'.length);
        return { realm: 'systems', itemId: id };
      }
      if (clean.startsWith('case-') || clean.startsWith('record-')) {
        const id = clean.replace(/^(case|record)-/, '');
        const workFocus = realms.get('work')?.getFocusForItem?.(id);
        if (workFocus) return { realm: 'work', itemId: id, focus: workFocus };
        const archiveFocus = realms.get('archive')?.getFocusForItem?.(id);
        if (archiveFocus) return { realm: 'archive', itemId: id, focus: archiveFocus };
      }
      return null;
    },
    dispose() {
      frame.dispose();
      for (const realm of builtList) realm.dispose?.();
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach(mat => mat.dispose());
          else m?.dispose();
        }
      });
    },
  };

  return director;
}
