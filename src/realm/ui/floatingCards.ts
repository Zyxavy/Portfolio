import {
  capabilities,
  education,
  involvement,
  now,
  profile,
  publicSector,
  records,
  type Record as ProjectRecord,
} from '../../data/records';
import { systems } from '../../data/systems';
import type { InkMood, RealmId } from '../scenes/types';

export interface FloatingCardCallbacks {
  onJumpRealm: (realm: RealmId, targetId?: string) => void;
  onSelectWorkProject: (projectId: string) => void;
  onSelectSystem: (systemId: string, routeIdx: number) => void;
  onSelectSkillFilter: (index: number) => void;
  onSelectArchiveProject: (projectId: string) => void;
  onReleaseFocus: () => void;
  onExitSimple: (hash?: string) => void;
  onPlayPluck: (pitch?: number) => void;
  onPlaySeal: () => void;
}

const HEADLINE_ORDER = ['betterpalo', 'selectory', 'eatseetira'];
const REPO_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getFeaturedOrdered(): ProjectRecord[] {
  const featured = records.filter(r => r.featured);
  const stories = featured
    .filter(r => r.category)
    .sort((a, b) => HEADLINE_ORDER.indexOf(a.id) - HEADLINE_ORDER.indexOf(b.id));
  const volumes = featured.filter(r => !r.category);
  return [...stories, ...volumes];
}

export class FloatingCardLayer {
  private readonly root: HTMLElement;
  private readonly cardSlot: HTMLElement;
  private readonly drawer: HTMLElement;
  private readonly hoverPill: HTMLElement;
  private readonly cb: FloatingCardCallbacks;
  private readonly featured = getFeaturedOrdered();
  private readonly archive = records.filter(r => !r.featured);

  private currentRealm: RealmId = 'study';
  private activeWorkId = this.featured[0]?.id ?? 'betterpalo';
  private activeSystemId = systems[0]?.id ?? 'selectory';
  private activeRouteIdx = 0;
  private activeSkillIdx = 0;
  private activeArchiveId = this.archive[0]?.id ?? 'ruminarium';
  private activeLakeTab: 'about' | 'community' | 'contact' = 'about';
  private inkMood: InkMood = 'classic';
  private drawerOpen = false;
  private isFocused = false;

  constructor(host: HTMLElement, callbacks: FloatingCardCallbacks) {
    this.cb = callbacks;

    this.root = document.createElement('div');
    this.root.className = 'realm-cards-layer';

    this.hoverPill = document.createElement('div');
    this.hoverPill.className = 'realm-hover-pill';
    this.hoverPill.setAttribute('aria-live', 'polite');
    this.hoverPill.hidden = true;

    this.cardSlot = document.createElement('aside');
    this.cardSlot.className = 'realm-float-card';
    this.cardSlot.setAttribute('aria-label', 'Active painting realm card');

    this.drawer = document.createElement('div');
    this.drawer.className = 'realm-drawer';
    this.drawer.setAttribute('role', 'dialog');
    this.drawer.setAttribute('aria-modal', 'true');
    this.drawer.setAttribute('aria-label', 'Detailed notes');
    this.drawer.hidden = true;

    this.root.append(this.hoverPill, this.cardSlot, this.drawer);
    host.appendChild(this.root);

    this.cardSlot.addEventListener('click', (e) => this.handleCardClick(e));
    this.cardSlot.addEventListener('change', (e) => this.handleCardChange(e));
    this.drawer.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-close-drawer]') || target === this.drawer) {
        this.closeDrawer();
      }
      const jump = target.closest<HTMLElement>('[data-jump-realm]');
      if (jump) {
        this.closeDrawer();
        this.cb.onJumpRealm(jump.dataset.jumpRealm as RealmId, jump.dataset.jumpItem);
      }
    });

    this.render();
  }

  get isDrawerOpen(): boolean {
    return this.drawerOpen;
  }

  setHoverLabel(label: string | null, clientX?: number, clientY?: number) {
    if (!label) {
      this.hoverPill.hidden = true;
      return;
    }
    this.hoverPill.textContent = label;
    this.hoverPill.hidden = false;
    if (clientX !== undefined && clientY !== undefined) {
      const x = Math.min(window.innerWidth - 260, Math.max(16, clientX + 16));
      const y = Math.min(window.innerHeight - 64, Math.max(70, clientY - 18));
      this.hoverPill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  }

  setInkMood(mood: InkMood) {
    this.inkMood = mood;
    if (this.currentRealm === 'study') this.render();
  }

  setFocused(focused: boolean) {
    if (this.isFocused === focused) return;
    this.isFocused = focused;
    this.cardSlot.dataset.focused = String(focused);
    this.render();
  }

  setRealm(realm: RealmId, detailId?: string) {
    let changed = this.currentRealm !== realm;
    this.currentRealm = realm;

    if (realm === 'work' && detailId && this.featured.some(r => r.id === detailId)) {
      if (this.activeWorkId !== detailId) changed = true;
      this.activeWorkId = detailId;
    } else if (realm === 'systems' && detailId) {
      const [sysId, routeStr] = detailId.split(':');
      if (systems.some(s => s.id === sysId)) {
        if (this.activeSystemId !== sysId || this.activeRouteIdx !== (Number(routeStr) || 0)) changed = true;
        this.activeSystemId = sysId;
        this.activeRouteIdx = routeStr ? Number(routeStr) || 0 : 0;
      }
    } else if (realm === 'skills' && detailId !== undefined) {
      const next = Number(detailId);
      if (!Number.isNaN(next) && next >= 0 && next < capabilities.length) {
        if (this.activeSkillIdx !== next) changed = true;
        this.activeSkillIdx = next;
      }
    } else if (realm === 'archive' && detailId && this.archive.some(r => r.id === detailId)) {
      if (this.activeArchiveId !== detailId) changed = true;
      this.activeArchiveId = detailId;
    } else if (realm === 'lake' && (detailId === 'about' || detailId === 'community' || detailId === 'contact')) {
      if (this.activeLakeTab !== detailId) changed = true;
      this.activeLakeTab = detailId;
    }

    if (changed) {
      this.cardSlot.dataset.realm = realm;
      this.render();
    }
  }

  openProjectNotes(projectId: string) {
    const project = records.find(r => r.id === projectId);
    if (!project) return;
    const hasDesign = systems.some(s => s.id === project.id);

    this.drawer.innerHTML = `
      <div class="realm-drawer-sheet">
        <div class="realm-drawer-head">
          <div>
            <h2>${escapeHtml(project.name)}</h2>
            <p class="realm-submeta">${escapeHtml([project.role, project.period, project.status].filter(Boolean).join(' · '))}</p>
          </div>
          <button type="button" class="realm-icon-btn" data-close-drawer aria-label="Close engineering notes">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>
          </button>
        </div>
        <p class="realm-drawer-summary">${escapeHtml(project.summary)}</p>
        ${project.insight ? `<blockquote class="realm-insight">${escapeHtml(project.insight)}</blockquote>` : ''}
        <p class="realm-stack-line">${escapeHtml(project.stack.join(' · '))}</p>
        <dl class="realm-notes-list">
          ${project.points
            .map(
              ([title, body]) => `
            <div>
              <dt>${escapeHtml(title)}</dt>
              <dd>${escapeHtml(body)}</dd>
            </div>`,
            )
            .join('')}
        </dl>
        <div class="realm-card-links">
          ${project.links.map(l => `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener">${escapeHtml(l.label)} ↗</a>`).join('')}
          ${project.evidence ? `<a href="${escapeHtml(project.evidence.href)}" target="_blank" rel="noopener">${escapeHtml(project.evidence.label)} ↗</a>` : ''}
          ${hasDesign ? `<button type="button" class="realm-link-btn" data-jump-realm="systems" data-jump-item="${escapeHtml(project.id)}">View in Baimiao Systems</button>` : ''}
        </div>
      </div>
    `;
    this.showDrawer();
  }

  openIdentityDrawer() {
    this.drawer.innerHTML = `
      <div class="realm-drawer-sheet">
        <div class="realm-drawer-head">
          <div>
            <h2>${escapeHtml(profile.name)}</h2>
            <p class="realm-submeta">${escapeHtml(profile.handle)} · Full-stack developer · Palo, Leyte</p>
          </div>
          <button type="button" class="realm-icon-btn" data-close-drawer aria-label="Close identity sheet">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>
          </button>
        </div>
        <p class="realm-drawer-summary">${escapeHtml(profile.intro)}</p>
        <p>${escapeHtml(profile.positioning)}</p>
        <div class="realm-edu-block">
          <strong>${escapeHtml(education.title)}</strong>
          <p>${escapeHtml(education.detail)}</p>
        </div>
        <div class="realm-card-links">
          <a href="mailto:${escapeHtml(profile.email)}">${escapeHtml(profile.email)}</a>
          <a href="${escapeHtml(profile.github)}" target="_blank" rel="noopener">GitHub ↗</a>
          <a href="${escapeHtml(profile.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>
        </div>
      </div>
    `;
    this.showDrawer();
  }

  openSystemSchematic(systemId: string, nodeIndex?: number) {
    const sys = systems.find(s => s.id === systemId) ?? systems[0];
    if (!sys) return;

    const selected = nodeIndex === undefined ? null : sys.nodes[nodeIndex];
    const components = selected ? [selected, ...sys.nodes.filter(n => n !== selected)] : sys.nodes;
    const routes = [...sys.routes];
    const [current] = routes.splice(this.activeRouteIdx, 1);
    if (current) routes.unshift(current);
    const connectionsHtml = routes
      .map(
        ([title, description, links]) => `
      <div class="realm-route-block">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(description)}</p>
        <ol class="realm-route-steps">
          ${links
            .map(([from, action, to]) => {
              const fromName = sys.nodes[from]?.[0] ?? '';
              const toName = sys.nodes[to]?.[0] ?? '';
              return `<li><strong>${escapeHtml(fromName)}</strong> to <strong>${escapeHtml(toName)}</strong>: ${escapeHtml(action)}</li>`;
            })
            .join('')}
        </ol>
      </div>`,
      )
      .join('');

    this.drawer.innerHTML = `
      <div class="realm-drawer-sheet">
        <div class="realm-drawer-head">
          <div>
            <h2>${escapeHtml(sys.name)} Architecture</h2>
            <p class="realm-submeta">Baimiao Blueprint Specification · ${sys.nodes.length} components</p>
          </div>
          <button type="button" class="realm-icon-btn" data-close-drawer aria-label="Close architecture notes">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>
          </button>
        </div>
        <p class="realm-drawer-summary">${escapeHtml(sys.summary)}</p>
        <div class="realm-node-grid">
          ${components
            .map(
              ([label, caption, , , , detail]) => `
            <div class="realm-node-item">
              <strong>${escapeHtml(label)}</strong>
              <span class="realm-submeta">${escapeHtml(caption)}</span>
              <p>${escapeHtml(detail)}</p>
            </div>`,
            )
            .join('')}
        </div>
        ${connectionsHtml}
        <div class="realm-card-links">
          <button type="button" class="realm-link-btn" data-open-simple-design="${escapeHtml(sys.id)}">Open full interactive SVG in Simple Mode</button>
        </div>
      </div>
    `;
    this.showDrawer();
  }

  private showDrawer() {
    this.drawerOpen = true;
    this.drawer.hidden = false;
    this.drawer.querySelector('.realm-drawer-sheet')?.scrollTo(0, 0);
    const closeBtn = this.drawer.querySelector<HTMLButtonElement>('[data-close-drawer]');
    closeBtn?.focus({ preventScroll: true });
  }

  closeDrawer() {
    if (!this.drawerOpen) return;
    this.drawerOpen = false;
    this.drawer.hidden = true;
  }

  private render() {
    switch (this.currentRealm) {
      case 'study':
        this.cardSlot.innerHTML = this.renderStudyCard();
        break;
      case 'peaks':
        this.cardSlot.innerHTML = this.renderPeaksCard();
        break;
      case 'work':
        this.cardSlot.innerHTML = this.renderWorkCard();
        break;
      case 'systems':
        this.cardSlot.innerHTML = this.renderSystemsCard();
        break;
      case 'skills':
        this.cardSlot.innerHTML = this.renderSkillsCard();
        break;
      case 'archive':
        this.cardSlot.innerHTML = this.renderArchiveCard();
        break;
      case 'lake':
        this.cardSlot.innerHTML = this.renderLakeCard();
        break;
    }
  }

  private renderStudyCard(): string {
    const moodLabels: Record<InkMood, string> = {
      classic: 'Classic Sumi',
      deep: 'Deep Pine Ink',
      mist: 'Morning Mist',
    };
    return `
      <div class="realm-card-inner">
        <h2>${escapeHtml(profile.name)}</h2>
        <p class="realm-submeta">Painter’s Study · ${escapeHtml(moodLabels[this.inkMood])}</p>
        <p>${escapeHtml(profile.intro)}</p>
        <p class="realm-hint-copy">Touch objects on the desk: unroll the scroll to enter the mountain peaks, tap the inkstone to shift ink wash density, stamp the red seal for bio links, or tap the lotus vessel to toggle sound.</p>
        <div class="realm-card-actions">
          <button type="button" class="realm-primary-btn" data-jump-realm="peaks">Step Into the Painting</button>
          <button type="button" class="realm-ghost-btn" data-jump-realm="work">Selected Work</button>
        </div>
      </div>
    `;
  }

  private renderPeaksCard(): string {
    return `
      <div class="realm-card-inner">
        <h2>Shānshuǐ Valley</h2>
        <p class="realm-submeta">Mountain &amp; Water Ink Wash · Palo, Leyte</p>
        <p>${escapeHtml(profile.positioning)}</p>
        <p class="realm-hint-copy">Scroll forward to glide along the handscroll of featured work, or click crimson Mars behind the peaks to jump to the project archive.</p>
        <div class="realm-card-actions">
          <button type="button" class="realm-primary-btn" data-jump-realm="work">Unroll Selected Work</button>
          <button type="button" class="realm-ghost-btn" data-jump-realm="systems">System Blueprints</button>
        </div>
      </div>
    `;
  }

  private renderWorkCard(): string {
    const project = this.featured.find(r => r.id === this.activeWorkId) ?? this.featured[0];
    const hasDesign = systems.some(s => s.id === project.id);
    const tabs = this.featured
      .map(
        (r, i) => `
        <button type="button" class="realm-chip" data-select-work="${escapeHtml(r.id)}" aria-pressed="${r.id === project.id}">
          <span>${String(i + 1).padStart(2, '0')}</span> ${escapeHtml(r.shortName ?? r.name)}
        </button>`,
      )
      .join('');

    return `
      <div class="realm-card-inner">
        <div class="realm-chip-row" role="group" aria-label="Featured projects">${tabs}</div>
        <h2>${escapeHtml(project.headline ?? project.name)}</h2>
        <p class="realm-submeta">${escapeHtml([project.shortName ?? project.name, project.category ?? project.status, project.period].filter(Boolean).join(' · '))}</p>
        <p>${escapeHtml(project.summary)}</p>
        ${project.insight ? `<blockquote class="realm-insight">${escapeHtml(project.insight)}</blockquote>` : ''}
        <div class="realm-card-actions">
          <button type="button" class="realm-primary-btn" data-open-notes="${escapeHtml(project.id)}">Engineering notes</button>
          ${hasDesign ? `<button type="button" class="realm-ghost-btn" data-jump-realm="systems" data-jump-item="${escapeHtml(project.id)}">System design</button>` : ''}
          ${this.isFocused ? `<button type="button" class="realm-ghost-btn" data-release-focus>All six scrolls</button>` : ''}
        </div>
        <div class="realm-card-links">
          ${project.links.map(l => `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener">${escapeHtml(l.label)} ↗</a>`).join('')}
        </div>
      </div>
    `;
  }

  private renderSystemsCard(): string {
    const sys = systems.find(s => s.id === this.activeSystemId) ?? systems[0];
    const route = sys.routes[this.activeRouteIdx] ?? sys.routes[0];
    const tabs = systems
      .map(
        s => `
        <button type="button" class="realm-chip" data-select-system="${escapeHtml(s.id)}" aria-pressed="${s.id === sys.id}">
          ${escapeHtml(s.name)}
        </button>`,
      )
      .join('');

    const routeOptions = sys.routes
      .map(([title], idx) => `<option value="${idx}" ${idx === this.activeRouteIdx ? 'selected' : ''}>${escapeHtml(title)}</option>`)
      .join('');

    return `
      <div class="realm-card-inner">
        <div class="realm-chip-row" role="group" aria-label="System designs">${tabs}</div>
        <h2>${escapeHtml(sys.name)}</h2>
        <p class="realm-submeta">Báimiáo Fine-Line Blueprint · ${sys.nodes.length} nodes</p>
        <p>${escapeHtml(sys.summary)}</p>
        <label class="realm-select-row">
          <span>Active flow</span>
          <select data-route-select aria-label="Trace a system route">${routeOptions}</select>
        </label>
        ${route ? `<p class="realm-hint-copy">${escapeHtml(route[1])}</p>` : ''}
        <div class="realm-card-actions">
          <button type="button" class="realm-primary-btn" data-open-schematic="${escapeHtml(sys.id)}">Inspect Nodes &amp; Paths</button>
          <button type="button" class="realm-ghost-btn" data-open-simple-design="${escapeHtml(sys.id)}">2D SVG View</button>
        </div>
      </div>
    `;
  }

  private renderSkillsCard(): string {
    const activeGroup = capabilities[this.activeSkillIdx] ?? capabilities[0];
    const tabs = capabilities
      .map(
        (c, idx) => `
        <button type="button" class="realm-chip" data-select-skill="${idx}" aria-pressed="${idx === this.activeSkillIdx}">
          ${escapeHtml(c.name)}
        </button>`,
      )
      .join('');

    const items = activeGroup.skills
      .map(
        item => `
        <div class="realm-skill-row">
          <strong>${escapeHtml(item.area)}</strong>
          <p>${escapeHtml(item.line)}</p>
          <div class="realm-evidence-links">
            ${item.evidence
              .map(id => {
                const rec = records.find(r => r.id === id);
                if (!rec) return '';
                const targetRealm: RealmId = rec.featured ? 'work' : 'archive';
                return `<button type="button" class="realm-link-btn" data-jump-realm="${targetRealm}" data-jump-item="${escapeHtml(id)}">${escapeHtml(rec.shortName ?? rec.name)} ↗</button>`;
              })
              .join('')}
          </div>
        </div>`,
      )
      .join('');

    return `
      <div class="realm-card-inner">
        <div class="realm-chip-row" role="group" aria-label="Skill areas">${tabs}</div>
        <h2>Skills in Practice</h2>
        <p class="realm-submeta">Pòmò &amp; Huāniǎo · Bamboo &amp; Plum</p>
        <div class="realm-skill-list">${items}</div>
      </div>
    `;
  }

  private renderArchiveCard(): string {
    const project = this.archive.find(r => r.id === this.activeArchiveId) ?? this.archive[0];
    const moons = this.archive
      .map(
        r => `
        <button type="button" class="realm-chip" data-select-archive="${escapeHtml(r.id)}" aria-pressed="${r.id === project.id}">
          ${escapeHtml(r.no)}
        </button>`,
      )
      .join('');

    const dates = project.links
      .filter(l => l.created)
      .map(l => `${project.links.length > 1 ? `${l.label} · ` : ''}${REPO_DATE.format(new Date(l.created!))}`)
      .join(' / ');

    return `
      <div class="realm-card-inner">
        <div class="realm-chip-row" role="group" aria-label="Archive moons">${moons}</div>
        <h2>${escapeHtml(project.name)}</h2>
        <p class="realm-submeta">${escapeHtml(project.no)}${dates ? ` · ${escapeHtml(dates)}` : ''}</p>
        <p>${escapeHtml(project.summary)}</p>
        <p class="realm-stack-line">${escapeHtml(project.stack.join(' · '))}</p>
        <div class="realm-card-actions">
          <button type="button" class="realm-primary-btn" data-open-notes="${escapeHtml(project.id)}">Read notes</button>
          ${this.isFocused ? `<button type="button" class="realm-ghost-btn" data-release-focus>Orbit all moons</button>` : ''}
        </div>
        <div class="realm-card-links">
          ${project.links.map(l => `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener">${escapeHtml(l.label)} ↗</a>`).join('')}
        </div>
      </div>
    `;
  }

  private renderLakeCard(): string {
    const tabs = (['about', 'community', 'contact'] as const)
      .map(
        tab => `
        <button type="button" class="realm-chip" data-lake-tab="${tab}" aria-pressed="${tab === this.activeLakeTab}">
          ${tab === 'about' ? 'About' : tab === 'community' ? 'Community' : 'Contact'}
        </button>`,
      )
      .join('');

    let body = '';
    if (this.activeLakeTab === 'about') {
      body = `
        <h2>About Kent</h2>
        <p class="realm-submeta">Yuèdòngmén &amp; Jiāngnán Lake</p>
        <p>Computer science student in Palo, Leyte building software for everyday tasks, from finding the right municipal office to closing the register after a shift.</p>
        <div class="realm-edu-block">
          <strong>${escapeHtml(education.title)}</strong>
          <p>${escapeHtml(education.detail)}</p>
        </div>
        <div class="realm-now-grid">
          ${now
            .map(
              item => `
            <button type="button" class="realm-now-pill" data-jump-realm="work" data-jump-item="${escapeHtml(item.href?.replace('#record-', '') ?? '')}">
              <strong>${escapeHtml(item.title)} ↗</strong>
              <span>${escapeHtml(item.detail)}</span>
            </button>`,
            )
            .join('')}
        </div>
      `;
    } else if (this.activeLakeTab === 'community') {
      body = `
        <h2>Community</h2>
        <p class="realm-submeta">Around Town · On Campus &amp; At Home</p>
        <div class="realm-skill-list">
          ${publicSector
            .map(
              item => `
            <div class="realm-skill-row">
              <strong>${escapeHtml(item.area)}</strong>
              <p>${escapeHtml(item.line)}</p>
            </div>`,
            )
            .join('')}
          ${involvement
            .map(
              item => `
            <div class="realm-skill-row">
              <strong>${escapeHtml(item.title)}</strong>
              <p>${escapeHtml(item.detail)}</p>
            </div>`,
            )
            .join('')}
        </div>
      `;
    } else {
      body = `
        <h2>Let’s work together</h2>
        <p class="realm-submeta">Solar Eclipse Horizon · Updated ${escapeHtml(profile.lastUpdated)}</p>
        <p><a class="realm-email-link" href="mailto:${escapeHtml(profile.email)}">${escapeHtml(profile.email)}</a></p>
        <div class="realm-card-actions">
          <button type="button" class="realm-primary-btn" data-copy-email>Copy email</button>
          <button type="button" class="realm-ghost-btn" data-jump-realm="study">Return to Study</button>
        </div>
        <p class="realm-copy-status" role="status" data-copy-status></p>
        <div class="realm-card-links">
          <a href="${escapeHtml(profile.github)}" target="_blank" rel="noopener">GitHub ↗</a>
          <a href="${escapeHtml(profile.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>
          <button type="button" class="realm-link-btn" data-exit-simple="#contact">Open in Simple Mode</button>
        </div>
      `;
    }

    return `
      <div class="realm-card-inner">
        <div class="realm-chip-row" role="group" aria-label="Lake finale chapters">${tabs}</div>
        ${body}
      </div>
    `;
  }

  private handleCardClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    const jump = target.closest<HTMLElement>('[data-jump-realm]');
    if (jump) {
      this.cb.onJumpRealm(jump.dataset.jumpRealm as RealmId, jump.dataset.jumpItem || undefined);
      return;
    }

    const work = target.closest<HTMLElement>('[data-select-work]');
    if (work) {
      this.activeWorkId = work.dataset.selectWork!;
      this.cb.onPlayPluck(2);
      this.cb.onSelectWorkProject(this.activeWorkId);
      this.render();
      return;
    }

    const sysBtn = target.closest<HTMLElement>('[data-select-system]');
    if (sysBtn) {
      this.activeSystemId = sysBtn.dataset.selectSystem!;
      this.activeRouteIdx = 0;
      this.cb.onPlayPluck(4);
      this.cb.onSelectSystem(this.activeSystemId, 0);
      this.render();
      return;
    }

    const skillBtn = target.closest<HTMLElement>('[data-select-skill]');
    if (skillBtn) {
      this.activeSkillIdx = Number(skillBtn.dataset.selectSkill) || 0;
      this.cb.onPlayPluck(this.activeSkillIdx * 2);
      this.cb.onSelectSkillFilter(this.activeSkillIdx);
      this.render();
      return;
    }

    const archBtn = target.closest<HTMLElement>('[data-select-archive]');
    if (archBtn) {
      this.activeArchiveId = archBtn.dataset.selectArchive!;
      this.cb.onPlayPluck(5);
      this.cb.onSelectArchiveProject(this.activeArchiveId);
      this.render();
      return;
    }

    const lakeTab = target.closest<HTMLElement>('[data-lake-tab]');
    if (lakeTab) {
      this.activeLakeTab = lakeTab.dataset.lakeTab as 'about' | 'community' | 'contact';
      this.cb.onPlayPluck(3);
      this.render();
      return;
    }

    const notesBtn = target.closest<HTMLElement>('[data-open-notes]');
    if (notesBtn) {
      this.cb.onPlaySeal();
      this.openProjectNotes(notesBtn.dataset.openNotes!);
      return;
    }

    const schematicBtn = target.closest<HTMLElement>('[data-open-schematic]');
    if (schematicBtn) {
      this.cb.onPlaySeal();
      this.openSystemSchematic(schematicBtn.dataset.openSchematic!);
      return;
    }

    const simpleDesign = target.closest<HTMLElement>('[data-open-simple-design]');
    if (simpleDesign) {
      this.cb.onExitSimple(`#design-${simpleDesign.dataset.openSimpleDesign}`);
      return;
    }

    const exitSimple = target.closest<HTMLElement>('[data-exit-simple]');
    if (exitSimple) {
      this.cb.onExitSimple(exitSimple.dataset.exitSimple);
      return;
    }

    if (target.closest('[data-release-focus]')) {
      this.cb.onReleaseFocus();
      return;
    }

    if (target.closest('[data-copy-email]')) {
      this.cb.onPlaySeal();
      void this.copyEmail();
    }
  }

  private handleCardChange(event: Event) {
    const select = (event.target as HTMLElement).closest<HTMLSelectElement>('[data-route-select]');
    if (!select) return;
    this.activeRouteIdx = Number(select.value) || 0;
    this.cb.onPlayPluck(4);
    this.cb.onSelectSystem(this.activeSystemId, this.activeRouteIdx);
    this.render();
  }

  private async copyEmail() {
    const status = this.cardSlot.querySelector<HTMLElement>('[data-copy-status]');
    try {
      await navigator.clipboard.writeText(profile.email);
      if (status) status.textContent = 'Email address copied.';
    } catch {
      if (status) status.textContent = `Copy manually: ${profile.email}`;
    }
  }

  dispose() {
    this.root.remove();
  }
}
