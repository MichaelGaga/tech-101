// The build's own check. Goes through every ideas lesson to the end, and starts every practice lesson at every step.
window.selftest = async only => {
  const log = [], wait = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), press = s => { const x = typeof s === 'string' ? q(s) : s; if (!x) throw new Error('nothing to press: ' + s); x.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); };
  const solve = { room: () => ['phone', 'tv', 'card'].forEach(k => press('#thing-' + k)), three: () => press('#run'), order: s => press(`.opts [data-n="${s.pick.length}"]`), same: () => ['laptop', 'car'].forEach(k => press(`.devs [data-k=${k}]`)), parts: s => press([...document.querySelectorAll('.part')].find(p => !s.seen[p.dataset.k])),
    check: (s, t) => press(q('#q-next') ? '#q-next' : `.opts [data-k="${t.qs[s.i].right}"]`), sort: (s, t) => press(q('#q-next') ? '#q-next' : `.bins [data-k="${t.items[s.i].to}"]`), fix: (s, t) => press(`.partstray [data-k=${t.jobs[s.i][1]}]`), desk: s => press(s.full ? '[data-o]' : '[data-i]'), lights: () => press('#lt'), robot: async (s, t) => { if (s.phase === 'broke') return press(`.opts [data-i="${t.bugs[s.bug].right}"]`); if (q('#rgo:not(:disabled)')) press('#rgo'); await wait(700); },
    layers4: s => press([...document.querySelectorAll('.stack button')].find(b => !s.seen[b.dataset.i])), tools: s => press([...document.querySelectorAll('.toolgrid button')].find(b => !s.seen[b.dataset.i])), house: s => { const i = q(`.sws [data-k=${s.tried.cable ? 'box' : 'cable'}]`); i.checked = !i.checked; i.onchange(); }, journey: () => press('#send'), seven: () => press('#step7'), signs: s => press(`.mailbox [data-s="${[0, 1, 2].find(k => !s.hit[k])}"]`), pass: () => press('.passes [data-i="2"]'), you: () => press('.ticks [data-i="0"]') };
  const shot = async n => { window.selftestShot = n; while (window.selftestShot) await wait(30); };
  await shot('00-home');
  for (const l of ALL.filter(x => x.part === 'ideas' && only !== 'practice')) {
    location.hash = 'lesson-' + l.id; await wait(80);
    for (let k = 0; k < IDEAS[l.id].steps.length; k++) {
      const kind = Lesson.step.kind; let n = 0; while (true) { const more = q('#q-next'); if (!q('#l-next').disabled && !(more && /sort|check/.test(kind))) break; if (n++ > 60) throw new Error(`stuck in ${l.title}, screen ${k + 1}`); await solve[kind](Lesson.state, Lesson.step); await wait(5); }
      if (kind === 'you') await solve.you(); if (!/check/.test(kind)) await shot(`${l.id}-${k + 1}-${kind}`); press('#l-next'); await wait(20);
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
  log.push(Voice.ok ? `reading aloud: ${Voice.asked.size} lines asked for, ${Voice.missing.size} without a recording` : 'reading aloud: no recordings in this build'); if (Voice.missing.size) throw new Error('no recording for: ' + [...Voice.missing].slice(0, 40).join(' | '));
  return log;
};
window.selftestRun = only => { window.selftestResult = ''; window.selftest(only).then(l => { window.selftestResult = JSON.stringify({ ok: true, log: l }); }, e => { window.selftestResult = JSON.stringify({ ok: false, log: [String(e && e.stack || e)] }); }); };
