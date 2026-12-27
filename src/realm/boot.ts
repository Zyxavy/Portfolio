import * as THREE from 'three';
import type { BootOptions, RealmSession } from './mode';
import { createRealmRenderer } from './engine/renderer';
import { HybridCameraRig } from './engine/cameraRig';
import {
  createWorldDirector,
  REALM_WAYPOINTS,
  SPLINE_LOOK_TARGETS,
  SPLINE_POSITIONS,
} from './scenes/worldDirector';
import { FloatingCardLayer } from './ui/floatingCards';
import { RealmHud } from './ui/hud';
import { ShuimoSoundscape } from './audio/soundscape';
import type { RealmId } from './scenes/types';

export async function bootPaintingRealm(options: BootOptions): Promise<RealmSession> {
  const { base, tier, reducedMotion, initialHash, host, onExit, onContextLost } = options;

  host.innerHTML = '';
  const stage = document.createElement('div');
  stage.className = 'realm-stage';
  host.appendChild(stage);

  const rendererHost = createRealmRenderer(stage, tier, onContextLost);
  const camera = new THREE.PerspectiveCamera(
    tier === 'mobile-lite' ? 54 : 44,
    (stage.clientWidth || window.innerWidth) / Math.max(1, stage.clientHeight || window.innerHeight),
    0.1,
    180,
  );

  const sound = new ShuimoSoundscape();
  const textureLoader = new THREE.TextureLoader();
  const textures = new Map<string, THREE.Texture>();

  function loadTexture(fileName: string): THREE.Texture {
    const existing = textures.get(fileName);
    if (existing) return existing;
    const tex = textureLoader.load(`${base}${fileName}`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = tier === 'desktop-full' ? 4 : 2;
    textures.set(fileName, tex);
    return tex;
  }

  let currentRealm: RealmId = 'study';
  let currentHash = '#top';

  const rig = new HybridCameraRig({
    camera,
    positionPoints: SPLINE_POSITIONS,
    lookPoints: SPLINE_LOOK_TARGETS,
    reducedMotion,
    onProgressChange(t) {
      hud.setProgress(t);
    },
  });

  // Forward declarations so cards, HUD, and world director cooperate seamlessly.
  let cards!: FloatingCardLayer;
  let hud!: RealmHud;
  let director!: ReturnType<typeof createWorldDirector>;

  function jumpToRealm(realm: RealmId, targetId?: string) {
    const wp = REALM_WAYPOINTS.find(w => w.id === realm);
    if (!wp) return;
    hud.dismissHint();
    sound.playBrushSweep();
    rig.jumpTo(wp.t);
    cards.setFocused(false);
    cards.setRealm(realm, targetId);
    hud.setActiveRealm(realm);
    currentRealm = realm;
    currentHash = wp.hash;

    if (targetId) {
      const built = director.realms.get(realm);
      built?.selectItem?.(targetId);
      const focus = built?.getFocusForItem?.(targetId);
      if (focus) {
        rig.focusOn(focus);
        cards.setFocused(true);
      }
      if (realm === 'work' || realm === 'archive') currentHash = `#record-${targetId}`;
      if (realm === 'systems') currentHash = `#design-${targetId}`;
    }
  }

  director = createWorldDirector({
    camera,
    isFocused: () => rig.isFocused,
    focusId: () => rig.activeFocusId,
    base,
    tier,
    reducedMotion,
    loadTexture,
    registerInteractive: () => {},
    focusCamera(target) {
      hud.dismissHint();
      rig.focusOn(target);
      if (target.id.startsWith('work-')) currentHash = '#record-' + target.id.slice(5);
      cards.setFocused(true);
    },
    releaseFocus() {
      rig.releaseFocus();
      cards.setFocused(false);
    },
    jumpToRealm,
    cycleInkMood() {
      const mood = director.cycleInkMood();
      cards.setInkMood(mood);
      return mood;
    },
    openProjectDrawer(projectId) {
      cards.openProjectNotes(projectId);
    },
    openSystemModal(systemId, nodeIndex) {
      cards.openSystemSchematic(systemId, nodeIndex);
    },
    openIdentityCard() {
      cards.openIdentityDrawer();
    },
    setActiveCardData(realm, detailId) {
      cards.setRealm(realm, detailId);
    },
    sound: {
      playPluck: (p) => sound.playPluck(p),
      playBrushSweep: () => sound.playBrushSweep(),
      playSealStamp: () => sound.playSealStamp(),
      playWaterDrop: () => sound.playWaterDrop(),
      toggleAudio: () => {
        const enabled = sound.toggleAudio();
        hud.syncAudio(enabled);
        return enabled;
      },
      isAudioEnabled: () => sound.isAudioEnabled(),
    },
  });

  cards = new FloatingCardLayer(host, {
    onJumpRealm: jumpToRealm,
    onSelectWorkProject(projectId) {
      const focus = director.realms.get('work')?.getFocusForItem?.(projectId);
      if (focus) {
        rig.focusOn(focus);
        cards.setFocused(true);
      }
      currentHash = `#record-${projectId}`;
    },
    onSelectSystem(systemId, routeIdx) {
      director.realms.get('systems')?.selectItem?.(`${systemId}:${routeIdx}`);
      currentHash = `#design-${systemId}`;
    },
    onSelectSkillFilter(index) {
      director.realms.get('skills')?.setFilter?.(index);
    },
    onSelectArchiveProject(projectId) {
      const built = director.realms.get('archive');
      built?.selectItem?.(projectId);
      const focus = built?.getFocusForItem?.(projectId);
      if (focus) {
        rig.focusOn(focus);
        cards.setFocused(true);
      }
      currentHash = `#record-${projectId}`;
    },
    onReleaseFocus() {
      rig.releaseFocus();
      cards.setFocused(false);
    },
    onExitSimple(hash) {
      onExit(hash ?? currentHash);
    },
    onPlayPluck: (p) => sound.playPluck(p),
    onPlaySeal: () => sound.playSealStamp(),
  });

  hud = new RealmHud(host, {
    base,
    tier,
    initialAudioEnabled: true,
    onExit: () => onExit(currentHash),
    onSelectRealm: (realm) => jumpToRealm(realm),
    onToggleAudio: () => sound.toggleAudio(),
  });

  // Honor incoming deep links (#record-*, #case-*, #design-*, #archive, etc.).
  const resolved = director.resolveHashTarget(initialHash);
  if (resolved) {
    const wp = REALM_WAYPOINTS.find(w => w.id === resolved.realm);
    if (wp) {
      rig.jumpTo(wp.t, true);
      currentRealm = resolved.realm;
      currentHash = initialHash || wp.hash;
      hud.setActiveRealm(resolved.realm);
      hud.setProgress(wp.t);
      cards.setRealm(resolved.realm, resolved.itemId);
      if (resolved.itemId) {
        director.realms.get(resolved.realm)?.selectItem?.(resolved.itemId);
      }
      if (resolved.focus) {
        rig.focusOn(resolved.focus);
        cards.setFocused(true);
      }
    }
  }

  // Enable soundscape by default; if autoplay was gated on a direct ?mode=3d load,
  // resume seamlessly on the first user gesture while sound remains enabled.
  const audioStarted = sound.start(currentRealm, options.audioContext);
  hud.syncAudio(audioStarted);

  const unlockAudio = (event: Event) => {
    if ((event.target as HTMLElement | null)?.closest('.realm-audio-btn')) return;
    if (!sound.needsGestureUnlock()) {
      detachUnlock();
      return;
    }
    sound.resumeIfEnabled();
    if (!sound.needsGestureUnlock()) detachUnlock();
  };
  const detachUnlock = () => {
    window.removeEventListener('pointerdown', unlockAudio, true);
    window.removeEventListener('keydown', unlockAudio, true);
    window.removeEventListener('wheel', unlockAudio, true);
  };
  if (sound.needsGestureUnlock()) {
    window.addEventListener('pointerdown', unlockAudio, true);
    window.addEventListener('keydown', unlockAudio, true);
    window.addEventListener('wheel', unlockAudio, true);
  }

  // Input & Raycasting handlers.
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let isDragging = false;
  let dragDistance = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let touchStartY = 0;
  let clockElapsed = 0;

  function updatePointer(clientX: number, clientY: number) {
    const rect = rendererHost.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    pointerNdc.set(nx, ny);
    rig.setPointerNormalized(nx, ny);
  }

  const onWheel = (event: WheelEvent) => {
    if (cards.isDrawerOpen) return;
    if ((event.target as HTMLElement | null)?.closest('.realm-float-card')) return;
    event.preventDefault();
    hud.dismissHint();
    const delta = Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 140) * 0.00028;
    rig.nudgeScroll(delta);
    cards.setFocused(false);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    isDragging = true;
    dragDistance = 0;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    touchStartY = event.clientY;
  };

  const onPointerMove = (event: PointerEvent) => {
    updatePointer(event.clientX, event.clientY);

    if (isDragging) {
      const dx = event.clientX - lastPointerX;
      const dy = event.clientY - lastPointerY;
      dragDistance += Math.hypot(dx, dy);
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;

      if (event.pointerType === 'touch') {
        // Vertical swipe glides smoothly along the handscroll on mobile.
        const scrollStep = (touchStartY - event.clientY) * 0.00055;
        touchStartY = event.clientY;
        if (Math.abs(scrollStep) > 0.0001) {
          hud.dismissHint();
          rig.nudgeScroll(scrollStep);
          cards.setFocused(false);
        }
      } else {
        rig.addDragDelta(dx, dy);
      }
      return;
    }

    if (event.pointerType === 'mouse' && !cards.isDrawerOpen) {
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = director.handlePointerMove(raycaster, clockElapsed);
      rendererHost.canvas.style.cursor = hit ? 'pointer' : 'grab';
      cards.setHoverLabel(hit ? hit.label : null, event.clientX, event.clientY);
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    if (dragDistance < 8 && !cards.isDrawerOpen) {
      updatePointer(event.clientX, event.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = director.handleClick(raycaster);
      if (!hit && rig.isFocused) {
        rig.releaseFocus();
        cards.setFocused(false);
      }
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'Escape') {
      if (cards.isDrawerOpen) {
        cards.closeDrawer();
      } else if (rig.isFocused) {
        rig.releaseFocus();
        cards.setFocused(false);
      }
      return;
    }

    if (cards.isDrawerOpen) return;

    if (event.key >= '1' && event.key <= '7') {
      const wp = REALM_WAYPOINTS[Number(event.key) - 1];
      if (wp) jumpToRealm(wp.id);
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      event.preventDefault();
      hud.dismissHint();
      rig.nudgeScroll(0.065);
      cards.setFocused(false);
    } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault();
      hud.dismissHint();
      rig.nudgeScroll(-0.065);
      cards.setFocused(false);
    } else if (event.key === 'a' || event.key === 'A') {
      const enabled = sound.toggleAudio();
      hud.syncAudio(enabled);
    }
  };

  const onResize = () => {
    const w = stage.clientWidth || window.innerWidth;
    const h = Math.max(1, stage.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    rendererHost.resize(w, h);
  };

  let paused = false;
  const onVisibilityChange = () => {
    paused = document.hidden;
    if (paused) {
      sound.suspend();
    } else {
      lastFrame = performance.now();
      sound.resumeIfEnabled();
    }
  };

  rendererHost.canvas.addEventListener('wheel', onWheel, { passive: false });
  rendererHost.canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Main render loop.
  let rafId = 0;
  let lastFrame = performance.now();

  const tick = (nowMs: number) => {
    rafId = requestAnimationFrame(tick);
    if (paused) return;

    const delta = Math.min(0.05, Math.max(0.001, (nowMs - lastFrame) / 1000));
    lastFrame = nowMs;
    clockElapsed += delta;

    rig.update(delta);
    const wp = director.update(clockElapsed, delta, rig.progress);
    if (wp.id !== currentRealm) {
      currentRealm = wp.id;
      currentHash = wp.hash;
      hud.setActiveRealm(wp.id);
      cards.setRealm(wp.id);
      sound.setRealmMood(wp.id);
      sound.playBrushSweep();
    }

    rendererHost.renderer.render(director.scene, camera);
  };

  // Render first frame synchronously before revealing from the ink curtain.
  director.update(0, 0.016, rig.progress);
  rendererHost.renderer.render(director.scene, camera);
  rafId = requestAnimationFrame(tick);

  return {
    focusTarget(hash: string) {
      const next = director.resolveHashTarget(hash);
      if (next) jumpToRealm(next.realm, next.itemId);
    },
    getCurrentHash() {
      return currentHash;
    },
    destroy() {
      cancelAnimationFrame(rafId);
      detachUnlock();
      rendererHost.canvas.removeEventListener('wheel', onWheel);
      rendererHost.canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      sound.dispose();
      cards.dispose();
      hud.dispose();
      director.dispose();
      for (const tex of textures.values()) tex.dispose();
      textures.clear();
      rendererHost.dispose();
    },
  };
}
