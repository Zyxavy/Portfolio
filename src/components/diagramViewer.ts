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
  const minimize = tools.querySelector<HTMLButtonElement>('.minimize')!;
  minimize.addEventListener('click', () => {
    const folded = design.classList.toggle('folded');
    minimize.setAttribute('aria-expanded', String(!folded));
    minimize.textContent = folded ? 'Restore diagram' : 'Minimize';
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
  new ResizeObserver(positionMap).observe(viewport);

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
    selected?.setAttribute('aria-pressed','false');
    selected = selected === node ? undefined : node;
    inspector.hidden = !selected;
    if (!selected) return;
    selected.setAttribute('aria-pressed','true');
    inspector.querySelector('strong')!.textContent = selected.dataset.label!;
    inspector.querySelector('span')!.textContent = selected.dataset.info!;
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

  const playback = design.querySelector<HTMLElement>('.playback')!;
  const play = playback.querySelector<HTMLButtonElement>('.play')!;
  const replay = playback.querySelector<HTMLButtonElement>('.replay')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function reset() {
    inspect();
    design.classList.remove('motion','paused');
    playback.hidden = true;
  }
  function trace() {
    if (reduced.matches) return;
    design.classList.remove('motion','paused');
    // Resolve the previous run before restarting the CSS sequence.
    void sheet.getBoundingClientRect();
    design.classList.add('motion');
    playback.hidden = false;
    play.disabled = false;
    play.textContent = 'Pause';
  }
  play.addEventListener('click', () => {
    play.textContent = design.classList.toggle('paused') ? 'Resume' : 'Pause';
  });
  replay.addEventListener('click', trace);
  sheet.addEventListener('animationend', e => {
    if ((e.target as Element).matches('.edges.selected .pulse:last-child')) {
      if (document.activeElement === play) replay.focus({preventScroll:true});
      play.disabled = true;
      play.textContent = 'Finished';
    }
  });
  reduced.addEventListener('change', reset);
  return {reset, trace};
}

export function setupProject(project: HTMLElement) {
  const panels = [...project.querySelectorAll<HTMLElement>('.diagram-panel')];
  const tabs = project.querySelector<HTMLElement>('.views');
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer-dialog';
  dialog.setAttribute('aria-label', project.querySelector('h3')!.textContent! + ' system design');
  project.after(dialog);
  const expanders = project.querySelectorAll<HTMLButtonElement>('.expand');
  for (const expand of expanders) {
    expand.addEventListener('click', () => {
      if (dialog.open) return dialog.close();
      dialog.append(project);
      for (const button of expanders) button.textContent = 'Exit fullscreen';
      dialog.showModal();
      expand.focus();
      dialog.scrollTop = 0;
    });
  }
  dialog.addEventListener('close', () => {
    dialog.before(project);
    for (const button of expanders) button.textContent = 'Fullscreen';
    project.querySelector<HTMLButtonElement>('.diagram-panel:not([hidden]) .expand')?.focus({preventScroll:true});
  });
  project.querySelector('a[href^="#record-"]')!.addEventListener('click', () => dialog.close());
  if (!tabs) return;
  const buttons = tabs.querySelectorAll('button');
  function show(index: number) {
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      if (i === index && dialog.open && panel.classList.contains('folded')) {
        panel.querySelector<HTMLButtonElement>('.minimize')!.click();
      }
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  buttons.forEach((button,i) => button.addEventListener('click', () => show(i)));
  tabs.hidden = false;
  show(0);
}
