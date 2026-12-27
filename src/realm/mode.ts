export type QualityTier = 'desktop-full' | 'desktop-lite' | 'mobile-lite' | 'unsupported';
export type ModeState = 'simple' | 'entering' | 'realm' | 'exiting';

export interface RealmSession {
  focusTarget: (hash: string) => void;
  destroy: () => void;
  getCurrentHash: () => string;
}

export interface BootOptions {
  base: string;
  tier: Exclude<QualityTier, 'unsupported'>;
  reducedMotion: boolean;
  initialHash: string;
  host: HTMLElement;
  audioContext?: AudioContext;
  onExit: (lastHash?: string) => void;
  onContextLost: () => void;
}

const STORAGE_KEY = 'zyxavy:realm-tier-hint';

export function detectQualityTier(): QualityTier {
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2', { powerPreference: 'high-performance' });
    const gl1 = gl2 ? null : canvas.getContext('webgl');
    if (!gl2 && !gl1) return 'unsupported';

    const coarse = matchMedia('(pointer: coarse)').matches;
    const narrow = window.innerWidth <= 900;
    if (coarse || narrow) return 'mobile-lite';

    const cores = navigator.hardwareConcurrency ?? 4;
    if (!gl2 || cores < 4) return 'desktop-lite';
    return 'desktop-full';
  } catch {
    return 'unsupported';
  }
}

export function initRealmEntry(base: string) {
  const tier = detectQualityTier();
  const triggers = [...document.querySelectorAll<HTMLButtonElement>('[data-enter-realm]')];
  const host = document.getElementById('painting-realm');
  const curtain = document.getElementById('ink-curtain');
  if (!host || !curtain || triggers.length === 0) return;

  if (tier === 'unsupported') {
    for (const btn of triggers) btn.hidden = true;
    return;
  }

  for (const btn of triggers) {
    btn.hidden = false;
    if (tier === 'mobile-lite' && btn.dataset.mobileLabel) {
      const label = btn.querySelector('[data-realm-label]');
      if (label) label.textContent = btn.dataset.mobileLabel;
    }
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pageRegions = [
    document.querySelector('header'),
    document.querySelector('main'),
    document.querySelector('footer'),
  ].filter((el): el is HTMLElement => el instanceof HTMLElement);

  let state: ModeState = 'simple';
  let session: RealmSession | null = null;
  let lastTrigger: HTMLElement | null = null;
  let savedScrollY = 0;

  function setPageInert(locked: boolean) {
    for (const el of pageRegions) {
      if (locked) {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    }
    document.documentElement.classList.toggle('in-realm', locked);
  }

  function setCurtain(phase: 'idle' | 'entering' | 'ready' | 'exiting', statusText?: string) {
    curtain!.dataset.phase = phase;
    const label = curtain!.querySelector<HTMLElement>('[data-curtain-status]');
    if (label && statusText) label.textContent = statusText;
  }

  async function enterRealm(trigger?: HTMLElement, explicitHash?: string) {
    if (state !== 'simple') return;
    const activeTier = detectQualityTier();
    if (activeTier === 'unsupported') return;

    state = 'entering';
    lastTrigger = trigger ?? null;
    savedScrollY = window.scrollY;

    const targetHash = explicitHash ?? location.hash ?? '';
    setCurtain('entering', 'Unrolling the painting scroll');
    host!.hidden = false;
    setPageInert(true);

    // Unlock Web Audio synchronously within the click gesture so default sound plays on all browsers.
    let audioContext: AudioContext | undefined;
    if (trigger) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          audioContext = new AudioCtx();
          if (audioContext.state === 'suspended') void audioContext.resume();
        }
      } catch {
        audioContext = undefined;
      }
    }

    // Wait one paint frame so the ink-wash curtain appears smoothly before Three.js parses.
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

    try {
      const mod = await import('./boot');
      session = await mod.bootPaintingRealm({
        base,
        tier: activeTier,
        reducedMotion,
        initialHash: targetHash,
        host: host!,
        audioContext,
        onExit: (lastHash) => exitRealm(lastHash),
        onContextLost: () => {
          exitRealm(undefined, 'Graphics context paused. Returned to Simple Mode.');
        },
      });
      state = 'realm';
      try {
        sessionStorage.setItem(STORAGE_KEY, activeTier);
      } catch {
        // Ignore storage errors in restricted browsing modes.
      }
      setCurtain('ready');
      window.setTimeout(() => {
        if (state === 'realm') setCurtain('idle');
      }, reducedMotion ? 160 : 520);
    } catch (err) {
      if (audioContext) void audioContext.close().catch(() => {});
      console.error('Failed to enter Painting Realm:', err);
      exitRealm(undefined, 'Could not initialize 3D graphics. Returned to Simple Mode.');
    }
  }

  function exitRealm(lastHash?: string, announcement?: string) {
    if (state === 'simple' || state === 'exiting') return;
    state = 'exiting';
    setCurtain('exiting', announcement ?? 'Returning to paper');

    const cleanupDelay = reducedMotion ? 120 : 280;
    window.setTimeout(() => {
      try {
        session?.destroy();
      } catch {
        // Best-effort disposal.
      }
      session = null;
      host!.innerHTML = '';
      host!.hidden = true;
      setPageInert(false);

      const url = new URL(location.href);
      if (url.searchParams.get('mode') === '3d') {
        url.searchParams.delete('mode');
        history.replaceState(null, '', url.pathname + url.search + (lastHash || url.hash));
      }

      if (lastHash && lastHash.startsWith('#')) {
        const target = document.getElementById(lastHash.slice(1));
        if (target) {
          location.hash = lastHash;
          target.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
        } else {
          window.scrollTo(0, savedScrollY);
        }
      } else {
        window.scrollTo(0, savedScrollY);
      }

      state = 'simple';
      setCurtain('idle');
      if (lastTrigger && lastTrigger.isConnected) {
        lastTrigger.focus({ preventScroll: true });
      }
    }, cleanupDelay);
  }

  for (const btn of triggers) {
    btn.addEventListener('click', () => {
      void enterRealm(btn);
    });
  }

  window.addEventListener('keydown', (event) => {
    if (state !== 'realm') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.key === 'm' || event.key === 'M') {
      event.preventDefault();
      exitRealm(session?.getCurrentHash());
    }
  });

  // Respect explicit URL query ?mode=3d (default remains Simple Mode).
  const params = new URLSearchParams(location.search);
  if (params.get('mode') === '3d') {
    void enterRealm(triggers[0], location.hash);
  }
}
