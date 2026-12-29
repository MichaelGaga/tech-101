// The build's own check, run once in each language. Goes through every ideas lesson to the end, and starts every practice lesson at every step.
window.selftest = async (only, lang) => {
  const log = [], wait = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), press = s => { const x = typeof s === 'string' ? q(s) : s; if (!x) throw new Error('nothing to press: ' + s); x.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); };
  const solve = { room: () => ['phone', 'tv', 'card'].forEach(k => press('#thing-' + k)), three: () => press('#run'), order: s => press(`.opts [data-n="${s.pick.length}"]`), same: () => ['laptop', 'car'].forEach(k => press(`.devs [data-k=${k}]`)), parts: async s => { const g = [...document.querySelectorAll('.part')].find(p => !s.seen[p.dataset.k]), k = g.dataset.k; press(g); if (!View3D.on || View3D.part !== k) throw new Error('the part did not open: ' + k); const c = q('#v3-pic'); for (let w = 0; !c.dataset.at && w < 200; w++) await wait(20); if (!c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean)) throw new Error('no picture of ' + k); if (k === 'chip') await shot('i3-1-open'); const was = c.dataset.at; press('#v3-right'); for (let w = 0; c.dataset.at === was && w < 60; w++) await wait(20); if (c.dataset.at === was) throw new Error('it did not turn: ' + k); press('#v3-close'); if (View3D.on) throw new Error('the part did not close'); },
    check: (s, t) => press(q('#q-next') ? '#q-next' : `.opts [data-k="${t.qs[s.i].right}"]`), sort: (s, t) => press(q('#q-next') ? '#q-next' : `.bins [data-k="${t.items[s.i].to}"]`), fix: (s, t) => press(`.partstray [data-k=${t.jobs[s.i][1]}]`), desk: s => press(s.full ? '[data-o]' : '[data-i]'), lights: () => press('#lt'), robot: async (s, t) => { if (s.phase === 'broke') return press(`.opts [data-i="${t.bugs[s.bug].right}"]`); if (q('#rgo:not(:disabled)')) press('#rgo'); await wait(700); },
    layers4: s => press([...document.querySelectorAll('.stack button')].find(b => !s.seen[b.dataset.i])), tools: s => press([...document.querySelectorAll('.toolgrid button')].find(b => !s.seen[b.dataset.i])), house: s => { const i = q(`.sws [data-k=${s.tried.cable ? 'box' : 'cable'}]`); i.checked = !i.checked; i.onchange(); }, journey: () => press('#send'), seven: () => press('#step7'), signs: s => press(`.mailbox [data-s="${[0, 1, 2].find(k => !s.hit[k])}"]`), pass: () => press('.passes [data-i="2"]'), you: () => press('.ticks [data-i="0"]') };
  const pre = lang === 'en' ? '' : lang + '-', english = /\b(the|and|is|are|you|your|of|to|it|that|with|this|what|press|here|for|not|on)\b/i, shona = new Set(Object.values(SN).flatMap(s => { const d = document.createElement('div'); d.innerHTML = s; return [...(function* t(n) { for (const c of n.childNodes) c.nodeType === 3 ? yield c.nodeValue.trim() : yield* t(c); })(d)]; }));
  const look = n => {   // English left on a Shona screen, and buttons whose words don't fit
    const left = []; if (lang !== 'en') { const w = document.createTreeWalker(document.body, 4); while (w.nextNode()) { const s = w.currentNode.nodeValue.trim(), e = w.currentNode.parentElement; if (english.test(s) && !shona.has(s) && !e.closest('script,style,[lang=en],.mailbox') && e.getClientRects().length) left.push(s); } if (left.length) throw new Error(`English left on ${n}: ` + left.slice(0, 8).join(' | ')); }
    document.querySelectorAll('button,.btn,#tabs a,.sizes a').forEach(b => { if (b.clientWidth && b.scrollWidth > b.clientWidth + 3) tight.add(`${n}: ${b.textContent.trim().slice(0, 50)}`); });
  }, tight = new Set();
  const pick = c => { press('#lang'); if (q('#langmenu').hidden || document.querySelectorAll('#langmenu button').length !== Object.keys(Lang.NAMES).length) throw new Error('the language menu did not open'); press(`#langmenu [data-lang=${c}]`); if (Lang.code !== c || !q('#langmenu').hidden) throw new Error('the language menu did not switch to ' + c); };
  // The short film for where we are now: there is one, it opens, it moves, and it shuts.
  const film = async (n, watch) => {
    const w = Hint.where(), c = Hint.clip(w); if (!c || !(c.to > c.from + .5)) throw new Error('no film for ' + n + ': ' + JSON.stringify(w)); films++; if (!watch) return;
    Hint.play(); const v = q('#film video'); for (let t = 0; t < 250 && !(v.videoWidth && !v.seeking && v.currentTime > c.from + .2); t++) await wait(40);
    if (!v.videoWidth || v.currentTime <= c.from + .2 || v.currentTime > c.to + .5) throw new Error(`the film for ${n} did not play: ${v.currentTime} of ${c.from} to ${c.to}`); if (watch === 'shot') await shot(n + '-film'); press('#fi-go'); if (Hint.on) throw new Error('the film did not shut: ' + n);
  }; let films = 0;
  const shot = async n => { n = pre + n; look(n); window.selftestShot = n; while (window.selftestShot) await wait(30); };
  store.set('lang', ''); speak('en'); go('home'); await wait(60); if (!q('.hero')) throw new Error('it did not open on the home page'); pick(lang); if (lang !== 'en' && !q('#tabs').textContent.includes('Zvidzidzo')) throw new Error('the home page did not change language'); if (only !== 'practice' && lang !== 'en') store.wipe();
  Voice.missing.clear(); Voice.asked.clear(); go('home'); await wait(60); await shot('00-home'); press('#lang'); await shot('00-menu'); press('#lang'); for (const v of ['lessons', 'practice', 'helpers']) { location.hash = v; await wait(60); await shot('00-' + v); }
  for (const l of ALL.filter(x => !x.tour && only !== 'practice')) {
    location.hash = 'lesson-' + l.id; await wait(80);
    for (let k = 0; k < IDEAS[l.id].steps.length; k++) {
      const kind = Lesson.step.kind; await film(`${l.id}-${k + 1}`, k === 1 && (l.id === 'i1' ? 'shot' : 'yes')); let n = 0; while (true) { await film(`${l.id}-${k + 1}, part ${n + 1}`); const more = q('#q-next'); if (!q('#l-next').disabled && !(more && /sort|check/.test(kind))) break; if (n++ > 60) throw new Error(`stuck in ${l.title}, screen ${k + 1}`); await solve[kind](Lesson.state, Lesson.step); await wait(5); }
      if (kind === 'you') await solve.you(); const where = location.hash; pick(lang === 'en' ? 'sn' : 'en'); pick(lang); if (location.hash !== where || Lesson.at !== k || q('#l-next').disabled) throw new Error(`switching language lost the place in ${l.title}, screen ${k + 1}`); if (!/check/.test(kind)) await shot(`${l.id}-${k + 1}-${kind}`); press('#l-next'); await wait(20);
    }
    if (!isDone(l.id)) throw new Error('not saved as done: ' + l.title); log.push(`${l.id} ${l.title}: finished`);
  }
  for (const l of ALL.filter(x => x.tour && only !== 'ideas')) {
    const n = TOURS[l.id].steps.length; for (let i = 0; i < n; i++) {
      store.set('tour-' + l.id, i); Tour.start(l.id, '', route); for (let w = 0; Tour.state === 'idle' && w < 200; w++) await wait(50); const s = TOURS[l.id].steps[i]; for (let w = 0; w < 40 && Tour.state === 'step' && s.at && !s.maybe && !s.hint && q('#ring').hidden; w++) await wait(50);
      if (Tour.step !== i || !/step|good/.test(Tour.state)) throw new Error(`${l.title}, step ${i + 1}: ended up ${Tour.state} at ${Tour.step + 1}`); if (Tour.state === 'step' && s.at && !s.maybe && !s.hint && q('#ring').hidden) throw new Error(`${l.title}, step ${i + 1}: nothing to point at`);
      await film(`${l.id}-step${i + 1}`, i === n - 1 && 'yes'); if (i === 1) await shot(`${l.id}-step2`); Desk.leave(); await wait(60);
    }
    store.set('tour-' + l.id, 0); log.push(`${l.id} ${l.title}: all ${n} steps can be reached`);
  }
  if (only !== 'ideas') {   // nothing done for a while: the offer comes up, clear of what has to be pressed, goes away when told to, and starts again at the next step
    const was = Hint.after, asks = async (n, yes) => { for (let t = 0; t < 60 && Hint.asking !== yes; t++) await wait(50); if (Hint.asking !== yes) throw new Error('the offer of a film was wrong: ' + n); };
    store.set('tour-p3', 1); Tour.start('p3', '', route); await wait(400); if (Hint.asking) throw new Error('the offer of a film came too soon'); Hint.after = 900; await asks('after a wait', true); await shot('p3-stuck');
    const a = q('#stuck').getBoundingClientRect(), b = q('#ring').getBoundingClientRect(); if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) throw new Error('the offer of a film covers what has to be pressed'); press('#st-no'); await asks('No thanks', false); await wait(1500); if (Hint.asking) throw new Error('the offer of a film came back after No thanks');
    await Desk.open('notes'); await asks('the next step', true); press('#st-yes'); if (!Hint.on || Hint.asking) throw new Error('the offer did not open the film'); press('#fi-go'); Hint.after = was; Desk.leave(); await wait(60); store.set('tour-p3', 0); log.push('stuck for a while: the offer of a film comes and goes');
  }
  for (const v of ['home', 'lessons', 'practice']) { location.hash = v; await wait(60); await film(v); }
  if (only !== 'ideas') {   // whatever opens has to shut again
    const down = s => q(s).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5 })), up = () => !q('#startmenu').hidden, must = (ok, what) => { if (!ok) throw new Error('did not open and shut: ' + what); };
    const begin = async (id, i) => { store.set('tour-' + id, i); Tour.start(id, '', route); for (let w = 0; Tour.state === 'idle' && w < 100; w++) await wait(50); };
    await begin('p3', 1); press('#startbtn'); must(up(), 'Start'); press('#startbtn'); must(!up(), 'Start, pressed again'); press('#startbtn'); down('.wall'); must(!up(), 'Start, desktop pressed'); press('#startbtn'); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); must(!up(), 'Start, Esc'); Desk.leave(); await wait(60);
    await begin('p2', 1); down('#startbtn'); press('#startbtn'); must(up(), 'Start, once found'); press('#c-next'); must(up() && Tour.step === 2, 'the list step'); press('#startbtn'); must(!up() && Tour.state === 'good', 'putting the list away'); Desk.leave(); await wait(60);
    await begin('p1', 4); q('.flower').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); must(!q('.minimenu').hidden, 'the flower list'); await shot('p1-list'); down('.play'); must(q('.minimenu').hidden, 'the flower list, pressed elsewhere'); Desk.leave(); await wait(60);
    ['p1', 'p2', 'p3'].forEach(x => store.set('tour-' + x, 0)); log.push('Start and the small lists open and shut');
  }
  if (Lang.missing.size) throw new Error('not in Shona yet: ' + [...Lang.missing].slice(0, 20).join(' | ')); if (tight.size) log.push('words that are wider than their button: ' + [...tight].join(' | '));
  log.push(Voice.ok ? `reading aloud: ${Voice.asked.size} lines asked for, ${Voice.missing.size} without a recording` : 'reading aloud: no recordings in this build'); if (Voice.missing.size) throw new Error('no recording for: ' + [...Voice.missing].slice(0, 40).join(' | '));
  log.push(`films: ${films} places have one`); return log.map(l => `${Lang.NAMES[lang]}: ${l}`);
};
window.selftestRun = (only, lang) => { window.selftestResult = ''; window.selftest(only, lang).then(l => { window.selftestResult = JSON.stringify({ ok: true, log: l }); }, e => { window.selftestResult = JSON.stringify({ ok: false, log: [String(e && e.stack || e)] }); }); };
