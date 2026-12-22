const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, live = root.classList.contains('live');

// header, mobile menu, call bar
const top = $('.top'), bar = $('.bar'), build = $('#build'), dz = $('.dz');
const onScroll = () => { const y = scrollY, end = build && live ? build.offsetHeight - 90 : build ? innerHeight * 0.8 : 0; top.classList.toggle('solid', build ? y > end : true); bar?.classList.toggle('on', y > (build && live ? build.offsetHeight - innerHeight * 0.5 : 420)); };
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
const sheet = $('.sheet'); $('.menu')?.addEventListener('click', () => sheet.showModal()); sheet?.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a,.x')) sheet.close(); });

// arriving from another page with a #section link: land on it at once, even though the scroll story above is long
if (location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)), jump = () => el?.scrollIntoView({ behavior: 'instant' }); jump(); addEventListener('load', jump, { once: true }); }

// first visit: the deck goes down, then lifts. Any key, tap, wheel or the button skips it.
const introDone = new Promise((done) => { if (!root.classList.contains('intro')) return done(); let over = false;
  const end = () => { if (over) return; over = true; root.classList.remove('intro', 'in-skip'); for (const n of evs) removeEventListener(n, skip); done(); }, skip = () => { root.classList.add('in-skip'); setTimeout(end, 250); }, evs = ['keydown', 'wheel', 'touchmove', 'pointerdown'];
  evs.forEach((n) => addEventListener(n, skip, { passive: true })); $('.in-x').addEventListener('click', skip); $('.opening').addEventListener('animationend', (e) => { if (e.animationName === 'in-gone') end(); }); setTimeout(end, 6000); });

// page headers: play the build once, then keep the water moving
const LOOP = 3.4; $$('[data-clip]').forEach((ov) => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const sec = ov.closest('.over'), btn = $('.still', sec), v = document.createElement('video');
  const finished = () => { $$('source,img', ov).forEach((s) => { for (const k of ['srcset', 'src']) if (s.hasAttribute(k)) s.setAttribute(k, s.getAttribute(k).replaceAll(/-a-(t|1280|1920)\./g, '-b-$1.')); }); v.remove(); btn.hidden = true; };
  if (navigator.connection?.saveData) return finished();
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto', tabIndex: -1 }); v.setAttribute('aria-hidden', 'true'); const s = matchMedia('(max-width:700px)').matches ? 't' : 'w';
  let paused = false, seen = true; const play = () => { if (!paused && seen) v.play().catch((e) => { if (e.name === 'NotAllowedError') finished(); }); };
  v.addEventListener('playing', () => { v.classList.add('on'); btn.hidden = false; }, { once: true }); v.addEventListener('ended', () => { v.currentTime = LOOP; play(); });
  btn.addEventListener('click', () => { paused = !paused; btn.textContent = paused ? 'Play the water' : 'Pause the water'; paused ? v.pause() : play(); });
  const start = () => setTimeout(() => {
    for (const [c, t] of [['av1', s === 'w' ? 'av01.0.08M.08' : 'av01.0.05M.08'], ['h264', s === 'w' ? 'avc1.640028' : 'avc1.64001f']]) { const o = document.createElement('source'); o.src = `${ov.dataset.clip}-${s}-${c}.mp4`; o.type = `video/mp4; codecs="${t}"`; o.addEventListener('error', () => { if (c === 'h264') finished(); }); v.append(o); }
    ov.append(v); new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? play() : v.pause(); }).observe(sec); }, 250); // after first paint, so the words and photo come first
  document.readyState === 'complete' ? start() : addEventListener('load', start, { once: true });
});

// photo viewer
const lb = $('.lb'); if (lb) { $$('.wall button').forEach((b) => b.addEventListener('click', () => { const i = $('img', b); $('img', lb).src = b.dataset.full; $('img', lb).alt = i.alt; $('p', lb).textContent = i.alt; lb.showModal(); })); lb.addEventListener('click', (e) => { if (!e.target.closest('img')) lb.close(); }); }

// ---------- 3D scene, shared by the build story and the designer ----------
let dock = null, where = 'build', user = null, visible = { build: false, view: false };
const clamp = (v) => Math.min(1, Math.max(0, v)), view = $('.dz .view'), scene = $('.scene');
let p = 0, target = 0, mx = 0, my = 0, tmx = 0, tmy = 0, stage = -2, sunT = 0.8;
const lis = $$('.stages li'), clock = $('.clock'), ends = [0.205, 0.375, 0.555, 0.735, 0.925, 2];
function paint() {
  if (!build || !live) return; const r = build.getBoundingClientRect(); target = clamp(-r.top / (r.height - innerHeight));
}
function ui() {
  const h = 1 - clamp(p / 0.045); root.style.setProperty('--hero', h.toFixed(3)); root.style.setProperty('--p', p.toFixed(4)); $('.hero').inert = h < 0.1;
  const s = p < 0.055 ? -1 : ends.findIndex((e) => p < e); if (s !== stage) { stage = s; lis.forEach((l, i) => l.classList.toggle('on', i === s)); }
  const m = Math.round((410 + p * 770) / 5) * 5, H = Math.floor(m / 60); clock.textContent = `${((H + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'a.m.' : 'p.m.'}`;
}
function place(w) { if (!dock || where === w) return; where = w; const c = dock.renderer.domElement; if (w === 'view') { view.append(c); dock.orbit.on = true; dock.build(user); fit(); } else { scene.append(c); dock.orbit.on = false; dock.build(dock.DEFAULT); fit(); } }
function fit() { if (!dock) return; const b = (where === 'view' ? view : scene).getBoundingClientRect(); dock.resize(b.width, b.height); }
let lastT = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
  if (live && build && visible.build) { p += (target - p) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - p) < 1e-4) p = target; ui(); }
  if (!dock || document.hidden) return; mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
  if (visible.view && !visible.build) { place('view'); dock.frame(dt, { build: 1, day: sunT }); }
  else if (visible.build) { place('build'); dock.frame(dt, { build: p, day: p, mx, my }); }
}
if (build || view) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { visible[e.target === build ? 'build' : 'view'] = e.isIntersecting; if (e.isIntersecting) start(); }), { rootMargin: '0px' });
  if (build && live) io.observe(build); if (view) io.observe(view);
  addEventListener('scroll', paint, { passive: true }); paint(); p = target;
  if (live && build) ui();
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
  new ResizeObserver(fit).observe(scene || view); if (view && scene) new ResizeObserver(fit).observe(view); requestAnimationFrame(loop);
}
let started = false;
function start() {
  if (started || !root.classList.contains('gl')) return; started = true;
  const go = async () => { try {
    const m = await import('./dock3d.js'); const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); (scene || view).append(c);
    const d = await m.createDock(c, { mobile: innerWidth < 760 }); d.DEFAULT = m.DEFAULT; dock = d; if (!scene || !live) { where = ''; } fit(); if (live && scene) dock.frame(0.016, { build: p, day: p }); requestAnimationFrame(() => c.classList.add('on')); root.dataset.scene = 'ready';
  } catch (e) { console.warn('3D scene unavailable, showing the still image instead.', e); root.dataset.scene = 'off'; } };
  // Start on the first sign of life, or a few seconds after load. The files are fetched ahead of time, so nothing waits on the network.
  let went = false; const once = () => { if (!went) { went = true; introDone.then(go); } };
  if (scrollY > 0) return once();
  for (const n of ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll']) addEventListener(n, once, { once: true, passive: true });
  const loaded = () => { setTimeout(once, 3500); (window.requestIdleCallback || setTimeout)(() => ['js/dock3d.js', 'tex/wood.webp', 'tex/pile.webp', 'tex/trees.webp'].forEach((f) => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL('../' + f, import.meta.url).href; document.head.append(l); })); };
  document.readyState === 'complete' ? loaded() : addEventListener('load', loaded);
}

// ---------- designer ----------
const PLAT = { none: 0, small: 192, large: 384 }, PNAME = { none: 'no platform', small: '12 x 16 ft platform', large: '16 x 24 ft platform' }, OFW = { 'Santa Fe Lake': 1 };
const cform = $('#designer');
if (cform) {
  const read = () => { const f = new FormData(cform); return { length: +f.get('length'), width: +f.get('width'), platform: f.get('platform'), slip: f.get('slip'), lift: f.get('slip') !== 'none' && f.get('lift') === 'yes', deck: f.get('deck'), roof: f.get('roof'), rail: f.get('rail') === 'yes', lake: f.get('lake') }; };
  // Keep in step with area() in dock3d.js
  const area = (c) => { let a = c.length * c.width + PLAT[c.platform]; if (c.slip === 'covered') a += (c.width + 16.6) * 33; else if (c.slip === 'open') a += c.width * 28 + 48 + 96; return Math.round(a); };
  const upd = () => {
    const c = read(), a = area(c), shown = Math.round(a / 10) * 10, lim = OFW[c.lake] ? 500 : 1000; user = c; $('#len-o').textContent = c.length + ' ft'; $('#area').textContent = 'About ' + shown.toLocaleString('en-US') + ' sq ft';
    $('#f-lift').hidden = c.slip === 'none'; $('#f-roof').hidden = c.slip !== 'covered';
    $('#permit').textContent = OFW[c.lake]
      ? (a <= lim ? `Santa Fe Lake is an Outstanding Florida Water, so the state permit exemption stops at 500 sq ft. This design is under it.` : `Santa Fe Lake is an Outstanding Florida Water, so the state permit exemption stops at 500 sq ft. This design is over it, so plan on a state permit.`)
      : (a <= 500 ? 'Small enough for the state permit exemption on most Florida waters.' : a <= lim ? 'Under the 1,000 sq ft state exemption for most waters. The limit is 500 if yours is an Outstanding Florida Water.' : 'Over the 1,000 sq ft state exemption, so plan on a state permit.');
    const txt = `Hi Daniel, I designed a dock on your website.\nWater: ${c.lake}\nWalkway: ${c.length} ft long, ${c.width} ft wide\nPlatform: ${PNAME[c.platform]}\nBoat slip: ${c.slip}${c.slip !== 'none' ? (c.lift ? ' with a lift' : ', no lift') : ''}${c.slip === 'covered' ? `\nRoof: ${c.roof}` : ''}\nDecking: ${c.deck === 'pine' ? 'treated pine' : 'composite'}\nHandrail: ${c.rail ? 'yes' : 'no'}\nAbout ${shown} sq ft over water\nCan I get a free estimate? My address is: `;
    $('#send-sms').href = `sms:${cform.dataset.tel}?&body=${encodeURIComponent(txt)}`; $('#send-mail').href = `mailto:${cform.dataset.mail}?subject=${encodeURIComponent('Dock estimate request')}&body=${encodeURIComponent(txt)}`;
    if (dock && where === 'view') dock.build(c);
  };
  cform.addEventListener('input', upd); cform.addEventListener('submit', (e) => e.preventDefault()); upd();
  $('#sun').addEventListener('input', (e) => { sunT = +e.target.value / 100; });
  let drag = null; view.addEventListener('pointerdown', (e) => { if (e.target.closest('input,label')) return; drag = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', (e) => { if (!drag || !dock) return; dock.orbit.tth -= (e.clientX - drag[0]) * 0.006; dock.orbit.tph = Math.min(0.95, Math.max(0.05, dock.orbit.tph + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; });
  for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => (drag = null));
  view.addEventListener('keydown', (e) => { if (!dock || e.target !== view) return; const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (!k) return; e.preventDefault(); dock.orbit.tth += k[0]; dock.orbit.tph = Math.min(0.95, Math.max(0.05, dock.orbit.tph + k[1])); });
}

// ---------- estimate form ----------
$$('form.f').forEach((f) => {
  const st = $('[role=status]', f), btn = $('button[type=submit]', f), need = $$('[required]', f);
  const bad = (i) => { const v = i.value.trim(), msg = !v ? i.dataset.msg : i.type === 'tel' && v.replace(/\D/g, '').length < 10 ? 'Enter a phone number with area code.' : ''; const e = $('#' + i.id + '-e'); e.textContent = msg; i.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !!msg; };
  need.forEach((i) => i.addEventListener('blur', () => i.value && bad(i)));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = need.filter(bad); if (b.length) { b[0].focus(); return; } if (f.website.value) return;
    const d = Object.fromEntries(new FormData(f)); delete d.website;
    const body = `Name: ${d.name}\nPhone: ${d.phone}\nProject: ${d.project}\nWhere: ${d.where || 'not given'}\n\n${d.message || ''}`;
    if (f.dataset.endpoint) { btn.setAttribute('aria-busy', 'true'); st.textContent = 'Sending...'; try { const r = await fetch(f.dataset.endpoint, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw 0; st.textContent = `Thanks, ${d.name}. Your request is in. Daniel will be in touch at ${d.phone}.`; f.reset(); } catch { st.textContent = 'That didn’t go through. Please call or text (904) 536-1493 instead.'; } btn.removeAttribute('aria-busy'); return; }
    location.href = `mailto:${f.dataset.mail}?subject=${encodeURIComponent('Estimate request: ' + d.project)}&body=${encodeURIComponent(body)}`; st.textContent = 'Your email app should open with everything filled in. Press send there to finish. If nothing opened, call or text (904) 536-1493.';
  });
});
