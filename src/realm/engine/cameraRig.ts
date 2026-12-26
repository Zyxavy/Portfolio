import * as THREE from 'three';
import type { FocusTarget } from '../scenes/types';

export interface CameraRigOptions {
  camera: THREE.PerspectiveCamera;
  positionPoints: THREE.Vector3[];
  lookPoints: THREE.Vector3[];
  reducedMotion: boolean;
  onProgressChange?: (t: number) => void;
}

export class HybridCameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private readonly posCurve: THREE.CatmullRomCurve3;
  private readonly lookCurve: THREE.CatmullRomCurve3;
  private readonly reducedMotion: boolean;
  private readonly onProgressChange?: (t: number) => void;

  private targetT = 0;
  private currentT = 0;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;

  private focus: FocusTarget | null = null;
  private orbitYaw = 0;
  private orbitPitch = 0;
  private targetOrbitYaw = 0;
  private targetOrbitPitch = 0;

  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();
  private readonly tmpOffset = new THREE.Vector3();
  private readonly currentPos = new THREE.Vector3();
  private readonly currentLook = new THREE.Vector3();
  private initialized = false;

  constructor(options: CameraRigOptions) {
    this.camera = options.camera;
    this.posCurve = new THREE.CatmullRomCurve3(options.positionPoints, false, 'catmullrom', 0.45);
    this.lookCurve = new THREE.CatmullRomCurve3(options.lookPoints, false, 'catmullrom', 0.45);
    this.reducedMotion = options.reducedMotion;
    this.onProgressChange = options.onProgressChange;

    this.posCurve.getPoint(0, this.currentPos);
    this.lookCurve.getPoint(0, this.currentLook);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
    this.initialized = true;
  }

  get progress(): number {
    return this.currentT;
  }

  get targetProgress(): number {
    return this.targetT;
  }

  get isFocused(): boolean {
    return this.focus !== null;
  }

  get activeFocusId(): string | null {
    return this.focus?.id ?? null;
  }

  nudgeScroll(deltaNormalized: number) {
    if (this.focus) {
      this.releaseFocus();
    }
    this.targetT = THREE.MathUtils.clamp(this.targetT + deltaNormalized, 0, 1);
    if (this.reducedMotion) {
      this.currentT = this.targetT;
    }
  }

  jumpTo(t: number, immediate = false) {
    this.focus = null;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.targetT = THREE.MathUtils.clamp(t, 0, 1);
    if (immediate || this.reducedMotion) {
      this.currentT = this.targetT;
      this.posCurve.getPoint(this.currentT, this.currentPos);
      this.lookCurve.getPoint(this.currentT, this.currentLook);
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);
    }
  }

  focusOn(target: FocusTarget) {
    this.focus = target;
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
  }

  releaseFocus() {
    this.focus = null;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
  }

  setPointerNormalized(nx: number, ny: number) {
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  addDragDelta(dx: number, dy: number) {
    // Bounded orbit drag around current view (feels like tilting your head/examining a scroll).
    this.targetOrbitYaw = THREE.MathUtils.clamp(this.targetOrbitYaw - dx * 0.0038, -0.42, 0.42);
    this.targetOrbitPitch = THREE.MathUtils.clamp(this.targetOrbitPitch - dy * 0.0028, -0.22, 0.24);
  }

  update(delta: number) {
    if (!this.initialized) return;
    const dt = Math.min(delta, 0.05);
    const damp = this.reducedMotion ? 1 : 1 - Math.exp(-6.2 * dt);
    const orbitDamp = this.reducedMotion ? 1 : 1 - Math.exp(-7.5 * dt);

    const prevT = this.currentT;
    this.currentT = THREE.MathUtils.lerp(this.currentT, this.targetT, damp);
    if (Math.abs(this.currentT - this.targetT) < 0.0001) {
      this.currentT = this.targetT;
    }

    this.smoothPointerX = THREE.MathUtils.lerp(this.smoothPointerX, this.reducedMotion ? 0 : this.pointerX, orbitDamp);
    this.smoothPointerY = THREE.MathUtils.lerp(this.smoothPointerY, this.reducedMotion ? 0 : this.pointerY, orbitDamp);
    this.orbitYaw = THREE.MathUtils.lerp(this.orbitYaw, this.targetOrbitYaw, orbitDamp);
    this.orbitPitch = THREE.MathUtils.lerp(this.orbitPitch, this.targetOrbitPitch, orbitDamp);

    // Gently decay drag look offset back toward neutral when not focused on an object.
    if (!this.focus) {
      this.targetOrbitYaw *= Math.exp(-1.6 * dt);
      this.targetOrbitPitch *= Math.exp(-1.6 * dt);
    }

    if (this.focus) {
      this.tmpPos.copy(this.focus.position);
      this.tmpLook.copy(this.focus.lookAt);

      // Orbit gently around the focused object's lookAt point.
      this.tmpOffset.copy(this.tmpPos).sub(this.tmpLook);
      this.tmpOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.orbitYaw + this.smoothPointerX * 0.05);
      this.tmpOffset.y += this.orbitPitch * 2.2 - this.smoothPointerY * 0.14;
      this.tmpPos.copy(this.tmpLook).add(this.tmpOffset);
    } else {
      this.posCurve.getPoint(this.currentT, this.tmpPos);
      this.lookCurve.getPoint(this.currentT, this.tmpLook);

      // Gentle pointer parallax + free drag peek.
      this.tmpPos.x += this.smoothPointerX * 0.55 - this.orbitYaw * 2.4;
      this.tmpPos.y += -this.smoothPointerY * 0.28 + this.orbitPitch * 1.4;
      this.tmpLook.x += this.smoothPointerX * 0.25 + this.orbitYaw * 1.6;
      this.tmpLook.y += -this.smoothPointerY * 0.18 - this.orbitPitch * 1.1;
    }

    const posDamp = this.reducedMotion ? 1 : 1 - Math.exp(-5.8 * dt);
    this.currentPos.lerp(this.tmpPos, posDamp);
    this.currentLook.lerp(this.tmpLook, posDamp);

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);

    if (Math.abs(prevT - this.currentT) > 0.0002) {
      this.onProgressChange?.(this.currentT);
    }
  }
}
