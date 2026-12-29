// Stuck? After half a minute on the same thing, offers a short film of somebody doing just that bit.
// The films are made by tools/make_clips.py. CLIPS (clips/marks.js) says where each part of each step begins and ends.
const STUCK = 'Stuck? I can show you how in a short video.';
const Hint = (() => {
  // Which part of an ideas screen the learner has got to. make_clips.py films the parts in the same order, and pressing Next comes last.
  const n = o => Object.values(o || {}).filter(Boolean).length, quiz = s => 2 * s.i, LAST = 99;
  const PART = {
    room: s => n(s.found) >= 3 ? LAST : 0, three: s => s.seen ? LAST : s.n, order: s => s.pick.length, check: s => quiz(s) + (s.ans[s.i] !== undefined ? 1 : 0), sort: s => quiz(s) + (s.got !== null ? 1 : 0), you: s => n(s.used) ? LAST : 0,
    same: s => s.ok ? LAST : 0, parts: s => n(s.seen) >= 5 ? LAST : 0, fix: s => s.i, desk: s => s.ok ? LAST : s.full ? 1 : 0, lights: s => s.n, robot: s => 2 * s.bug + (s.phase === 'broke' ? 1 : 0), layers4: s => n(s.seen) === 4 ? LAST : 0,
    tools: s => n(s.seen) >= 4 ? LAST : 0, house: s => s.tried.cable ? s.tried.box ? LAST : 1 : 0, journey: s => s.n, seven: s => s.n, signs: s => Math.max(0, [0, 1, 2, LAST].find(k => !s.hit[k])), pass: s => s.got !== undefined ? LAST : 0
  };
  // Things a learner may need to see or press. The offer never sits on the first kind, and keeps off the second if it can.
  const NEED = '.cue, #ring:not([hidden]), #bubble:not([hidden]), #startmenu:not([hidden]), #ctx:not([hidden]), .ask, .star, .balloon:not(.gone), .gift, .apple, .basket, .flower, .minimenu:not([hidden]), .phone, #v3-pic, .v3facts .btn', ALSO = '.win.front, .kbd, .why, .say3, #fact, .partfact, .dial, .dicon, .opts, .bins, .shelf';
  let at = null, key = '', spent = 0, last = 0, card = null, film = null, back = null, no = '';
  const q = s => document.querySelector(s), here = () => Desk.root || document.body;

  // Where the learner is: the film, the step in it, the part of that step, and what counts as getting on.
  function where() {
    const app = (step, title) => ({ id: 'app', step, title });
    if (View3D.on) return app('view', q('#v3-name').textContent);
    if (Desk.root) {
      if (Tour.state === 'fix') return app('fix', q('#c-title').textContent); if (Tour.state === 'end') return app('end', q('#c-title').textContent); if (Tour.id === 'free') return app('free', q('#c-title').textContent);
      if (!/step|good/.test(Tour.state)) return null; const f = document.activeElement, t = q('#layer .tally');
      return { id: Tour.id, step: Tour.step, part: Tour.state === 'good' ? 1 : 0, whole: Tour.state === 'step', title: tr(Tour.now.t), text: Tour.state === 'step' ? tr(Tour.now.p) : '', done: `${t ? t.textContent : ''}|${f && /TEXTAREA|INPUT/.test(f.tagName) ? f.value.length : ''}` };
    }
    const m = /^#lesson-(i\d+)$/.exec(location.hash); if (m && Lesson.step && Lesson.state) { const s = Lesson.state; return { id: m[1], step: Lesson.at, part: PART[Lesson.step.kind](s), title: q('#l-title').textContent, done: `${n(s.found)},${n(s.seen)},${n(s.used)},${n(s.hit)},${(s.on || s.pick || []).length}` }; }
    if (/^#done-/.test(location.hash)) return app('done', q('#main h1').textContent); const v = /^#?(lessons|practice|home)?/.exec(location.hash)[1] || (q('#h-next') ? 'home' : ''); return v && !/helpers/.test(location.hash) ? app(v, q('#main h1').textContent) : null;
  }
  // The seconds to play, or nothing when there is no film of it.
  function clip(w) {
    const c = typeof CLIPS === 'object' && w && (CLIPS[Lang.code] || {})[w.id], m = c && c[w.step]; if (!m) return null; const parts = m.length - 1, k = w.part === undefined ? 0 : Math.min(w.part, parts - 1);
    const to = w.whole ? parts : k + 1;   // the last part ends with Next going down, just before the screen changes
    return { src: `clips/${Lang.code}/${w.id}.webm`, from: m[w.whole ? 0 : k], to: m[to] - (to === parts && w.id !== 'app' ? .95 : .08) };
  }
  // Time stands still while they are doing something else: a break, a 3D picture opening, the app out of sight, or the voice still reading.
  const busy = () => film || document.hidden || Voice.talking || (q('#veil') && !q('#veil').hidden) || (q('#boot') && !q('#boot').hidden) || (q('#langmenu') && !q('#langmenu').hidden);

  function tick() {
    const now = Date.now(), gone = Math.min(1000, now - last); last = now; if (film && !film.isConnected) film = null; if (card && !card.isConnected) card = null;
    at = where(); const k = at ? [Lang.code, at.id, at.step, at.part, at.done].join('/') : ''; if (k !== key) { key = k; spent = 0; hush(); if (no !== place()) no = ''; }   // No thanks lasts as long as they stay on that step
    if (!at || busy() || no === place()) return; spent += gone; if (card) return settle(); if (spent >= Hint.after && clip(at)) offer();
  }
  const place = () => at ? `${at.id}/${at.step}/${at.part}` : '';
  const hush = () => { if (card) card.remove(); card = null; };
  function offer() {
    hush(); card = document.createElement('div'); card.id = 'stuck'; card.setAttribute('role', 'status'); card.innerHTML = `<span class="reel">${ICON.play}</span><p>${tr(STUCK)}</p><div><button class="btn go" id="st-yes">${tr('Watch the video')}</button><button class="btn plain" id="st-no">${tr('No thanks')}</button></div>`;
    here().append(card); card.onpointerdown = e => e.preventDefault(); card.dataset.at = ''; settle(); $('#st-yes').onclick = play; $('#st-no').onclick = () => { no = place(); hush(); }; Voice.aside(STUCK);
  }
  // Picks the corner that covers least, and moves only when something the learner needs turns up underneath.
  function settle() {
    const box = (Desk.root ? q('#practice .pc') : document.documentElement).getBoundingClientRect(), bar = Desk.root ? (q('#taskbar').offsetHeight || 0) : (q('.lfoot') ? q('.lfoot').offsetHeight : 0), top = Desk.root ? box.top : 0, w = card.offsetWidth, h = card.offsetHeight, g = 14, W = innerWidth, H = innerHeight;
    const over = (x, y, s, near) => [...document.querySelectorAll(s)].filter(e => !card.contains(e)).reduce((t, e) => { const r = e.getBoundingClientRect(); return t + Math.max(0, Math.min(x + w, r.right + near) - Math.max(x, r.left - near)) * Math.max(0, Math.min(y + h, r.bottom + near) - Math.max(y, r.top - near)); }, 0);
    const low = H - bar - h - g - (Desk.look === 'mac' && Desk.root ? 14 : 0), high = top + g, mid = (W - w) / 2, right = W - w - g, half = (low + high) / 2, spots = { br: [right, low], bc: [mid, low], bl: [g, low], tr: [right, high], tc: [mid, high], tl: [g, high], mr: [right, half], ml: [g, half] };
    if (card.dataset.at && !over(...spots[card.dataset.at], NEED, 0)) return put(spots[card.dataset.at]);
    const best = Object.keys(spots).map((k, i) => [k, over(...spots[k], NEED, 8) * 50 + over(...spots[k], ALSO, 0) + i]).sort((a, b) => a[1] - b[1])[0][0]; card.dataset.at = best; put(spots[best]);
  }
  const put = ([x, y]) => { card.style.left = Math.max(8, x) + 'px'; card.style.top = Math.max(8, y) + 'px'; };

  function play() {
    const w = at = where(), c = clip(w); hush(); if (!c) return; Voice.stop(); back = document.activeElement; const x = film = document.createElement('div'); x.id = 'film';
    x.innerHTML = `<div class="filmcard" role="dialog" aria-modal="true" aria-labelledby="fi-t"><h2 id="fi-t">${w.title}</h2>${w.text ? `<p>${w.text}</p>` : ''}<video muted playsinline preload="auto" aria-label="${tr('A short video of this step')}"></video><div class="time"><i></i></div><div class="row"><button class="btn go big" id="fi-go">${tr('Now I\u2019ll try')}</button><button class="btn big" id="fi-again">${ICON.restart} ${tr('Watch it again')}</button></div></div>`;
    here().append(x); const v = $('video', x), bar = $('.time i', x), go = $('#fi-go'); to = c.to; v.muted = true;
    const start = () => { x.classList.remove('over'); v.currentTime = c.from + .02; v.play().catch(() => {}); }, run = () => { if (film !== x) return; const t = v.currentTime; bar.style.width = Math.max(0, Math.min(100, (t - c.from) / (to - c.from) * 100)) + '%'; if ((t >= to || v.ended) && !v.seeking) { v.pause(); x.classList.add('over'); } requestAnimationFrame(run); };
    v.onloadedmetadata = () => { start(); run(); }; v.onerror = () => { if (film === x) close(); no = place(); };
    if (Host.local) v.src = c.src; else fetch(c.src).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); }, () => { v.src = c.src; });
    go.onclick = close; $('#fi-again').onclick = start; x.onpointerdown = e => { if (e.target === x) close(); e.stopPropagation(); }; go.focus({ preventScroll: true });
    x.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') return close(); if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === go ? $('#fi-again') : go).focus(); } };
  }
  function close() { if (!film) return; const v = $('video', film); v.pause(); if (/^blob:/.test(v.src)) URL.revokeObjectURL(v.src); film.remove(); film = null; spent = 0; if (back && back.isConnected) back.focus({ preventScroll: true }); }
  return { after: 30000, start() { last = Date.now(); setInterval(tick, 400); }, close() { hush(); close(); }, play, where, clip, get on() { return !!film; }, get asking() { return !!card; }, get spent() { return spent; } };
})();
