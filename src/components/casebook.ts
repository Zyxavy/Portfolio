const list = document.querySelector<HTMLElement>('.case-list')!;
const cases = [...list.querySelectorAll('a')].map(link => ({
  link, article: document.getElementById(link.getAttribute('aria-controls')!)!
}));

export function showCase(id: string) {
  const index = cases.findIndex(({article}) => article.id === id);
  if (index < 0) return;
  list.style.setProperty('--active', String(index));
  cases.forEach(({link, article}, i) => {
    article.hidden = i !== index;
    if (i === index) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

// A case link switches the spread. Record links also open the engineering notes.
function fromHash() {
  const selected = cases.find(({link}) => link.hash === location.hash);
  if (!selected) return;
  showCase(selected.article.id);
  list.scrollIntoView();
}
for (const {link, article} of cases) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, '', link.hash);
    showCase(article.id);
  });
}
showCase(cases[0].article.id);
list.hidden = false;
fromHash();
window.addEventListener('hashchange', fromHash);

// Only side-by-side projects share the same space for their notes.
const sideBySide = matchMedia('(min-width:901px)');
function groupNotes() {
  for (const notes of document.querySelectorAll('.volume details')) {
    if (sideBySide.matches) notes.setAttribute('name', 'volumes');
    else notes.removeAttribute('name');
  }
}
groupNotes();
sideBySide.addEventListener('change', groupNotes);
