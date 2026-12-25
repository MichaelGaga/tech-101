// The language the screens are in. English is written in the code; sn.js holds the Shona for each English line.
const Lang = (() => {
  const sn = typeof SN === 'object' ? SN : {}, done = new Set(Object.values(sn)), missing = new Set(), slots = [], seen = new Set();
  const SKIP = ['kind', 'pic', 'mood', 'from', 'mail', 'id', 'part'], text = s => /^[A-Z0-9][a-z\u2019]|\s/.test(s);
  const NAMES = { en: 'English', sn: 'ChiShona' }; let code = 'en';
  // tr('Step {0} of {1}', 2, 9) gives the line in the chosen language, with the numbers put in.
  function tr(s, ...v) {
    let t = s; if (code === 'sn' && typeof s === 'string') { if (Object.hasOwn(sn, s)) t = sn[s]; else if (s && !done.has(s) && text(s)) missing.add(s); }
    return v.length ? t.replace(/\{(\d)\}/g, (_, i) => v[i]) : t;
  }
  // The lesson texts sit in plain lists. Remember where each English line lives, so it can be swapped and swapped back.
  function watch(o) {
    if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    Object.entries(o).forEach(([k, x]) => { if (SKIP.includes(k)) return; if (typeof x === 'string') { if (Object.hasOwn(sn, x) || text(x)) slots.push([o, k, x]); } else watch(x); });
  }
  function set(c) { code = NAMES[c] ? c : 'en'; slots.forEach(([o, k, x]) => { o[k] = tr(x); }); if (typeof document !== 'undefined') document.documentElement.lang = code; }
  return { tr, watch, set, missing, slots, NAMES, get code() { return code; } };
})();
const tr = Lang.tr;
