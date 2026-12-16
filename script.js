const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => {
  const opening = !nav.classList.contains('open');
  setMenu(opening);
  if (opening) nav.querySelector('a').focus({preventScroll: true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});

const filters = document.querySelectorAll('.filters button');
const projects = document.querySelectorAll('.project');
function filterProjects(active) {
  const category = active.textContent;
  filters.forEach(button => button.setAttribute('aria-pressed', String(button === active)));
  let count = 0;
  projects.forEach(project => {
    project.hidden = category !== 'All' && !project.dataset.category.split(' ').includes(category);
    if (!project.hidden) count++;
  });
  document.querySelector('#results').textContent = count + (count === 1 ? ' project' : ' projects') + ' shown';
}
filters.forEach(button => button.addEventListener('click', () => filterProjects(button)));
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('.project[hidden]')) {
    filterProjects(filters[0]);
    target.scrollIntoView();
  }
});

const slider = document.querySelector('.compare input');
function compare() {
  slider.parentElement.style.setProperty('--cut', slider.value + '%');
}
slider.addEventListener('input', compare);
compare();

const puzzle = document.querySelector('.puzzle');
const choices = puzzle.querySelectorAll('button');
choices.forEach(choice => choice.addEventListener('click', () => {
  choices.forEach(button => button.setAttribute('aria-pressed', String(choice === button)));
  puzzle.querySelector('p').textContent = choice.textContent === '48'
    ? 'Correct! Each number doubles.' : 'Try again. Look at the ratio.';
}));

const dialog = document.querySelector('dialog');
const content = document.querySelector('#study-content');
projects.forEach(project => {
  project.querySelector('.study').addEventListener('click', () => {
    document.querySelector('#study-title').textContent = project.querySelector('h3').textContent;
    const links = project.querySelector('.links').cloneNode(true);
    links.querySelector('button').remove();
    content.replaceChildren(project.querySelector('template').content.cloneNode(true),
      project.querySelector('.tags').cloneNode(true));
    if (links.children.length) content.append(links);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const {left, right, top, bottom} = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
});

const copy = document.querySelector('#copy');
let copyTimer;
copy.addEventListener('click', async () => {
  const label = copy.querySelector('span');
  const address = copy.previousElementSibling;
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    label.textContent = 'Email copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(address);
    label.textContent = 'Email selected';
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { label.textContent = 'Copy email'; }, 2500);
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('#hero');
const backdrop = document.querySelector('.backdrop');
const stage = document.querySelector('.stage');
const portrait = document.querySelector('#portrait');
const still = portrait.getAttribute('src');
const topLink = document.querySelector('.top');
const navigation = [...nav.querySelectorAll('a')].map(link => ({
  link, section: document.querySelector(link.hash)
}));

// Load frames on demand. Fast jumps skip intermediate requests.
const frameCount = 300;
let wanted = still;
let loading = false;
function paintPortrait() {
  if (loading || portrait.getAttribute('src') === wanted) return;
  const next = new Image();
  const url = wanted;
  loading = true;
  next.onload = () => {
    loading = false;
    portrait.src = wanted === still ? still : url;
    if (wanted !== url) paintPortrait();
  };
  next.onerror = () => { loading = false; };
  next.src = url;
}
function updatePage() {
  scheduled = false;
  const scroll = Math.max(0, window.scrollY);
  const range = Math.max(1, document.documentElement.scrollHeight - document.documentElement.clientHeight);
  const progress = Math.min(1, scroll / range);
  const frame = 1 + Math.round(progress * (frameCount - 1));
  wanted = reducedMotion.matches || navigator.connection?.saveData
    ? still : 'Photos/ezgif-frame-' + String(frame).padStart(3, '0') + '.jpg';
  paintPortrait();

  // Only the move from the hero into the background uses hero-relative progress.
  const exit = Math.min(1, scroll / hero.offsetHeight);
  const blend = reducedMotion.matches ? Number(exit > .4) : exit * exit * (3 - 2 * exit);
  const height = stage.offsetHeight;
  const available = backdrop.clientHeight;
  const scale = Math.min(2.4, available / height);
  stage.style.setProperty('--blend', blend);
  stage.style.setProperty('--drop', (available - height) / 2 * blend + 'px');
  stage.style.setProperty('--zoom', 1 + (scale - 1) * blend);
  topLink.hidden = scroll < window.innerHeight || scroll >= range - 100;
  const active = navigation.filter(item => item.section.getBoundingClientRect().top <= 130).pop();
  if (active && !active.link.hasAttribute('aria-current')) {
    nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
    active.link.setAttribute('aria-current', 'location');
  }
}
let scheduled = false;
function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updatePage);
}
window.addEventListener('scroll', scheduleUpdate, {passive:true});
window.addEventListener('resize', scheduleUpdate);
// Filtering projects and expanding coursework both change the scroll range.
new ResizeObserver(scheduleUpdate).observe(document.body);
reducedMotion.addEventListener('change', scheduleUpdate);
updatePage();

const reveals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('reveal');
    reveals.unobserve(entry.target);
  }
});
document.querySelectorAll('.project, .split, .service-grid').forEach(item => reveals.observe(item));
