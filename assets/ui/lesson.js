// Runs an ideas lesson: one screen at a time, each with one thing to do.
const Lesson = (() => {
  let id, L, at, st;
  const cap = t => t.replace(/^(The|A) /, '').replace(/^./, c => c.toUpperCase());
  const total = l => l.steps.length;
  function open(x) { if (id !== x) { id = x; st = []; at = Math.min(+store.get('at-' + x) || 0, total(IDEAS[x]) - 1); } L = IDEAS[id]; draw(); }
  function draw() {
    const step = L.steps[at], s = st[at] = st[at] || {}; store.set('at-' + id, at);
    main.innerHTML = `<section class="lessonview"><header class="wrap lhead"><a class="btn plain" href="#home">${ICON.cross} ${tr('Stop here')}</a><ol>${L.steps.map((x, k) => `<li class="${k < at ? 'did' : k === at ? 'now' : ''}"><i></i><span>${x.name}</span></li>`).join('')}</ol></header>
      <div class="wrap ltitle"><h1 id="l-title">${step.title || ''}</h1><p id="l-lead">${step.lead || ''}</p></div><div id="stage" class="k-${step.kind}"></div>
      <footer class="lfoot"><div class="wrap"><button class="btn plain" id="l-back" ${at ? '' : 'hidden'}>${ICON.back} ${tr('Back')}</button><span id="l-hint" role="status"></span><button class="btn go big" id="l-next" disabled>${at === total(L) - 1 ? tr('Finish') : tr('Next')} ${ICON.next}</button></div></footer></section>`;
    $('#l-back').onclick = () => { at--; draw(); scrollTo(0, 0); }; $('#l-next').onclick = next; if (step.title) Voice.say(step.title, step.lead);
    KINDS[step.kind]($('#stage'), s, step); Cue.screen(step.kind);
  }
  function next() { if (at < total(L) - 1) { at++; draw(); return scrollTo(0, 0); } const x = id; id = null; store.set('at-' + x, 0); store.done(x); go('done-' + x); }
  const ready = (ok, hint = '') => { $('#l-next').disabled = !ok; $('#l-hint').textContent = hint; };
  const toNext = () => { const n = $('#l-next'); if (n && !n.disabled) n.focus({ preventScroll: true }); };
  const wrap = h => `<div class="wrap">${h}</div>`;
  const press = (node, f) => { node.onclick = f; node.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(e); } }; };
  const said = (y, h, p) => `<div class="verdict ${y ? 'y' : 'n'}" role="status"><b>${h}</b><p>${p}</p></div>`;

  const KINDS = {
    room(b, s, t) {
      s.found = s.found || {}; const F = t.facts, comps = Object.keys(F).filter(k => F[k][0]);
      b.innerHTML = `<div class="roomwrap"><div class="roomscroll">${room(true)}</div><div class="fact" id="fact" role="status"><div><b>${tr('Not sure? Guess.')}</b><p>${tr('There are no wrong taps. Start with something you own.')}</p></div></div></div>`;
      const turn = k => View3D.open(k, { name: F[k][1], fact: F[k][2], more: F[k][3], back: tr('Back to the room'), onclose: () => $('#thing-' + k).focus({ preventScroll: true }) });
      const paint = () => { const n = comps.filter(k => s.found[k]).length; Object.keys(s.found).forEach(k => { const g = $('#thing-' + k), y = F[k][0]; g.classList.add('did'); $('.mark', g).innerHTML = `<circle r="17" fill="${y ? C.mint : '#fff'}" stroke="${C.ink}" stroke-width="3"/><path d="${y ? 'M-7 0l5 6 9-11' : 'M-5 -5l10 10M5 -5l-10 10'}" fill="none" stroke="${C.ink}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`; }); ready(n >= 3, n === 6 ? tr('You found all six.') : n >= 3 ? tr('{0} of {1} found. Keep looking, or move on.', n, 6) : tr('{0} of {1} found', n, 6)); };
      $$('.thing', b).forEach(g => { const f = F[g.dataset.k]; g.setAttribute('aria-label', f[1]); press(g, () => { const k = g.dataset.k; if (s.last === k) return turn(k); s.last = k; s.found[k] = 1; paint(); $('#fact').innerHTML = `<div><b>${f[1]}: ${f[0] ? tr('yes') : tr('no')}</b><p>${f[2]}</p></div><button class="btn" id="f-turn">${ICON.eye} ${tr('Turn it round')}</button>`; $('#fact').className = 'fact ' + (f[0] ? 'y' : 'n'); $('#f-turn').onclick = () => turn(k); Voice.say(f[2]); }); }); s.last = ''; paint();
    },
    three(b, s, t) {
      s.dev = s.dev || 'microwave'; s.n = s.n || 0; const heads = [tr('Something goes in'), tr('It works it out'), tr('Something comes out')];
      const go = () => { const d = THREE[s.dev], n = s.n; b.innerHTML = wrap(`<div class="devs" role="group" aria-label="${tr('Pick one')}">${Object.keys(THREE).map(k => `<button data-k="${k}" aria-pressed="${k === s.dev}">${only(k)}<span>${cap(ROOM_FACTS[k][1])}</span></button>`).join('')}</div><div class="three">${heads.map((h, i) => `<div class="stage s${i} ${n > i ? 'on' : ''}"><h2>${h}</h2><p>${n > i ? d[i] : '\u2026'}</p></div>`).join('')}</div><div class="center">${n < 3 ? `<button class="btn big" id="run">${ICON.play} ${[tr('Start'), tr('Then what?'), tr('And then?')][n]}</button>` : `<p class="say3">${t.done}</p>`}</div>`);
        ready(s.seen, s.seen ? '' : tr('Watch one all the way through')); $$('.devs button', b).forEach(x => x.onclick = () => { s.dev = x.dataset.k; s.n = 0; go(); $(`.devs [data-k=${s.dev}]`).focus(); });
        const r = $('#run'); if (r) r.onclick = () => { s.n++; if (s.n === 3) s.seen = 1; go(); s.n === 3 ? Voice.say(d[2], t.done) : Voice.say(d[s.n - 1]); $('#run') ? $('#run').focus() : toNext(); }; }; go();
    },
    order(b, s, t) {
      s.pick = s.pick || []; const mix = t.parts.map((_, i) => i).sort((x, y) => (x * 7 + 3) % 5 - (y * 7 + 3) % 5);
      const go = msg => { const ok = s.pick.length === t.parts.length; b.innerHTML = wrap(`<div class="order ${t.pic ? '' : 'plainorder'}">${t.pic ? `<div class="sign">${SIGN(ok)}</div>` : ''}<div><ol class="slots">${t.slots.map((x, n) => `<li class="${s.pick[n] !== undefined ? 'full' : ''}">${s.pick[n] !== undefined ? t.parts[s.pick[n]] : x}</li>`).join('')}</ol><div class="opts">${mix.map(n => s.pick.includes(n) ? '' : `<button data-n="${n}">${t.parts[n]}</button>`).join('')}</div><p class="msg" role="status">${ok ? t.done : msg || ''}</p></div></div>`);
        ready(ok, ok ? '' : s.pick.length ? tr('And next?') : tr('Tap the one that happens first')); $$('.opts button', b).forEach(x => x.onclick = () => { const n = +x.dataset.n; if (n === s.pick.length) { s.pick.push(n); go(); if (s.pick.length === t.parts.length) { Voice.say(t.done); toNext(); } else $('.opts button', b).focus(); } else { go(tr(ORDER_NO)); Voice.say(ORDER_NO); } }); }; go();
    },
    check(b, s, t) {
      s.ans = s.ans || {}; s.i = s.i || 0;
      const go = () => { const c = t.qs[s.i], got = s.ans[s.i], did = got !== undefined, all = t.qs.every((_, k) => s.ans[k] !== undefined); $('#l-title').textContent = c.q; $('#l-lead').textContent = tr('Question {0} of {1}. Nobody is keeping score.', s.i + 1, t.qs.length);
        b.innerHTML = wrap(`<div class="checks"><div class="opts">${c.a.map((a, k) => `<button data-k="${k}" class="${!did ? '' : k === c.right ? 'right' : k === got ? 'other' : ''}" ${did ? 'disabled' : ''}>${a}</button>`).join('')}</div>${did ? `<div class="why" role="status"><h2>${got === c.right ? tr('Yes') : tr('Not quite, and it is a common guess')}</h2><p>${c.why}</p>${s.i === t.qs.length - 1 ? '' : `<button class="btn go" id="q-next">${tr('Next question')} ${ICON.next}</button>`}</div>` : ''}</div>`);
        ready(all, did ? '' : tr('Pick the one you think is right')); if (!did) Voice.say(c.q, ...c.a);
        $$('.opts button', b).forEach(x => x.onclick = () => { s.ans[s.i] = +x.dataset.k; go(); Voice.say(c.why); $('#q-next') ? $('#q-next').focus() : toNext(); }); const n = $('#q-next'); if (n) n.onclick = () => { s.i++; go(); }; }; go();
    },
    sort(b, s, t) {
      s.i = s.i || 0; s.got = s.got || null; const names = t.names || t.bins.map(x => x[1]);
      const go = () => { const all = s.i >= t.items.length, it = t.items[Math.min(s.i, t.items.length - 1)], did = s.got !== null, end = s.i === t.items.length - 1 && did;
        b.innerHTML = wrap(`<div class="sorter"><div class="qcard"><small>${tr('{0} of {1}', Math.min(s.i + 1, t.items.length), t.items.length)}</small><b>${it.q}</b></div><div class="bins" style="--n:${t.bins.length}">${t.bins.map((x, k) => `<button data-k="${k}" class="${!did ? '' : k === it.to ? 'right' : k === s.got ? 'other' : ''}" ${did ? 'disabled' : ''}>${PIC[x[0]]()}<span>${names[k]}${names[k] === x[1] || t.names && !x[2] ? '' : `<small>${x[1]}</small>`}</span></button>`).join('')}</div>${did ? `<div class="why" role="status"><h2>${s.got === it.to ? tr('Yes') : tr('I would say: {0}', names[it.to])}</h2><p>${it.why}</p>${end ? '' : `<button class="btn go" id="q-next">${tr('Next one')} ${ICON.next}</button>`}</div>` : ''}</div>`);
        ready(end || s.end, did ? '' : tr('Press one of the pictures')); if (end) s.end = 1; if (!did) Voice.say(...(s.i ? [] : [t.title, t.lead]), it.q);
        $$('.bins button', b).forEach(x => x.onclick = () => { s.got = +x.dataset.k; go(); Voice.say(it.why); $('#q-next') ? $('#q-next').focus() : toNext(); }); const n = $('#q-next'); if (n) n.onclick = () => { s.i++; s.got = null; go(); $('.bins button', b).focus(); }; }; go();
    },
    you(b, s) {
      s.used = s.used || {}; const list = /* tr */ ['Used a phone', 'Paid by tapping a card', 'Warmed something in a microwave', 'Watched TV', 'Been in a car', 'Used a cash machine or a self-checkout', 'Done a load of washing', 'Got in a lift'];
      const go = () => { const n = Object.values(s.used).filter(Boolean).length; b.innerHTML = wrap(`<div class="you"><div class="ticks">${list.map((x, i) => `<button data-i="${i}" aria-pressed="${!!s.used[i]}"><i>${ICON.tick}</i>${tr(x)}</button>`).join('')}</div><div class="tally"><b>${n}</b><p>${n === 0 ? tr('Your number goes here.') : n === 1 ? tr('You worked a computer this week and it went fine.') : tr('That is {0} different computers you worked this week, without a manual.', n)}</p></div></div>`); ready(true);
        $$('.ticks button', b).forEach(x => x.onclick = () => { s.used[x.dataset.i] = !s.used[x.dataset.i]; go(); $(`.ticks [data-i="${x.dataset.i}"]`).focus(); }); }; go();
    },
    same(b, s, t) {
      s.pick = s.pick || ['phone']; const go = () => { b.innerHTML = wrap(`<div class="devs" role="group" aria-label="${tr('Pick machines')}">${Object.keys(t.machines).map(k => `<button data-k="${k}" aria-pressed="${s.pick.includes(k)}">${PIC[k]()}<span>${cap(t.machines[k][0])}</span></button>`).join('')}</div><div class="samegrid" style="--n:${s.pick.length}"><div class="sg head"></div>${s.pick.map(k => `<div class="sg head">${t.machines[k][0]}</div>`).join('')}${t.rows.map((r, i) => `<div class="sg row">${r}</div>${s.pick.map(k => `<div class="sg r${i}">${t.machines[k][i + 1]}</div>`).join('')}`).join('')}</div>${s.pick.length > 1 ? `<p class="say3 left">${t.done}</p>` : ''}`);
        ready(s.pick.length > 1 || s.ok, s.pick.length > 1 ? '' : tr('Pick another one to compare')); if (s.pick.length > 1 && !s.ok) { s.ok = 1; Voice.say(t.done); }
        $$('.devs button', b).forEach(x => x.onclick = () => { const k = x.dataset.k; s.pick = s.pick.includes(k) ? s.pick.length > 1 ? s.pick.filter(y => y !== k) : s.pick : [...s.pick, k]; go(); $(`.devs [data-k=${k}]`).focus(); }); }; go();
    },
    parts(b, s, t) {
      s.seen = s.seen || {}; const ks = Object.keys(t.facts); const go = k => { b.innerHTML = wrap(`<div class="bigshow">${laptop3d(7, s)}<div class="partfact" role="status">${k ? `<h2>${t.facts[k][0]}</h2><p>${t.facts[k][1]}</p>` : `<h2>${tr('Tap any part')}</h2><p>${tr('Nothing comes loose. You can\u2019t break it.')}</p>`}<p class="count">${tr('{0} of {1} looked at', Object.keys(s.seen).length, ks.length)}</p></div></div>`);
        const n = Object.keys(s.seen).length; ready(n >= 5, n >= 5 ? (n === ks.length ? tr('That is all of them.') : tr('Look at the rest, or move on.')) : tr('Have a look at five or more')); $$('.part', b).forEach(g => { g.setAttribute('aria-label', t.facts[g.dataset.k][0]); press(g, () => { const x = g.dataset.k; look(x); }); }); };
      const look = x => { s.seen[x] = 1; s.last = x; go(x); const left = R3.order.filter(y => !s.seen[y]); View3D.open(x, { name: t.facts[x][0], fact: t.facts[x][1], more: t.more[x], next: left[0], onnext: () => look(left[0]), onclose: () => $(`.part[data-k=${x}]`).focus({ preventScroll: true }) }); }; go(s.last);
    },
    fix(b, s, t) {
      s.i = s.i || 0; const F = L.steps[0].facts, tray = ['battery', 'chip', 'fan', 'keyboard', 'memory', 'screen', 'storage'];
      const go = msg => { const have = {}; t.jobs.slice(0, s.i).forEach(j => have[j[1]] = 1); const end = s.i >= t.jobs.length;
        b.innerHTML = wrap(`<div class="laptop"><div class="${end ? 'alive' : ''}">${laptop3d(s.i, null, !end)}</div><div><div class="qcard">${end ? `<b>${t.done}</b>` : `<small>${tr('{0} of {1}', s.i + 1, t.jobs.length)}</small><b>${t.jobs[s.i][0]}</b>`}</div><div class="partstray">${tray.filter(k => !have[k]).map(k => { return `<button data-k="${k}">${cutout(k)}<span>${cap(F[k][0])}</span></button>`; }).join('')}</div><p class="msg" role="status">${msg || ''}</p></div></div>`);
        ready(end, end ? '' : tr('Which part does that?')); if (!end && !msg) Voice.say(...(s.i ? [] : [t.title, t.lead]), t.jobs[s.i][0]);
        $$('.partstray button', b).forEach(x => x.onclick = () => { if (x.dataset.k === t.jobs[s.i][1]) { s.i++; go(); if (s.i >= t.jobs.length) { Voice.say(t.done); toNext(); } else $('.partstray button', b).focus(); } else { go(`${tr('That is {0}.', F[x.dataset.k][0].toLowerCase())} ${F[x.dataset.k][1]}`); Voice.say(F[x.dataset.k][1]); } }); }; go();
    },
    desk(b, s, t) {
      s.on = s.on || []; const go = k => { const n = s.on.length, lvl = n <= 4 ? 0 : n <= 6 ? 1 : 2; if (lvl === 2) s.full = 1; const end = s.full && lvl === 0; if (end) s.ok = 1; const line = end ? t.done : [t.good, t.tight, t.full][lvl];
        b.innerHTML = wrap(`<div class="deskgame"><section class="cup"><h2>${tr('Cupboard')} <small>${tr('storage')}</small></h2><div class="shelf">${t.apps.map((a, i) => s.on.includes(i) ? '<i></i>' : `<button data-i="${i}">${a}</button>`).join('')}</div></section><section class="tabletop l${lvl}"><h2>${tr('Desk')} <small>${tr('memory')}</small></h2><div class="shelf">${s.on.map(i => `<button data-o="${i}">${t.apps[i]}</button>`).join('')}</div></section></div><div class="dial"><div class="bar"><i style="width:${Math.min(100, n / 8 * 100)}%" class="l${lvl}"></i></div><b role="status">${n ? line : tr('Press anything in the cupboard to put it on the desk.')}</b></div>`);
        ready(s.ok, s.ok ? '' : s.full ? tr('Put a few back: press them on the desk') : tr('Fill the desk')); if (s.lvl !== line && n) { s.lvl = line; Voice.say(line); }
        $$('[data-i]', b).forEach(x => x.onclick = () => { s.on.push(+x.dataset.i); go(); ($('[data-i]', b) || $('[data-o]', b)).focus(); }); $$('[data-o]', b).forEach(x => x.onclick = () => { s.on = s.on.filter(y => y !== +x.dataset.o); go(); ($('[data-o]', b) || $('[data-i]', b)).focus(); }); }; go();
    },
    lights(b, s, t) {
      s.n = s.n || 0; const S = [[tr('A letter to Sam'), '', '', [['dark', tr('Turn the power off')]]], ['', '', t.lost, [['again', tr('Turn it on and write it again')]], 1], [tr('A letter to Sam'), '', tr(LETTER[0]), [['save', tr('Save it')]]], [tr('A letter to Sam'), tr('A letter to Sam'), t.saved, [['dark2', tr('Turn the power off')]]], ['', tr('A letter to Sam'), t.done, [['open', tr('Turn it on and open the letter')]], 1], [tr('A letter to Sam'), tr('A letter to Sam'), tr(LETTER[1]), []]];
      const go = () => { const x = S[s.n]; b.innerHTML = wrap(`<div class="deskgame ${x[4] ? 'dark' : ''}"><section class="cup"><h2>${tr('Cupboard')} <small>${tr('storage')}</small></h2><div class="shelf big">${x[1] ? `<span class="paper">${x[1]}</span>` : ''}</div></section><section class="tabletop l0"><h2>${tr('Desk')} <small>${tr('memory')}</small></h2><div class="shelf big">${x[0] ? `<span class="paper">${x[0]}</span>` : ''}</div></section></div><div class="dial"><b role="status">${x[2]}</b>${x[3].map(y => `<button class="btn go big" id="lt">${y[1]}</button>`).join('')}</div>`);
        ready(s.n >= 5, s.n >= 5 ? '' : tr('Follow the letter')); if (s.n) Voice.say(x[2]); const g = $('#lt'); if (g) g.onclick = () => { s.n++; go(); $('#lt') ? $('#lt').focus() : toNext(); }; }; go();
    },
    robot(b, s, t) {
      s.bug = s.bug || 0; s.phase = s.phase || 'go'; let timer = 0;
      const go = (upto = -1) => { const end = s.bug >= t.bugs.length, g = t.bugs[Math.min(s.bug, 1)], list = end ? [tr('Put the kettle on'), tr('Wait until it boils'), tr('Pour until the cup is full'), tr('Add a tea bag'), tr('Bring it over')] : g.list, mood = end ? 'good' : s.phase === 'broke' ? g.mood : 'flat';
        b.innerHTML = wrap(`<div class="robotgame"><div class="rpic">${ROBOT(mood)}</div><div><ol class="prog">${list.map((x, i) => `<li class="${i < upto || end || s.phase === 'broke' && i < g.bad ? 'ok' : ''} ${i === upto ? 'now' : ''} ${!end && s.phase === 'broke' && i === g.bad ? 'bad' : ''}">${x}</li>`).join('')}</ol>${end ? `<p class="say3 left">${t.done}</p>` : s.phase === 'broke' ? `<p class="say3 left">${g.say}</p><p><b>${tr('What should that line say?')}</b></p><div class="opts">${g.fix.map((x, i) => `<button data-i="${i}">${x}</button>`).join('')}</div><p class="msg" role="status"></p>` : `<button class="btn go big" id="rgo" ${upto >= 0 ? 'disabled' : ''}>${ICON.play} ${tr('Go')}</button>`}</div></div>`);
        ready(end, end ? '' : s.phase === 'broke' ? tr('Mend the red line') : tr('Press Go')); const r = $('#rgo'); if (r && upto < 0) r.onclick = () => { let i = 0; const tick = () => { if (!b.isConnected) return; if (i > g.bad) { s.phase = 'broke'; go(); Voice.say(g.say); $('.opts button', b).focus({ preventScroll: true }); return; } go(i++); timer = setTimeout(tick, 650); }; tick(); };
        $$('.opts button', b).forEach(x => x.onclick = () => { if (+x.dataset.i === g.right) { s.bug++; s.phase = 'go'; go(); if (s.bug >= t.bugs.length) { Voice.say(t.done); toNext(); } else $('#rgo').focus(); } else { $('.msg', b).textContent = tr(ROBOT_NO); Voice.say(ROBOT_NO); } }); }; go();
    },
    layers4(b, s, t) {
      s.seen = s.seen || {}; const go = k => { b.innerHTML = wrap(`<div class="four"><div class="stack">${t.facts.map((f, i) => `<button data-i="${i}" class="y${i} ${s.seen[i] ? 'did' : ''}" aria-pressed="${k === i}">${f[0]}${s.seen[i] ? ICON.tick : ''}</button>`).join('')}</div><div class="partfact" role="status">${k === 'peek' ? `<h2>${t.peek.split('? ')[1]}</h2>${KITCHEN()}<p>${t.say}</p>` : k === undefined ? `<h2>${tr('Start at the top')}</h2><p>${tr('Each layer only talks to the one beneath it.')}</p>` : `<h2>${t.facts[k][0]}</h2><p>${t.facts[k][1]}</p>`}</div></div><div class="peekbox"><button class="btn" id="peek">${ICON.eye} ${t.peek}</button><span>${tr('One minute, and you can skip it.')}</span></div>`);
        ready(Object.keys(s.seen).length === 4, Object.keys(s.seen).length === 4 ? '' : tr('Press all four')); $$('.stack button', b).forEach(x => x.onclick = () => { const i = +x.dataset.i; s.seen[i] = 1; go(i); Voice.say(...t.facts[i]); $(`.stack [data-i="${i}"]`).focus({ preventScroll: true }); }); const p = $('#peek'); if (p) p.onclick = () => { go('peek'); Voice.say(t.say); $('#peek').focus({ preventScroll: true }); }; }; go();
    },
    tools(b, s, t) {
      s.seen = s.seen || {}; const icons = { Camera: 'photos', Maps: 'web', Clock: 'files', Torch: 'bin', Messages: 'notes', Calculator: 'calc' };
      const go = () => { const n = Object.keys(s.seen).length; b.innerHTML = wrap(`<div class="toolgrid">${t.apps.map((x, i) => `<button data-i="${i}" class="${s.seen[i] ? 'on' : ''}">${TOOLPIC[x[0]]}<b>${x[0]}</b><span>${s.seen[i] ? x[1] : tr('Tap me')}</span></button>`).join('')}</div>${n === t.apps.length ? `<p class="say3 left">${t.done}</p>` : ''}`); ready(n >= 4, n >= 4 ? '' : tr('Tap four or more')); $$('.toolgrid button', b).forEach(x => x.onclick = () => { s.seen[x.dataset.i] = 1; go(); Voice.say(t.apps[x.dataset.i][1], Object.keys(s.seen).length === t.apps.length && t.done); $(`.toolgrid [data-i="${x.dataset.i}"]`).focus({ preventScroll: true }); }); }; go();
    },
    house(b, s, t) {
      if (s.cable === undefined) { s.cable = s.box = true; s.tried = {}; } const go = () => { const both = s.tried.cable && s.tried.box, ok = w => w === 'always' || (w === 'box' ? s.box : s.box && s.cable), line = !s.box ? t.says.box : !s.cable ? t.says.cable : both ? t.done : t.says.ok;
        b.innerHTML = wrap(`<div class="housegame"><div>${HOUSE(s.cable, s.box)}</div><div><div class="sws">${[['cable', tr('Cable to the street'), tr('plugged in'), tr('pulled out')], ['box', tr('The box'), tr('on'), tr('off')]].map(x => `<label class="switch"><input type="checkbox" data-k="${x[0]}" ${s[x[0]] ? 'checked' : ''}><i></i><span><b>${x[1]}</b>${s[x[0]] ? x[2] : x[3]}</span></label>`).join('')}</div><ul class="works">${t.rows.map(r => `<li class="${ok(r[1]) ? 'y' : 'n'}">${ok(r[1]) ? ICON.tick : ICON.cross}<span>${r[0]}</span><b>${ok(r[1]) ? tr('works') : tr('stopped')}</b></li>`).join('')}</ul></div></div><p class="say3 left" role="status">${line}</p>`);
        ready(both, both ? '' : tr('Try both switches')); $$('input', b).forEach(x => x.onchange = () => { s[x.dataset.k] = x.checked; if (!x.checked) s.tried[x.dataset.k] = 1; go(); Voice.say(!s.box ? t.says.box : !s.cable ? t.says.cable : s.tried.cable && s.tried.box ? t.done : t.says.ok); $(`[data-k=${x.dataset.k}]`, b).focus(); }); }; go();
    },
    journey(b, s, t) {
      s.n = s.n || 0; const go = () => { const end = s.n >= t.stops.length; b.innerHTML = wrap(`<ol class="stops">${t.stops.map((x, i) => `<li class="${i < s.n ? 'did' : ''} ${i === s.n - 1 ? 'now' : ''}"><i>${i < s.n ? ICON.tick : i + 1}</i><div><b>${x[0]}</b><p>${i < s.n ? x[1] : '\u2026'}</p></div></li>`).join('')}</ol><div class="center">${end ? `<p class="say3">${t.done}</p>` : `<button class="btn go big" id="send">${s.n ? tr('And then?') : tr('Send the question')} ${ICON.next}</button>`}</div>`); ready(end, end ? '' : tr('{0} of {1}', s.n, t.stops.length)); const x = $('#send'); if (x) x.onclick = () => { s.n++; go(); Voice.say(t.stops[s.n - 1][1], s.n >= t.stops.length && t.done); $('#send') ? $('#send').focus() : toNext(); }; }; go();
    },
    seven(b, s, t) {
      s.n = s.n || 0; const N = 7, go = () => { const down = Math.min(s.n, N), up = Math.max(0, s.n - N), end = s.n >= N * 2, cur = s.n === 0 ? null : s.n <= N ? t.layers[s.n - 1] : null;
        b.innerHTML = wrap(`<div class="sevens"><div><h2>${tr('Your phone')}</h2><ol class="layers">${t.layers.map((x, i) => `<li class="${i < down ? 'did' : ''} ${i === s.n - 1 ? 'now' : ''}"><b>${x[0]}</b><small>${N - i} ${x[2]}</small></li>`).join('')}</ol></div><div class="mid"><button class="btn go big" id="step7" ${end ? 'disabled' : ''}>${s.n === 0 ? tr('Press Send') : s.n < N ? tr('Next job') : s.n === N ? tr('It arrives') : end ? tr('Done') : tr('Next job')} ${s.n < N ? ICON.next : ICON.next}</button><p role="status">${end ? t.done : cur ? cur[1] : s.n ? t.back[up - 1] : tr('Seven jobs down one side, seven up the other.')}</p></div><div><h2>${tr('Your friend\u2019s phone')}</h2><ol class="layers">${t.layers.map((x, i) => { const k = N - 1 - i; return `<li class="${k < up ? 'did' : ''} ${k === up - 1 ? 'now' : ''}"><b>${k < up ? t.back[k] : '\u2026'}</b><small>${N - i}</small></li>`; }).join('')}</ol></div></div><p class="fine">${t.fine}</p>`);
        ready(end, end ? '' : tr('{0} of {1}', s.n, 14)); const x = $('#step7'); x.onclick = () => { s.n++; go(); Voice.say(s.n <= N ? t.layers[s.n - 1][1] : t.back[s.n - N - 1], s.n >= 14 && t.done); $('#step7').disabled ? toNext() : $('#step7').focus({ preventScroll: true }); }; }; go();
    },
    signs(b, s, t) {
      s.hit = s.hit || {}; const go = msg => { const n = Object.keys(s.hit).length, end = n === 3; b.innerHTML = wrap(`<div class="signgame"><div class="mailbox"><button data-s="0" class="${s.hit[0] ? 'hit' : ''}"><small>${tr('From')}</small> <b>${t.from}</b> ${t.mail}</button>${t.body.map((x, i) => `<button data-s="${x[1] || 'x' + i}" class="${s.hit[x[1]] && x[1] ? 'hit' : ''}">${x[0]}</button>`).join('')}</div><div class="partfact" role="status"><h2>${end ? tr('You found all three') : tr('{0} of {1} found', n, 3)}</h2>${Object.keys(s.hit).sort().map(k => `<p>${ICON.tick} ${t.says[k]}</p>`).join('')}${msg ? `<p>${msg}</p>` : ''}${end ? `<p><b>${t.done}</b></p>` : ''}</div></div>`);
        ready(end, end ? '' : tr('Tap what looks wrong')); $$('.mailbox button', b).forEach(x => x.onclick = () => { const k = x.dataset.s; if (/^\d$/.test(k)) { s.hit[k] = 1; go(); Voice.say(t.says[k], Object.keys(s.hit).length === 3 && t.done); if (Object.keys(s.hit).length === 3) toNext(); } else { go(t.no); Voice.say(t.no); } }); }; go();
    },
    pass(b, s, t) {
      const go = () => { const did = s.got !== undefined; b.innerHTML = wrap(`<div class="passes">${t.opts.map((x, i) => `<button data-i="${i}" class="${did ? i === t.right ? 'right' : i === s.got ? 'other' : '' : ''}" ${did ? 'disabled' : ''}><b>${x[0]}</b><span>${did ? x[1] : ''}</span></button>`).join('')}</div>${did ? `<p class="say3 left">${t.done}</p>` : ''}`); ready(did, did ? '' : tr('Pick one')); $$('.passes button', b).forEach(x => x.onclick = () => { s.got = +x.dataset.i; go(); Voice.say(t.opts[t.right][1], t.done); toNext(); }); }; go();
    }
  };
  function finished(x) {
    const l = ALL.find(y => y.id === x), n = nextUp(), keep = IDEAS[x].keep;
    main.innerHTML = `<section class="donepage"><div class="wrap"><div class="bigface">${LOGO}</div><h1>${tr('Lesson done: {0}', l.title)}</h1><p>${keep}</p><div class="row">${n ? `<button class="btn go big" id="d-next">${tr('Next: {0}', n.title)} ${ICON.next}</button>` : ''}<a class="btn big" href="#lessons">${tr('See all the lessons')}</a></div></div></section>`; Voice.say(keep); if (n) $('#d-next').onclick = () => play(n);
  }
  return { open, finished, reset() { id = null; st = []; }, get at() { return at; }, get id() { return id; }, get step() { return L && L.steps[at]; }, get state() { return st[at]; } };
})();
const ORDER_NO = 'Close. Something has to happen before that. Have another go.', ROBOT_NO = 'Nice thought, but that wouldn\u2019t change anything. It follows the words exactly.';
const TOOLPIC = Object.fromEntries(['Camera', 'Maps', 'Clock', 'Torch', 'Messages', 'Calculator'].map(x => [x, only(x.toLowerCase())]));
const LETTER = ['Same letter. This time, save it first.', 'There it is, every word.'];
