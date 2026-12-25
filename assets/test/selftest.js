// The build's own check, run once in each language. Goes through every ideas lesson to the end, and starts every practice lesson at every step.
window.selftest = async (only, lang) => {
  const log = [], wait = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), press = s => { const x = typeof s === 'string' ? q(s) : s; if (!x) throw new Error('nothing to press: ' + s); x.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); };
  const solve = { room: () => ['phone', 'tv', 'card'].forEach(k => press('#thing-' + k)), three: () => press('#run'), order: s => press(`.opts [data-n="${s.pick.length}"]`), same: () => ['laptop', 'car'].forEach(k => press(`.devs [data-k=${k}]`)), parts: s => press([...document.querySelectorAll('.part')].find(p => !s.seen[p.dataset.k])),
    check: (s, t) => press(q('#q-next') ? '#q-next' : `.opts [data-k="${t.qs[s.i].right}"]`), sort: (s, t) => press(q('#q-next') ? '#q-next' : `.bins [data-k="${t.items[s.i].to}"]`), fix: (s, t) => press(`.partstray [data-k=${t.jobs[s.i][1]}]`), desk: s => press(s.full ? '[data-o]' : '[data-i]'), lights: () => press('#lt'), robot: async (s, t) => { if (s.phase === 'broke') return press(`.opts [data-i="${t.bugs[s.bug].right}"]`); if (q('#rgo:not(:disabled)')) press('#rgo'); await wait(700); },
    layers4: s => press([...document.querySelectorAll('.stack button')].find(b => !s.seen[b.dataset.i])), tools: s => press([...document.querySelectorAll('.toolgrid button')].find(b => !s.seen[b.dataset.i])), house: s => { const i = q(`.sws [data-k=${s.tried.cable ? 'box' : 'cable'}]`); i.checked = !i.checked; i.onchange(); }, journey: () => press('#send'), seven: () => press('#step7'), signs: s => press(`.mailbox [data-s="${[0, 1, 2].find(k => !s.hit[k])}"]`), pass: () => press('.passes [data-i="2"]'), you: () => press('.ticks [data-i="0"]') };
  const pre = lang === 'en' ? '' : lang + '-', english = /\b(the|and|is|are|you|your|of|to|it|that|with|this|what|press|here|for|not|on)\b/i, shona = new Set(Object.values(SN).flatMap(s => { const d = document.createElement('div'); d.innerHTML = s; return [...(function* t(n) { for (const c of n.childNodes) c.nodeType === 3 ? yield c.nodeValue.trim() : yield* t(c); })(d)]; }));
  const look = n => {   // English left on a Shona screen, and buttons whose words don't fit
    const left = []; if (lang !== 'en') { const w = document.createTreeWalker(document.body, 4); while (w.nextNode()) { const s = w.currentNode.nodeValue.trim(), e = w.currentNode.parentElement; if (english.test(s) && !shona.has(s) && !e.closest('script,style,[lang=en],.mailbox') && e.getClientRects().length) left.push(s); } if (left.length) throw new Error(`English left on ${n}: ` + left.slice(0, 8).join(' | ')); }
    document.querySelectorAll('button,.btn,#tabs a,.sizes a').forEach(b => { if (b.clientWidth && b.scrollWidth > b.clientWidth + 3) tight.add(`${n}: ${b.textContent.trim().slice(0, 50)}`); });
  }, tight = new Set();
  const pick = c => { press('#lang'); if (q('#langmenu').hidden || document.querySelectorAll('#langmenu button').length !== Object.keys(Lang.NAMES).length) throw new Error('the language menu did not open'); press(`#langmenu [data-lang=${c}]`); if (Lang.code !== c || !q('#langmenu').hidden) throw new Error('the language menu did not switch to ' + c); };
  const shot = async n => { n = pre + n; look(n); window.selftestShot = n; while (window.selftestShot) await wait(30); };
  if (only !== 'practice') { store.set('lang', ''); go('home'); await wait(60); await shot('00-language'); press(`.langs [data-lang=${lang}]`); await wait(60); if (Lang.code !== lang || !q('#tabs').textContent.includes(lang === 'en' ? 'Lessons' : 'Zvidzidzo')) throw new Error('the language choice did not take: ' + lang); if (lang !== 'en') store.wipe(); }
  else { store.set('lang', lang); speak(lang); }
  Voice.missing.clear(); Voice.asked.clear(); go('home'); await wait(60); await shot('00-home'); press('#lang'); await shot('00-menu'); press('#lang'); for (const v of ['lessons', 'practice', 'helpers']) { location.hash = v; await wait(60); await shot('00-' + v); }
  for (const l of ALL.filter(x => x.part === 'ideas' && only !== 'practice')) {
    location.hash = 'lesson-' + l.id; await wait(80);
    for (let k = 0; k < IDEAS[l.id].steps.length; k++) {
      const kind = Lesson.step.kind; let n = 0; while (true) { const more = q('#q-next'); if (!q('#l-next').disabled && !(more && /sort|check/.test(kind))) break; if (n++ > 60) throw new Error(`stuck in ${l.title}, screen ${k + 1}`); await solve[kind](Lesson.state, Lesson.step); await wait(5); }
      if (kind === 'you') await solve.you(); const where = location.hash; pick(lang === 'en' ? 'sn' : 'en'); pick(lang); if (location.hash !== where || Lesson.at !== k || q('#l-next').disabled) throw new Error(`switching language lost the place in ${l.title}, screen ${k + 1}`); if (!/check/.test(kind)) await shot(`${l.id}-${k + 1}-${kind}`); press('#l-next'); await wait(20);
    }
    if (!isDone(l.id)) throw new Error('not saved as done: ' + l.title); log.push(`${l.id} ${l.title}: finished`);
  }
  for (const l of ALL.filter(x => x.part === 'practice' && only !== 'ideas')) {
    const n = TOURS[l.id].steps.length; for (let i = 0; i < n; i++) {
      store.set('tour-' + l.id, i); Tour.start(l.id, '', route); for (let w = 0; Tour.state === 'idle' && w < 200; w++) await wait(50); const s = TOURS[l.id].steps[i]; for (let w = 0; w < 40 && Tour.state === 'step' && s.at && !s.hint && q('#ring').hidden; w++) await wait(50);
      if (Tour.step !== i || !/step|good/.test(Tour.state)) throw new Error(`${l.title}, step ${i + 1}: ended up ${Tour.state} at ${Tour.step + 1}`); if (Tour.state === 'step' && s.at && !s.hint && q('#ring').hidden) throw new Error(`${l.title}, step ${i + 1}: nothing to point at`);
      if (i === 1) await shot(`${l.id}-step2`); Desk.leave(); await wait(60);
    }
    store.set('tour-' + l.id, 0); log.push(`${l.id} ${l.title}: all ${n} steps can be reached`);
  }
  if (Lang.missing.size) throw new Error('not in Shona yet: ' + [...Lang.missing].slice(0, 20).join(' | ')); if (tight.size) log.push('words that are wider than their button: ' + [...tight].join(' | '));
  log.push(Voice.ok ? `reading aloud: ${Voice.asked.size} lines asked for, ${Voice.missing.size} without a recording` : 'reading aloud: no recordings in this build'); if (Voice.missing.size) throw new Error('no recording for: ' + [...Voice.missing].slice(0, 40).join(' | '));
  return log.map(l => `${Lang.NAMES[lang]}: ${l}`);
};
window.selftestRun = (only, lang) => { window.selftestResult = ''; window.selftest(only, lang).then(l => { window.selftestResult = JSON.stringify({ ok: true, log: l }); }, e => { window.selftestResult = JSON.stringify({ ok: false, log: [String(e && e.stack || e)] }); }); };
