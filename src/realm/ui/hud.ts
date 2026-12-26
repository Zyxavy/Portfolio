import { REALM_WAYPOINTS } from '../scenes/worldDirector';
import type { QualityTier } from '../mode';
import type { RealmId } from '../scenes/types';

export interface HudCallbacks {
  base: string;
  tier: Exclude<QualityTier, 'unsupported'>;
  onExit: () => void;
  onSelectRealm: (realm: RealmId) => void;
  onToggleAudio: () => boolean;
}

export class RealmHud {
  private readonly root: HTMLElement;
  private readonly audioBtn: HTMLButtonElement;
  private readonly chapterButtons = new Map<RealmId, HTMLButtonElement>();
  private readonly hint: HTMLElement;
  private readonly progressBar: HTMLElement;
  private hintDismissed = false;

  constructor(host: HTMLElement, cb: HudCallbacks) {
    this.root = document.createElement('div');
    this.root.className = 'realm-hud';

    const topBar = document.createElement('div');
    topBar.className = 'realm-topbar';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'realm-topbar-group';
    leftGroup.innerHTML = `
      <button type="button" class="realm-exit-btn" data-hud-exit>
        <img src="${cb.base}favicon.svg" width="24" height="24" alt="" />
        <span>Simple Mode</span>
      </button>
    `;

    const rightGroup = document.createElement('div');
    rightGroup.className = 'realm-topbar-group';

    if (cb.tier === 'mobile-lite') {
      const badge = document.createElement('span');
      badge.className = 'realm-tier-tag';
      badge.textContent = 'Lite 3D';
      rightGroup.appendChild(badge);
    }

    this.audioBtn = document.createElement('button');
    this.audioBtn.type = 'button';
    this.audioBtn.className = 'realm-audio-btn';
    this.audioBtn.setAttribute('aria-pressed', 'false');
    this.audioBtn.setAttribute('aria-label', 'Toggle ambient Shuimo soundscape');
    this.audioBtn.innerHTML = this.audioIcon(false);
    rightGroup.appendChild(this.audioBtn);

    topBar.append(leftGroup, rightGroup);

    // Chapter waypoint rail (vertical on desktop, compact pill strip on mobile).
    const nav = document.createElement('nav');
    nav.className = 'realm-rail';
    nav.setAttribute('aria-label', 'Painting realms');

    const track = document.createElement('div');
    track.className = 'realm-rail-track';
    this.progressBar = document.createElement('span');
    this.progressBar.className = 'realm-rail-fill';
    track.appendChild(this.progressBar);
    nav.appendChild(track);

    for (const wp of REALM_WAYPOINTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'realm-rail-btn';
      btn.dataset.realm = wp.id;
      btn.setAttribute('aria-label', `${wp.label}: ${wp.styleTag}`);
      btn.innerHTML = `<span class="realm-dot" aria-hidden="true"></span><span class="realm-rail-label">${wp.label}</span>`;
      btn.addEventListener('click', () => cb.onSelectRealm(wp.id));
      nav.appendChild(btn);
      this.chapterButtons.set(wp.id, btn);
    }

    this.hint = document.createElement('div');
    this.hint.className = 'realm-nav-hint';
    this.hint.textContent =
      cb.tier === 'mobile-lite'
        ? 'Swipe to glide · Tap objects or chapters'
        : 'Scroll to glide · Drag to look · Click objects · Press M for Simple Mode';

    this.root.append(topBar, nav, this.hint);
    host.appendChild(this.root);

    const exitBtn = leftGroup.querySelector<HTMLButtonElement>('[data-hud-exit]')!;
    exitBtn.addEventListener('click', () => cb.onExit());

    this.audioBtn.addEventListener('click', () => {
      const on = cb.onToggleAudio();
      this.syncAudio(on);
    });

    this.setActiveRealm('study');
  }

  private audioIcon(enabled: boolean): string {
    return enabled
      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg><span>Sound on</span>`
      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg><span>Sound off</span>`;
  }

  syncAudio(enabled: boolean) {
    this.audioBtn.setAttribute('aria-pressed', String(enabled));
    this.audioBtn.innerHTML = this.audioIcon(enabled);
  }

  setActiveRealm(realm: RealmId) {
    for (const [id, btn] of this.chapterButtons) {
      if (id === realm) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  }

  setProgress(t: number) {
    this.progressBar.style.transform = `scaleY(${Math.max(0.02, Math.min(1, t))})`;
  }

  dismissHint() {
    if (this.hintDismissed) return;
    this.hintDismissed = true;
    this.hint.classList.add('faded');
  }

  dispose() {
    this.root.remove();
  }
}
