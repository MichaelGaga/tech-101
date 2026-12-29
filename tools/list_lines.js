// Prints every line the lessons can read aloud, as {"file name": "words"}. Add "sn" for the Shona ones.
// Used by tools/make_voices.py and tools/make_voices_sn.py.
const { load } = require('./strings.js'), out = load(), lang = process.argv[2] || 'en';
const { IDEAS, TOURS, ROOM_FACTS, THREE, CHECKS, LAYERS, FIX, BOOT, ORDER_NO, ROBOT_NO, LETTER, STUCK, SN } = out, { key, plain } = out.Voice, lines = new Set(), add = t => typeof t === 'string' && /[a-z]/i.test(t) && lines.add(plain(t));
const all = v => { if (typeof v === 'string') add(v); else if (Array.isArray(v)) v.forEach(all); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => !['kind', 'pic', 'mood', 'name', 'mail', 'from'].includes(k) && all(x)); };
all(IDEAS); all(ROOM_FACTS); all(THREE); all(CHECKS); all(LAYERS); all(BOOT); all(LETTER); [FIX, ORDER_NO, ROBOT_NO, STUCK, 'Keep looking.'].forEach(add);
Object.values(TOURS).forEach(t => { all(t.end); (t.labels || []).forEach(l => add(l[1])); t.steps.forEach(s => ['t', 'p', 'good'].forEach(k => add(s[k])) || (s.msg || []).forEach(add)); });
const drawings = ['phone', 'laptop', 'tablet', 'tv', 'car', 'cable', 'box', 'both', 'always', 'mouse', 'list', 'cupboard', 'speaker', 'owner', 'manager', 'website', 'wifi', 'server', 'fine', 'fishy', 'chip', 'fan', 'screen', 'memory', 'storage', 'battery', 'keyboard'];
const shona = l => { const k = Object.keys(SN).find(x => plain(x) === l); return k ? SN[k] : l; };
const res = {}; [...lines].filter(l => !drawings.includes(l)).forEach(l => { const w = lang === 'sn' ? plain(shona(l)) : l; res[key(w, lang)] = w; }); process.stdout.write(JSON.stringify(res));
