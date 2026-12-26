import type * as THREE from 'three';
import type { QualityTier } from '../mode';

export type RealmId =
  | 'study'
  | 'peaks'
  | 'work'
  | 'systems'
  | 'skills'
  | 'archive'
  | 'lake';

export type InkMood = 'classic' | 'deep' | 'mist';

export interface RealmAtmosphere {
  paperColor: THREE.Color;
  inkStrength: number;
  fogNear: number;
  fogFar: number;
  mistOpacity: number;
}

export interface RealmWaypoint {
  id: RealmId;
  label: string;
  styleTag: string;
  t: number;
  hash: string;
  atmosphere: RealmAtmosphere;
}

export interface FocusTarget {
  id: string;
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  orbitRadius?: number;
}

export interface InteractiveHit {
  id: string;
  realm: RealmId;
  label: string;
  mesh: THREE.Object3D;
  onHover?: (hovered: boolean) => void;
  onClick: () => void;
}

export interface SoundHooks {
  playPluck: (pitchIndex?: number) => void;
  playBrushSweep: () => void;
  playSealStamp: () => void;
  playWaterDrop: () => void;
  toggleAudio: () => boolean;
  isAudioEnabled: () => boolean;
}

export interface SceneBuildContext {
  camera: THREE.PerspectiveCamera;
  isFocused: () => boolean;
  focusId: () => string | null;
  base: string;
  tier: Exclude<QualityTier, 'unsupported'>;
  reducedMotion: boolean;
  loadTexture: (fileName: string) => THREE.Texture;
  registerInteractive: (hit: InteractiveHit) => void;
  focusCamera: (target: FocusTarget) => void;
  releaseFocus: () => void;
  jumpToRealm: (realm: RealmId, targetId?: string) => void;
  cycleInkMood: () => InkMood;
  openProjectDrawer: (projectId: string) => void;
  openSystemModal: (systemId: string, nodeIndex?: number) => void;
  openIdentityCard: () => void;
  setActiveCardData: (realm: RealmId, detailId?: string) => void;
  sound: SoundHooks;
}

export interface BuiltRealm {
  dispose?: () => void;
  id: RealmId;
  group: THREE.Group;
  update: (elapsed: number, delta: number, scrollT: number, inkMood: InkMood, isNear: boolean) => void;
  onPointerMove?: (raycaster: THREE.Raycaster, elapsed: number) => void;
  setFilter?: (index: number) => void;
  selectItem?: (itemId: string) => void;
  getFocusForItem?: (itemId: string) => FocusTarget | null;
}
