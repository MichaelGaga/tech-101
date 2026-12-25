// Prints every line the lessons can read aloud, as {"file name": "words"}. Used by tools/make_voices.py.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ui = path.join(__dirname, '..', 'assets', 'ui'), read = f => fs.readFileSync(path.join(ui, f), 'utf8');
const box = { location: { protocol: 'file:' }, window: {}, console, setTimeout, Date, Math, matchMedia: () => ({ matches: false }) }; vm.createContext(box);
const code = ['host.js', 'art.js', 'pics.js', 'content.js', 'ideas.js', 'desk.js', 'tours.js', 'tour.js', 'lesson.js'].map(read).join('\n;\n');
vm.runInContext(code + '\n;globalThis.out = { IDEAS, TOURS, ROOM_FACTS, THREE, CHECKS, LAYERS, FIX, BOOT, ORDER_NO, ROBOT_NO, LETTER, key: Voice.key, plain: Voice.plain };', box);
const { IDEAS, TOURS, ROOM_FACTS, THREE, CHECKS, LAYERS, FIX, BOOT, ORDER_NO, ROBOT_NO, LETTER, key, plain } = box.out, lines = new Set(), add = t => typeof t === 'string' && /[a-z]/i.test(t) && lines.add(plain(t));
const all = v => { if (typeof v === 'string') add(v); else if (Array.isArray(v)) v.forEach(all); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => !['kind', 'pic', 'mood', 'name', 'mail', 'from'].includes(k) && all(x)); };
all(IDEAS); all(ROOM_FACTS); all(THREE); all(CHECKS); all(LAYERS); all(BOOT); all(LETTER); [FIX, ORDER_NO, ROBOT_NO, 'Keep looking.'].forEach(add);
Object.values(TOURS).forEach(t => { all(t.end); (t.labels || []).forEach(l => add(l[1])); t.steps.forEach(s => ['t', 'p', 'good'].forEach(k => add(s[k])) || (s.msg || []).forEach(add)); });
const drawings = ['phone', 'laptop', 'tablet', 'tv', 'car', 'cable', 'box', 'both', 'always', 'mouse', 'list', 'cupboard', 'speaker', 'owner', 'manager', 'website', 'wifi', 'server', 'fine', 'fishy', 'chip', 'fan', 'screen', 'memory', 'storage', 'battery', 'keyboard'];
const res = {}; [...lines].filter(l => !drawings.includes(l)).forEach(l => res[key(l)] = l); process.stdout.write(JSON.stringify(res));
