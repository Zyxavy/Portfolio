const header = document.querySelector('header')!;
const toggle = header.querySelector<HTMLButtonElement>('button.menu')!;
const links = [...header.querySelectorAll<HTMLAnchorElement>('nav a')];
const sections = links.map(link => document.getElementById(link.hash.slice(1))!);

function menu(open: boolean) {
  header.classList.toggle('expanded', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
}
toggle.hidden = false;
header.classList.add('enhanced');
toggle.addEventListener('click', () => menu(!header.classList.contains('expanded')));
header.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('expanded')) {
    menu(false);
    toggle.focus();
  }
});
header.addEventListener('click', e => {
  if ((e.target as Element).closest('a')) menu(false);
});
for (const type of ['focusin','pointerdown']) {
  document.addEventListener(type, e => {
    if (!header.contains(e.target as Node) && header.classList.contains('expanded')) menu(false);
  });
}

// Cache section positions so normal scrolling doesn't force a layout read.
let tops: number[] = [];
let pageHeight = 0;
let last = scrollY;
let active = -1;
function update() {
  const y = Math.max(0, scrollY);
  if (Math.abs(y - last) > 10 || y < 90) {
    header.classList.toggle('away', y > 90 && y > last);
    header.classList.toggle('floating', y > 90);
    last = y;
  }
  let next = -1;
  tops.forEach((top,i) => { if (top <= y + innerHeight * .32) next = i; });
  if (y + innerHeight >= pageHeight - 2) next = links.length - 1;
  if (next !== active) {
    links[active]?.removeAttribute('aria-current');
    links[next]?.setAttribute('aria-current','location');
    active = next;
  }
}
function measure() {
  pageHeight = document.documentElement.scrollHeight;
  tops = sections.map(el => el.getBoundingClientRect().top + scrollY);
  update();
}
const observer = new ResizeObserver(measure);
for (const section of sections) observer.observe(section);
observer.observe(document.body);
measure();
window.addEventListener('scroll', update, {passive:true});
export {};
