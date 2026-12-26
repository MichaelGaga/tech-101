// Runs a practice lesson: shows a step, waits for the learner to really do it, and helps when something goes astray.
const Tour = (() => {
  const q = s => Desk.q(s), W = a => Desk.win(a), CHEER = ['That\u2019s it', 'Just like that', 'Well done', 'Easy'];
  let T, steps, i, stop = () => {}, id, state = 'idle';   // idle, step, fix, good, end
  const btn = (x, label, cls = '') => `<button class="btn ${cls}" id="${x}">${label}</button>`;
  function coach(count, title, text, acts) { q('#c-count').textContent = count; q('#c-title').textContent = tr(title); q('#c-text').textContent = tr(text); q('#c-acts').innerHTML = acts; }
  const pips = done => { q('#c-pips').innerHTML = steps.map((_, n) => `<i class="${n < i || done ? 'did' : n === i ? 'now' : ''}"></i>`).join(''); };
  // A window pushed half off the edge slides back into view, so the part we point at can always be reached.
  function reach(w) { if (!w || w.min || w.max || w.snap) return; const sp = q('#space'); w.x = Math.max(6, Math.min(sp.clientWidth - w.w - 14, w.x)); w.y = Math.max(4, Math.min(sp.clientHeight - w.h - 14, w.y)); Desk.place(w); }
  // Another window is lying over the thing we point at? Then point at how to get to it first.
  function under(t) {
    const w = t && t.closest('.win'); if (!t || !w && !t.matches('.dicon')) return null; const r = t.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60)), x = h && h.closest('.win');
    return !x || x === w ? null : w ? { el: q(`#taskbar [data-app="${w.dataset.app}"]`), tip: 'Click this window' } : { el: x.querySelector('.t-min'), tip: 'Press the flat line' };
  }
  const show = s => { if (!s.at) return Desk.point(null); const get = () => { const t = s.at(), u = under(t); return u ? u.el : t; }; Desk.point(get, () => { const u = under(s.at()); return u ? u.tip : typeof s.tip === 'function' ? s.tip() : s.tip || ''; }); };
  function draw() {
    Desk.menu(false); const s = steps[i]; if (!s) return end(); state = 'step'; store.set('tour-' + id, i); pips(); Desk.capture = null; if (!s.enter || !/layer|play|board/.test(s.enter)) Desk.layer(null);
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.coach')) document.activeElement.blur();
    if (!s.next && s.skip && s.skip()) return good(s, true); if (broken(s)) return; if (s.enter) s.enter(); if (s.need) reach(W(s.need)); const at = s.at && s.at(); if (at && at.matches('.dicon')) Desk.uncover();
    const count = tr('Step {0} of {1}', i + 1, steps.length);
    if (s.hint) { coach(count, s.t, tr('On your own this time.'), btn('c-hint', ICON.eye + ' ' + tr('Give me a hint'))); Desk.point(null); Voice.say(s.t); q('#c-hint').onclick = () => { q('#c-text').textContent = tr(s.p); show(s); Voice.say(s.p); }; return; }
    coach(count, s.t, s.p, s.next ? btn('c-next', tr(s.next) + ' ' + ICON.next, 'go') : s.find ? btn('c-show', ICON.eye + ' ' + tr('Point to it')) : s.show ? btn('c-show', ICON.eye + ' ' + tr('Show me')) : ''); Voice.say(s.t, s.p);
    if (s.find) { Desk.point(null); q('#c-show').onclick = () => Desk.point(() => q(s.find === '.space' ? '#findspot' : s.find) || q(s.find), tr('Here')); Desk.capture = t => found(s, t); return; }
    show(s); if (s.next) q('#c-next').onclick = () => { i++; draw(); }; else if (s.show) q('#c-show').onclick = () => Desk.ghost(s.show);
  }
  function found(s, t) {
    if (t.closest(s.find) && !(s.not && t.closest(s.not)) && !(s.loose && T.labels.slice(0, 4).some(l => t.closest(l[0])))) { Desk.capture = null; good(s); if (s.then) s.then(); return; }
    const l = T.labels.find(x => t.closest(x[0])); if (l) { q('#c-text').textContent = tr(l[1]) + ' ' + tr('Keep looking.'); Voice.say(l[1], 'Keep looking.'); }
  }
  // If the window this step needs has been closed or tucked away, say so kindly and offer to put it back.
  function broken(s) {
    const w = s.need && W(s.need); if (!s.need || (w && !w.min)) return false; state = 'fix'; Desk.point(null); const n = Desk.name(s.need);
    coach(tr('Step {0} of {1}', i + 1, steps.length), w ? tr('{0} is tucked away', n) : tr('{0} got closed', n), FIX, btn('c-fix', tr('Put it back'), 'go')); Voice.say(FIX);
    q('#c-fix').onclick = async () => { const x = W(s.need), me = i; if (x && x.min) Desk.unmin(x); else { await Desk.open(s.need); if (i === me && (T.setup || T.again) && !(steps[i].enter && T.setup)) for (const p of steps.slice(0, i)) if ((p.need || p.app) === s.need && p.make) await p.make(); } if (Desk.root && state === 'fix') draw(); }; return true;
  }
  function good(s, quiet) {
    state = 'good'; Desk.point(null); Desk.capture = null; q('#c-pips').children[i].className = 'did'; store.set('tour-' + id, i + 1 < steps.length ? i + 1 : i);
    coach(quiet ? tr('Already done') : tr('You did it'), quiet ? s.t : CHEER[i % 4], s.good || '', btn('c-next', (i === steps.length - 1 ? tr('Finish') : tr('Next')) + ' ' + ICON.next, 'go'));
    const c = q('.coach'); c.classList.remove('yay'); void c.offsetWidth; c.classList.add('yay'); Voice.say(s.good); q('#c-next').onclick = () => { i++; draw(); };
  }
  function hear(e) {
    if (!Desk.root || !steps || state !== 'step' && state !== 'fix') return; const s = steps[i]; if (!s) return;
    if (e.type === 'restarted' && !(s.done && s.done(e))) return draw();   // they restarted it: the desk is empty, so set this step out again
    if (state === 'fix') { const w = W(s.need); if (w && !w.min && (e.type === 'open' || e.type === 'unmin')) setTimeout(() => state === 'fix' && draw(), 0); return; }
    if (s.done && s.done(e)) return good(s); const n = s.nudge && s.nudge(e, s.msg); if (n) { q('#c-text').textContent = tr(n); Voice.say(n); return; }
    if (s.need && (e.type === 'close' || e.type === 'min')) broken(s);
  }
  function end() {
    Desk.menu(false); state = 'end'; Desk.point(null); Desk.layer(null); store.set('tour-' + id, 0); store.done(id); pips(true); const n = nextUp();
    coach(tr('Finished'), T.end[0], T.end[1], (n ? btn('c-go', `${tr('Next: {0}', n.title.split(':')[0])} ${ICON.next}`, 'go') : '') + btn('c-free', tr('Play on my own'))); Voice.say(...T.end);
    q('#c-free').onclick = free; if (n) q('#c-go').onclick = () => n.tour ? begin(n.id) : Desk.leave(() => play(n));
  }
  function free() {
    steps = null; state = 'idle'; id = 'free'; Desk.point(null); Desk.layer(null); Desk.capture = null; q('#c-pips').innerHTML = '';
    coach(tr('On your own'), 'Nothing here can break', 'Open things, move them about, close them all. Try both layouts.', `<div class="seg" role="group" aria-label="${tr('Layout')}">${['win', 'mac'].map(l => `<button data-l="${l}" aria-pressed="${Desk.look === l}">${l === 'win' ? tr('Windows way') : tr('Mac way')}</button>`).join('')}</div>`); Voice.stop();
    q('#c-acts .seg').onclick = e => { const l = e.target.dataset.l; if (!l) return; Desk.setLook(l); q('#c-acts').querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l)); };
  }
  async function begin(x) {
    id = x; T = TOURS[x]; steps = T.steps; i = Math.min(+store.get('tour-' + x) || 0, steps.length - 1); state = 'idle'; Desk.point(null); Desk.clear(); Desk.setLook(T.look || 'win');
    if (T.setup || i) { coach(tr('One moment'), i ? tr('Putting things back') : tr('Getting ready'), i ? tr('Setting things out where you left off.') : tr('Laying a few things out for you.'), ''); q('#c-pips').innerHTML = ''; }
    if (T.setup) await T.setup(); for (const s of steps.slice(0, i)) if (s.make && Desk.root && id === x) await s.make(); if (Desk.root && id === x) draw();
  }
  function start(x, code, after) { Desk.start({ helper: code, onLeave: after }); stop(); stop = Desk.on(hear); x === 'free' ? free() : begin(x); }
  return { start, begin, get step() { return i; }, get state() { return state; }, get id() { return id; }, get now() { return steps && steps[i]; } };
})();
const FIX = 'No harm done. This step needs it, so put it back when you are ready.';
