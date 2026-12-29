// Every English line the app can show, in order. "node tools/strings.js" lists them all, "node tools/strings.js missing"
// only the ones with no Shona yet, and fails if there are any. Used by tests/test_language.py.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ui = path.join(__dirname, '..', 'assets', 'ui'), read = f => fs.readFileSync(path.join(ui, f), 'utf8');
const FILES = ['host.js', 'sn.js', 'lang.js', 'r3/things.js', 'art.js', 'pics.js', 'r3/r3.js', 'view3d.js', 'content.js', 'ideas.js', 'desk.js', 'tours.js', 'tour.js', 'lesson.js', 'hint.js'];
function load() {
  const box = { location: { protocol: 'file:' }, window: {}, console, setTimeout, Date, Math, matchMedia: () => ({ matches: false }) }; vm.createContext(box);
  vm.runInContext(FILES.map(read).join('\n;\n') + '\n;globalThis.out = { IDEAS, TOURS, COURSE, ROOM_FACTS, THREE, CHECKS, LAYERS, FIX, BOOT, ORDER_NO, ROBOT_NO, LETTER, PICS, STUCK, Voice, Lang, SN };', box); return box.out;
}
function all() {
  const o = load(), out = new Set(), add = s => typeof s === 'string' && s.trim() && out.add(s);
  [o.COURSE, o.IDEAS, o.ROOM_FACTS, o.THREE, o.CHECKS, o.LAYERS].forEach(o.Lang.watch); o.Lang.slots.forEach(x => add(x[2]));
  Object.values(o.TOURS).forEach(t => { t.end.forEach(add); (t.labels || []).forEach(l => add(l[1])); t.steps.forEach(s => { ['t', 'p', 'good', 'next', 'tip'].forEach(k => add(s[k])); (s.msg || []).forEach(add); if (typeof s.tip === 'function') [...String(s.tip).matchAll(/[?:] '((?:[^'\\]|\\.)*)'/g)].forEach(m => add(eval(`'${m[1]}'`))); }); });
  [o.FIX, o.ORDER_NO, o.ROBOT_NO, o.STUCK, ...o.BOOT, ...o.LETTER, ...o.PICS.map(p => p[0])].forEach(add);
  [...FILES, 'app.js'].forEach(f => { const src = read(f); if (f === 'lang.js') return;
    [...src.matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)].forEach(m => add(eval(`'${m[1]}'`)));
    [...src.matchAll(/\/\* tr \*\/ (\[[^\n]*?\]);/g)].forEach(m => eval(m[1]).flat().forEach(x => /^[A-Z]/.test(x) && add(x))); });
  [...read('tours.js').matchAll(/aria-label="(An? [a-z ]+)"/g)].forEach(m => add(m[1])); [...read('tours.js').matchAll(/note\('([^']+)'/g)].forEach(m => add(m[1]));
  ['Water it', 'Smell it', 'Leave it alone', 'Nothing here can break', 'Open things, move them about, close them all. Try both layouts.', 'That\u2019s it', 'Just like that', 'Well done', 'Easy'].forEach(add);
  return { lines: [...out], SN: o.SN };
}
module.exports = { load, all, read };
if (require.main === module) { const { lines, SN } = all(), miss = lines.filter(l => !Object.hasOwn(SN, l)), only = process.argv[2] === 'missing'; process.stdout.write(JSON.stringify(only ? miss : lines, null, 0) + '\n'); if (only && miss.length) process.exitCode = 1; }
