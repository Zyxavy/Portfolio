// Consecutive links marked parallel share a step. Branches have separate traces.
type Step = { edges: SVGGElement[]; actions: string[] };

export function setupTrace(panel: HTMLElement, follow: (node: SVGGElement) => void, clearInspector: () => void) {
  const routes = panel.querySelector<HTMLElement>('.routes')!;
  const reset = routes.querySelector('button')!;
  const menus = routes.querySelectorAll('select');
  const playback = panel.querySelector<HTMLElement>('.playback')!;
  const play = playback.querySelector<HTMLButtonElement>('.play')!;
  const speed = playback.querySelector<HTMLSelectElement>('.speed')!;
  const prev = playback.querySelector<HTMLButtonElement>('.previous')!;
  const next = playback.querySelector<HTMLButtonElement>('.next')!;
  const count = playback.querySelector('b')!;
  const explanation = playback.querySelector('span')!;
  const description = panel.querySelector('.description')!;
  const overview = description.textContent;
  const groups = panel.querySelectorAll<SVGGElement>('.edges');
  const nodes = panel.querySelectorAll<SVGGElement>('.node');
  const paths = panel.querySelectorAll<HTMLElement>('[data-step]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let steps: Step[] = [];
  let index = 0;
  let timer: number | undefined;
  let rate = 1;
  let started = 0;
  let remaining = 0;

  function schedule() {
    rate = Number(speed.value);
    started = performance.now();
    for (const edge of steps[index].edges) {
      for (const pulse of edge.querySelector('.pulse')!.getAnimations()) pulse.updatePlaybackRate(rate);
    }
    timer = window.setTimeout(() => {
      if (index === steps.length - 1 || !panel.clientWidth) pause();
      else display(index + 1, true);
    }, remaining / rate);
  }

  speed.addEventListener('change', () => {
    for (const menu of document.querySelectorAll<HTMLSelectElement>('.playback .speed')) {
      menu.value = speed.value;
    }
    if (timer === undefined) return;
    // Keep the elapsed part of this step when changing speed mid-trace.
    window.clearTimeout(timer);
    remaining = Math.max(0, remaining - (performance.now() - started) * rate);
    schedule();
  });

  function pause() {
    window.clearTimeout(timer);
    timer = undefined;
    panel.classList.remove('motion');
    play.textContent = 'Play';
    explanation.setAttribute('aria-live','polite');
  }

  function display(position: number, auto = false) {
    pause();
    index = position;
    const step = steps[index];
    panel.querySelectorAll('.current').forEach(el => el.classList.remove('current'));
    for (const edge of step.edges) {
      edge.classList.add('current');
      nodes[Number(edge.dataset.from)].classList.add('current');
      nodes[Number(edge.dataset.to)].classList.add('current');
    }
    const last = index === steps.length - 1;
    prev.disabled = index === 0;
    next.disabled = last;
    if (document.activeElement === prev && prev.disabled) next.focus({preventScroll:true});
    if (document.activeElement === next && next.disabled) prev.focus({preventScroll:true});
    count.textContent = `Step ${index + 1}/${steps.length}`;
    explanation.setAttribute('aria-live', auto ? 'off' : 'polite');
    explanation.textContent = step.actions.join(' ');
    follow(nodes[Number(step.edges[0].dataset.to)]);
    if (!auto || reduced.matches) return;
    panel.classList.add('motion');
    play.textContent = 'Pause';
    // Allow time to read the current action before advancing.
    remaining = Math.max(3000, explanation.textContent.length * 44);
    schedule();
  }

  function select(route: number) {
    pause();
    clearInspector();
    steps = [];
    for (const menu of menus) {
      const active = route > 0 && Number(menu.value) === route;
      if (!active) menu.value = '';
      menu.classList.toggle('active', active);
    }
    reset.setAttribute('aria-pressed', String(!route));
    panel.querySelectorAll('.current').forEach(el => el.classList.remove('current'));
    groups.forEach((group,i) => {
      const active = i + 1 === route;
      group.classList.toggle('selected', active);
      group.classList.toggle('muted', !!route && !active);
      paths[i].hidden = !!route && !active;
    });
    for (const node of nodes) {
      node.classList.toggle('muted', !!route && !node.dataset.node!.split(' ').includes(String(route)));
    }
    playback.hidden = !route;
    description.textContent = route ? paths[route-1].querySelector('p')!.textContent : overview;
    if (!route) return;
    if (panel.classList.contains('folded')) panel.querySelector<HTMLButtonElement>('.minimize')!.click();
    const actions = paths[route-1].querySelectorAll('.action');
    groups[route-1].querySelectorAll<SVGGElement>('.segment').forEach((edge,i) => {
      if (!steps.length || edge.dataset.timing !== 'parallel') steps.push({edges:[],actions:[]});
      const step = steps[steps.length - 1];
      step.edges.push(edge);
      step.actions.push(actions[i].textContent!);
    });
    prev.hidden = next.hidden = steps.length === 1;
    display(0, !reduced.matches);
  }

  function motionPreference() {
    pause();
    play.hidden = reduced.matches;
    speed.hidden = reduced.matches;
    playback.querySelector<HTMLButtonElement>('.replay')!.hidden = reduced.matches;
  }
  motionPreference();
  reduced.addEventListener('change', motionPreference);
  routes.hidden = false;
  for (const menu of menus) menu.addEventListener('change', () => select(Number(menu.value)));
  reset.addEventListener('click', () => select(0));
  prev.addEventListener('click', () => display(index - 1));
  next.addEventListener('click', () => display(index + 1));
  play.addEventListener('click', () => {
    if (timer !== undefined) pause();
    else display(index === steps.length - 1 ? 0 : index, true);
  });
  playback.querySelector('.replay')!.addEventListener('click', () => display(0, true));
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && timer !== undefined) pause();
  }).observe(playback);
  return pause;
}
