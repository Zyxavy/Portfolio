import { setupTrace } from './diagramTrace';

// Native overflow keeps touch panning and keyboard scrolling in the browser.
export function setupViewer(design: HTMLElement) {
  const viewport = design.querySelector<HTMLElement>('.viewport')!;
  const sheet = viewport.querySelector('svg')!;
  const tools = design.querySelector<HTMLElement>('.tools')!;
  const readout = tools.querySelector('output')!;
  const buttons = tools.querySelectorAll<HTMLButtonElement>('button[data-action]');
  const levels = [100 / 1.7, 75, 90, 100, 125, 150, 170, 200, 250, 300, 400, 500];
  const fit = levels.indexOf(100);
  let level = fit;
  const minimize = design.querySelector<HTMLButtonElement>('.minimize')!;
  minimize.addEventListener('click', () => {
    const folded = design.classList.toggle('folded');
    minimize.setAttribute('aria-expanded', String(!folded));
    minimize.textContent = folded ? '+' : '−';
    minimize.setAttribute('aria-label', folded ? 'Restore diagram' : 'Minimize diagram');
    minimize.title = minimize.getAttribute('aria-label')!;
    if (folded) pause();
  });

  const mini = design.querySelector<HTMLElement>('.mini')!;
  const windowBox = mini.querySelector('span')!;
  function positionMap() {
    if (mini.hidden || !viewport.clientWidth) return;
    const {clientWidth, clientHeight, scrollWidth, scrollHeight, scrollLeft, scrollTop} = viewport;
    windowBox.style.width = clientWidth / scrollWidth * 100 + '%';
    windowBox.style.height = clientHeight / scrollHeight * 100 + '%';
    windowBox.style.transform = `translate(${scrollLeft / clientWidth * 100}%, ${scrollTop / clientHeight * 100}%)`;
  }
  viewport.addEventListener('scroll', positionMap, {passive:true});


  function zoom(next: number) {
    const focused = document.activeElement;
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / (viewport.scrollWidth || 1);
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / (viewport.scrollHeight || 1);
    level = next;
    sheet.style.width = levels[level] + '%';
    viewport.classList.toggle('enlarged', level > fit);
    viewport.classList.toggle('compact', level < fit);
    viewport.scrollTo(
      x * viewport.scrollWidth - viewport.clientWidth / 2,
      y * viewport.scrollHeight - viewport.clientHeight / 2,
    );
    readout.value = Math.round(levels[level]) + '%';
    for (const button of buttons) {
      const action = button.dataset.action;
      if (action === '+') button.disabled = level === levels.length - 1;
      else if (action === '-') button.disabled = level === 0;
      else if (action === '0') button.disabled = level === fit;
      else button.disabled = level <= fit;
      if (button.disabled && focused === button) viewport.focus({preventScroll:true});
    }
    mini.hidden = levels[level] < 170;
    positionMap();
  }

  function move(action: string) {
    pause();
    autoZoom = false;
    if (action === '+') zoom(Math.min(level + 1, levels.length - 1));
    else if (action === '-') zoom(Math.max(level - 1, 0));
    else if (action === '0') zoom(fit);
    else {
      const dx = action === 'left' ? -1 : action === 'right' ? 1 : 0;
      const dy = action === 'up' ? -1 : action === 'down' ? 1 : 0;
      viewport.scrollBy(dx * viewport.clientWidth * .55, dy * viewport.clientHeight * .55);
    }
  }
  for (const button of buttons) {
    button.addEventListener('click', () => move(button.dataset.action!));
  }
  viewport.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (['+', '=', '-', '0'].includes(event.key)) {
      event.preventDefault();
      move(event.key === '=' ? '+' : event.key);
    }
  });

  let drag: { id: number; x: number; y: number } | undefined;
  viewport.addEventListener('pointerdown', event => {
    if (level <= fit || event.pointerType !== 'mouse' || event.button !== 0 || event.target === viewport) return;
    (event.target as Element).setPointerCapture(event.pointerId);
    drag = {id: event.pointerId, x: event.clientX + viewport.scrollLeft, y: event.clientY + viewport.scrollTop};
  });
  viewport.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) viewport.scrollTo(drag.x - event.clientX, drag.y - event.clientY);
  });
  viewport.addEventListener('lostpointercapture', () => { drag = undefined; });
  viewport.tabIndex = 0;
  tools.hidden = false;
  zoom(fit);

  const inspector = design.querySelector<HTMLElement>('.inspector')!;
  const nodes = [...sheet.querySelectorAll<SVGGElement>('.node')];
  let selected: SVGGElement | undefined;
  function inspect(node?: SVGGElement) {
    if (node) pause();
    selected?.setAttribute('aria-pressed','false');
    selected = selected === node ? undefined : node;
    inspector.hidden = !selected;
    if (!selected) return;
    selected.setAttribute('aria-pressed','true');
    inspector.querySelector('strong')!.textContent = selected.dataset.label!;
    inspector.querySelector('span')!.textContent = selected.dataset.info!;
    if (inspector.getBoundingClientRect().bottom > innerHeight) {
      inspector.scrollIntoView({block:'nearest', behavior:'instant'});
    }
  }
  inspector.querySelector('button')!.addEventListener('click', () => {
    selected?.focus();
    inspect();
  });
  let moved = false;
  viewport.addEventListener('pointerdown', () => { moved = false; });
  viewport.addEventListener('pointermove', e => {
    if (drag && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) moved = true;
  });
  for (const node of nodes) {
    node.setAttribute('tabindex','0');
    node.setAttribute('role','button');
    node.setAttribute('aria-label',node.dataset.label!);
    node.setAttribute('aria-pressed','false');
    node.addEventListener('click', event => {
      if (!event.detail || !moved) inspect(node);
    });
    node.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        inspect(node);
      }
    });
  }

  function follow(node: SVGGElement) {
    if (level <= fit) return;
    const region = viewport.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    viewport.scrollBy((box.left + box.right - region.left - region.right) / 2,
      (box.top + box.bottom - region.top - region.bottom) / 2);
  }
  const pause = setupTrace(design, follow, () => inspect());
  viewport.addEventListener('pointerdown', pause);
  viewport.addEventListener('keydown', pause);
  viewport.addEventListener('wheel', pause, {passive:true});
  const pan = tools.querySelector<HTMLButtonElement>('.pan-toggle')!;
  const arrows = tools.querySelector<HTMLElement>('[aria-label="Pan"]')!;
  pan.addEventListener('click', () => {
    arrows.hidden = !arrows.hidden;
    pan.setAttribute('aria-expanded', String(!arrows.hidden));
  });
  design.querySelector<HTMLElement>('.touch-guide')!.hidden = false;
  let autoZoom = true;
  new ResizeObserver(() => {
    if (!viewport.clientWidth) return;
    if (autoZoom) {
      // Aim for at least 15 CSS pixels for titles on a narrow display.
      const needed = Math.max(100, 95000 / viewport.clientWidth);
      const index = levels.findIndex(value => value >= needed);
      const initial = index < 0 ? levels.length - 1 : index;
      if (level !== initial) {
        zoom(initial);
        viewport.scrollTo(0,0);
      }
    }
    positionMap();
  }).observe(viewport);
}

export function setupProject(project: HTMLElement) {
  const panels = [...project.querySelectorAll<HTMLElement>('.diagram-panel')];
  const tabs = project.querySelector<HTMLElement>('.views');
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer-dialog';
  dialog.setAttribute('aria-label', project.querySelector('h3')!.textContent! + ' system design');
  project.after(dialog);
  const expanders = project.querySelectorAll<HTMLButtonElement>('.expand');
  function fullscreenLabel(text: string) {
    for (const button of expanders) {
      button.querySelector('span')!.textContent = text;
      button.setAttribute('aria-label', text);
      button.title = text;
    }
  }
  for (const expand of expanders) {
    expand.addEventListener('click', () => {
      if (dialog.open) return dialog.close();
      dialog.append(project);
      fullscreenLabel('Exit fullscreen');
      dialog.showModal();
      expand.focus();
      dialog.scrollTop = 0;
    });
  }
  dialog.addEventListener('close', () => {
    dialog.before(project);
    fullscreenLabel('Fullscreen');
    project.querySelector<HTMLButtonElement>('.diagram-panel:not([hidden]) .expand')?.focus({preventScroll:true});
  });
  project.querySelector('a[href^="#record-"]')!.addEventListener('click', () => dialog.close());
  if (!tabs) return;
  const groups = project.querySelectorAll<HTMLElement>('.subviews');
  function show(button: HTMLButtonElement) {
    const group = button.parentElement!;
    for (const item of group.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    let target = button.getAttribute('aria-controls');
    if (group === tabs) {
      for (const sub of groups) {
        sub.hidden = sub.dataset.parent !== target;
        if (!sub.hidden) target = sub.querySelector('[aria-pressed=true]')!.getAttribute('aria-controls');
      }
    }
    for (const panel of panels) {
      panel.hidden = panel.id !== target;
      if (!panel.hidden && dialog.open && panel.classList.contains('folded')) {
        panel.querySelector<HTMLButtonElement>('.minimize')!.click();
      }
    }
  }
  for (const button of project.querySelectorAll<HTMLButtonElement>('.views button, .subviews button')) {
    button.addEventListener('click', () => show(button));
  }
  tabs.hidden = false;
  show(tabs.querySelector('button')!);
}
