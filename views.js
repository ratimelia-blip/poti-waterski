/* One screen at a time on the main page: #home (hero only), #book, #mine, #passes, #reviews, #visit.
   Every screen has its own address, so the phone's Back button works. */
(() => {
const root = document.documentElement;
const MAP = { '': 'home', home: 'home', book: 'book', bookingForm: 'book', mine: 'mine', passes: 'passes', reviews: 'reviews', visit: 'visit', weather: 'visit' };
const SEC = { mine: '#mine', passes: '#passesSec', reviews: '#reviews' };   // screens that exist only when they have content
const header = document.querySelector('header.top'), btn = header && header.querySelector('.nav-btn');

function show(v) {
  if (root.dataset.view !== v) window.scrollTo(0, 0);
  root.dataset.view = v; root.classList.toggle('gate', v === 'home');
  document.querySelectorAll('.top-nav a[data-v]').forEach(a => a.toggleAttribute('aria-current', a.dataset.v === v));
  if (header) { header.classList.remove('nav-open'); btn && btn.setAttribute('aria-expanded', 'false'); }
}
function fromHash() {
  const h = location.hash.slice(1);
  if (h in MAP) show(MAP[h]);
  else if (!h.includes('=')) show('home');   // sign-in links carry tokens in the hash: keep the current screen for those
}
window.addEventListener('hashchange', fromHash);
if (location.hash.slice(1) in MAP) fromHash();

// menu links to screens without content are hidden; an empty screen sends the visitor home
const sync = () => Object.entries(SEC).forEach(([v, sel]) => {
  const s = document.querySelector(sel); if (!s) return;
  document.querySelectorAll(`a[data-v="${v}"]`).forEach(a => { if (v !== 'mine') a.hidden = s.hidden; });
});
Object.values(SEC).forEach(sel => { const s = document.querySelector(sel); if (s) new MutationObserver(sync).observe(s, { attributes: true, attributeFilter: ['hidden'] }); });
sync();
setTimeout(() => { const sel = SEC[root.dataset.view], s = sel && document.querySelector(sel); if (s && s.hidden) location.hash = '#home'; }, 4000);

// phone menu
btn && btn.addEventListener('click', () => { const o = header.classList.toggle('nav-open'); btn.setAttribute('aria-expanded', String(o)); });
document.addEventListener('click', e => { if (header && header.classList.contains('nav-open') && !header.contains(e.target)) header.classList.remove('nav-open'); });
})();
