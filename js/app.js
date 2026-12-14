/* Pine © 2026 Song-Alex. All rights reserved. 未经许可不得复制、修改、转载或商用。详见 LICENSE。 */
/* Pine — 调酒应用主程序（原生 JS，无需构建） */
(() => {
  'use strict';
  const D = window.PINE_DATA, W = window.PINE_WIKI;
  const COPYRIGHT = '© 2026 Song-Alex 保留所有权利';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uniq = a => [...new Set(a)];
  const fmt = n => (Math.round(n * 10) / 10).toString();

  // ---------------------------------------------------------------- 图标
  const P = {
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
    find: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bar: '<path d="M9 2h6M10 2v4l-2 3v12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9l-2-3V2"/><path d="M8 13h8"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    heart: '<path d="M12 20s-7-4.5-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
    heartf: '<path fill="currentColor" d="M12 20s-7-4.5-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
    flask: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4 2v-8z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.4 11h11.2L21 7H6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    party: '<path d="M4 20l5-14 9 9z"/><path d="M14 4l1-2M19 9l2-1M17 5l3-3"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-15-1 9-6 15-15 15z"/><path d="M5 19l8-8"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    drip: '<path d="M5 4h14l-4 7H9z"/><path d="M12 11v2"/><path d="M7 14h10v3a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z"/>',
    cup: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16M7 3c-1 1.5 1 2 0 3.5M11 3c-1 1.5 1 2 0 3.5"/>',
    bean: '<ellipse cx="12" cy="12" rx="6.5" ry="9" transform="rotate(35 12 12)"/><path d="M9 6c3 3 0 9 6 12"/>',
    swapmode: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3"/><path d="M8 9v6M11 9v6M13.5 9v6M16 9v6"/>',
    image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-8 8"/>',
    bottle: '<path d="M10 2h4v3l1.5 2.5V20a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V7.5L10 5z"/><path d="M8.5 12h7"/>',
    barrel: '<path d="M7 3h10c1.5 2.5 2 5.5 2 9s-.5 6.5-2 9H7c-1.5-2.5-2-5.5-2-9s.5-6.5 2-9z"/><path d="M5.4 8h13.2M5.4 16h13.2"/>',
    spark: '<path d="M12 3c.5 3.5 2.5 5.5 6 6-3.5.5-5.5 2.5-6 6-.5-3.5-2.5-5.5-6-6 3.5-.5 5.5-2.5 6-6z"/><path d="M19 15c.2 1.3.9 2 2.2 2.2-1.3.2-2 .9-2.2 2.2-.2-1.3-.9-2-2.2-2.2 1.3-.2 2-.9 2.2-2.2z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  };
  const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;
  const LOGO = `<svg viewBox="0 0 64 64"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c987"/><stop offset="1" stop-color="#c58a3c"/></linearGradient></defs><path d="M32 6 L46 24 H39 L50 38 H41 L52 52 H12 L23 38 H14 L25 24 H18 Z" fill="url(#lg)"/><rect x="29" y="52" width="6" height="7" rx="1.5" fill="#6fa585"/></svg>`;

  // ---------------------------------------------------------------- 存储
  const KEY = 'pine.v1';
  const DEF_SET = { unit: 'ml', theme: 'auto', flex: true, staples: true, brands: true, age: false };
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { store = {}; }
  store = Object.assign({ favs: [], notes: {}, rate: {}, made: {}, hist: [], bar: [], mine: [], party: [], tried: {}, bottles: [], photos: {} }, store);
  store.set = Object.assign({}, DEF_SET, store.set || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { toast('存储空间不可用，本次修改不会被保存'); } };

  // ---------------------------------------------------------------- 材料
  const ING = Object.fromEntries(D.ingredients.map(x => [x.id, x]));
  const KIDS = {};
  D.ingredients.forEach(x => { if (x.parent) (KIDS[x.parent] = KIDS[x.parent] || []).push(x.id); });
  const desc = id => (KIDS[id] || []).flatMap(k => [k, ...desc(k)]);
  const anc = id => { const out = []; let p = ING[id] && ING[id].parent; while (p) { out.push(p); p = ING[p].parent; } return out; };
  const CAT_L = Object.fromEntries(D.cats);
  const BASE_L = Object.fromEntries(D.bases);
  const ingName = id => (ING[id] || {}).zh || id;
  const EQUIV = { lime: 'lime_juice', lime_juice: 'lime', lemon: 'lemon_juice', lemon_juice: 'lemon', sugar: 'simple_syrup', simple_syrup: 'sugar' };
  // 可替换：同父级兄弟、父级、子级、配方给出的替代（strict 的材料不推荐兄弟替换）
  function swaps(id, extra = []) {
    const g = ING[id]; if (!g) return [];
    let out = [...extra, ...desc(id)];
    if (g.parent) {
      out.push(g.parent);
      if (!g.strict) out.push(...(KIDS[g.parent] || []).filter(k => !ING[k].strict));
    }
    if (EQUIV[id]) out.push(EQUIV[id]);
    return uniq(out).filter(x => x !== id && ING[x] && x !== 'citrus');
  }

  // ---------------------------------------------------------------- 标签
  const METHOD_ZH = { build: '兑和', stir: '搅拌', shake: '摇和', dry_shake: '干摇', throw: '抛酒', roll: '滚动', muddle: '捣压', blend: '搅打', float: '漂浮', swizzle: '旋搅', heat: '加热', carbonate: '充气' };
  const METHOD_EN = Object.fromEntries(W.methods.map(m => [m.id, m.en]));
  const methodL = m => `${METHOD_EN[m] || m} ${METHOD_ZH[m] || ''}`.trim();
  const GLASS = Object.fromEntries(W.glasses.map(g => [g.id, g]));
  const glassL = g => (GLASS[g] || {}).zh || '';
  const ICE_L = Object.fromEntries(W.ice.map(g => [g.id, g.zh]));
  const FAM = Object.fromEntries(D.families.map(f => [f.id, f]));
  const FLAVOR_L = { sour: '酸', sweet: '甜', bitter: '苦', fruity: '果香', herbal: '草本', floral: '花香', smoky: '烟熏', creamy: '奶香', coffee: '咖啡', spicy: '辛香', nutty: '坚果', savory: '咸鲜', fresh: '清爽', dry: '干爽', strong: '浓烈', hot: '热饮' };
  const STR_L = { zero: '无酒精', low: '低度', medium: '中度', strong: '高度' };
  const SRC_L = Object.assign({}, D.src, { mine: '我的配方' });
  const BASE_COLOR = { gin: '#cfe3e0', vodka: '#e5ebf0', rum: '#c98a3c', agave: '#d9cf82', whisky: '#b5651d', brandy: '#8e3b1d', baijiu: '#efe6c8', other: '#9cc13c', low: '#e0705e', zero: '#7fc6a4' };

  // ---------------------------------------------------------------- 计算
  const UNIT_ML = { ml: 1, dash: 0.8, drop: 0.05, bsp: 5, tsp: 5 };
  const SUGARS = new Set(['sugar', 'brown_sugar', 'sugar_cube']);
  function grams(x) { return x.unit === 'g' ? x.amt : x.unit === 'tsp' || x.unit === 'bsp' ? x.amt * 4 : x.unit === 'pc' ? x.amt * 4 : x.amt * 0.8; }
  function volOf(x, r) {
    const g = ING[x.i] || ING.other;
    if (x.unit === 'top') return ['mixer', 'wine'].includes(g.cat) ? (r && r.glass === 'highball' ? 100 : 60) : 0;
    if (x.amt == null) return 0;
    if (SUGARS.has(x.i)) return grams(x) * 0.6;
    if (UNIT_ML[x.unit]) return x.amt * UNIT_ML[x.unit];
    if (x.unit === 'g') return g.cat === 'syrup' ? x.amt * 0.7 : ['juice'].includes(g.cat) ? x.amt : 0;
    if (x.unit === 'pc' && (x.i === 'lime' || x.i === 'lemon')) return x.amt * 6;
    return 0;
  }
  const DIL = { shake: 0.28, dry_shake: 0.3, stir: 0.2, throw: 0.15, roll: 0.15, blend: 0.45, swizzle: 0.25, muddle: 0.15, build: 0.1, heat: 0, carbonate: 0.05, float: 0 };
  function analyze(r) {
    let vol = 0, alc = 0, sweet = 0, sour = 0, bitter = 0;
    for (const x of r.ings) {
      const g = ING[x.i] || ING.other, v = volOf(x, r);
      vol += v; alc += v * (g.abv || 0) / 100;
      sweet += SUGARS.has(x.i) && x.amt != null ? grams(x) * 1.5 : v * (g.sw || 0);
      sour += v * (g.so || 0);
      bitter += v * (g.bi || 0) * (g.cat === 'bitters' ? 3 : 1);
    }
    const ms = r.methods || [];
    let dil = Math.max(0, ...ms.map(m => DIL[m] ?? 0.1));
    if (r.ice === 'none' && ms.every(m => ['build', 'float', 'heat'].includes(m))) dil = 0;
    if (r.batch) dil = 0;
    let abv = vol ? alc / (vol * (1 + dil)) * 100 : 0;
    let abvSrc = '估算';
    if (r.abvSheet != null && !isNaN(r.abvSheet)) { abv = +r.abvSheet; abvSrc = '标注'; }
    const base = Math.max(vol, 1) / 100;
    return { vol, alc, abv, abvSrc, dil, sweet: sweet / base, sour: sour / base, bitter: bitter / base };
  }
  function inferTags(r, a) {
    const t = new Set(r.tags || []);
    const ids = r.ings.map(x => x.i), has = (...k) => k.some(i => ids.includes(i));
    const cats = ids.map(i => (ING[i] || {}).cat);
    if (a.sour >= 10) t.add('sour');
    if (a.sweet >= 14 || (a.sweet > 6 && a.sweet > a.sour * 1.4)) t.add('sweet');
    if (a.bitter >= 8) t.add('bitter');
    if (has('pineapple_juice', 'passion_puree', 'cranberry_juice', 'orange_juice', 'grapefruit_juice', 'peach_juice', 'grape_juice', 'apple_juice', 'pear_juice', 'strawberry', 'berries', 'raspberry_liqueur', 'blackberry_liqueur', 'cassis', 'peach_liqueur', 'melon_liqueur', 'banana_liqueur', 'apricot_liqueur', 'cherry_liqueur', 'lychee_liqueur', 'coconut_liqueur', 'coconut_cream', 'jam', 'passion_syrup', 'raspberry_syrup', 'yuzu_liqueur', 'umeshu', 'limoncello', 'sloe_gin', 'apple_liqueur', 'pear_liqueur')) t.add('fruity');
    if (has('chartreuse_green', 'chartreuse_yellow', 'benedictine', 'mint', 'basil', 'shiso', 'rosemary', 'absinthe', 'fernet', 'drambuie', 'menthe', 'pimms', 'gentian', 'cynar', 'mastiha')) t.add('herbal');
    if (has('mezcal', 'peated_scotch')) t.add('smoky');
    if (has('cream', 'milk', 'egg_yolk', 'egg', 'irish_cream', 'coconut_cream', 'yogurt', 'oat_milk') || (has('egg_white') && !t.has('sour'))) t.add('creamy');
    if (has('espresso', 'coffee', 'coffee_liqueur')) t.add('coffee');
    if (has('ginger', 'ginger_beer', 'ginger_ale', 'ginger_honey', 'chili', 'hot_sauce', 'cinnamon', 'cinnamon_syrup', 'pepper', 'allspice_dram', 'clove')) t.add('spicy');
    if (has('elderflower', 'violette', 'osmanthus', 'orange_flower_water', 'lychee_liqueur', 'elderflower_syrup')) t.add('floral');
    if (has('amaretto', 'orgeat', 'hazelnut_liqueur')) t.add('nutty');
    if (has('salt', 'tomato_juice', 'olive_brine', 'olive', 'worcestershire')) t.add('savory');
    if (cats.includes('mixer') && a.abv < 14 && !has('cola', 'milk')) t.add('fresh');
    if (a.abv >= 24) t.add('strong');
    if (a.sweet < 4 && a.sour < 4 && a.abv > 18) t.add('dry');
    if ((r.methods || []).includes('heat') || r.glass === 'hot' || r.hot) t.add('hot');
    return [...t];
  }
  const COLORS = {
    campari: ['#c8102e', 3], aperol: ['#f26b21', 3], aperitivo: ['#c8102e', 3], grenadine: ['#b0122b', 4], cranberry_juice: ['#b3243b', 2],
    tomato_juice: ['#b6311f', 3], raspberry_liqueur: ['#8a1538', 3], blackberry_liqueur: ['#4a0f2a', 4], cassis: ['#4a0f2a', 4], red_wine: ['#5a1222', 3],
    sweet_vermouth: ['#7a2e12', 2], coffee_liqueur: ['#2b160c', 4], espresso: ['#2b160c', 4], coffee: ['#3b1d0e', 3], cola: ['#3b1d0e', 3],
    orange_juice: ['#f0a020', 2], blood_orange_juice: ['#d2452b', 2], pineapple_juice: ['#f3d36b', 1.5], passion_puree: ['#f2b83b', 2], grapefruit_juice: ['#f4a38a', 1.5],
    menthe: ['#2e9e52', 4], chartreuse_green: ['#9cc13c', 3], chartreuse_yellow: ['#e3c84a', 2], melon_liqueur: ['#7cc142', 3], violette: ['#8d86c9', 3],
    curacao: ['#e7a33c', 1], cream: ['#f3ead8', 2], milk: ['#f3ead8', 2], irish_cream: ['#d9b98c', 2], coconut_cream: ['#f5f0e4', 2], egg_yolk: ['#f2cf5b', 2],
    bourbon: ['#b5651d', 1.2], rye: ['#b5651d', 1.2], scotch: ['#c07a2a', 1.2], peated_scotch: ['#c08a3a', 1], whisky: ['#b5651d', 1.2], irish: ['#c98a3c', 1],
    cognac: ['#9a4a1c', 1.2], brandy: ['#9a4a1c', 1.2], aged_rum: ['#9a541c', 1.2], dark_rum: ['#5e2c0c', 2], spiced_rum: ['#8a4a1a', 1.2], gold_rum: ['#c98a3c', 1],
    amaro: ['#4a2010', 2], averna: ['#3a180c', 2], fernet: ['#2b1a10', 2], montenegro: ['#b8642a', 1.5], cynar: ['#3a2410', 2], tea: ['#a0602a', 1.5],
    absinthe: ['#b7c98a', 1], sloe_gin: ['#8a1538', 3], cherry_liqueur: ['#6a0f1f', 3], maraschino: ['#efe9dc', .5], benedictine: ['#c8862e', 1],
    apricot_liqueur: ['#e3a04a', 1.5], amaretto: ['#b5651d', 1.2], drambuie: ['#c8862e', 1], honey_syrup: ['#e6b24c', .6], maple_syrup: ['#a8601c', 1],
    peach_juice: ['#f3b27a', 1.5], apple_juice: ['#e8c66a', 1], grape_juice: ['#5a1a4a', 3], lillet_blanc: ['#efd98a', .6], sparkling_wine: ['#f1e3a6', .6],
    yogurt: ['#f4efe6', 2], oat_milk: ['#eadcc0', 2], dubonnet: ['#5a1222', 3], beer: ['#e0a63a', 2], lime_juice: ['#e3ec9a', .4], lemon_juice: ['#f1ec9a', .4],
  };
  function colorOf(r) {
    let R = 0, G = 0, B = 0, wt = 0;
    for (const x of r.ings) {
      const c = COLORS[x.i]; if (!c) continue;
      const w = Math.max(volOf(x, r), 2) * c[1];
      const n = parseInt(c[0].slice(1), 16);
      R += (n >> 16) * w; G += ((n >> 8) & 255) * w; B += (n & 255) * w; wt += w;
    }
    if (!wt) return '#d8cfb6';
    // 清澈的部分把颜色往浅处拉
    const clear = r.ings.reduce((s, x) => s + (COLORS[x.i] ? 0 : volOf(x, r)), 0);
    const k = wt / (wt + clear * 0.35);
    const mix = (v, i) => Math.round(v / wt * k + [232, 226, 206][i] * (1 - k));
    return '#' + [mix(R, 0), mix(G, 1), mix(B, 2)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const shade = (hex, p) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v + (p < 0 ? v : 255 - v) * p))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const grad = c => `linear-gradient(155deg, ${shade(c, .25)} 0%, ${c} 45%, ${shade(c, -.55)} 100%)`;
  function basesOf(r) {
    const b = uniq(r.ings.filter(x => { const g = ING[x.i]; return g && g.base && (g.cat === 'spirit' || x.i === 'soju') && (volOf(x, r) >= 7.5 || x.unit === 'pc'); }).map(x => ING[x.i].base));
    return b;
  }

  // ---------------------------------------------------------------- 配方索引
  let ALL = [], BY = {}, META = new Map();
  function reindex() {
    ALL = [...D.recipes, ...store.mine.map(m => Object.assign({ src: 'mine' }, m))];
    BY = Object.fromEntries(ALL.map(r => [r.id, r]));
    META = new Map();
    for (const r of ALL) {
      const a = analyze(r);
      let bases = basesOf(r);
      if (!bases.length) bases = [a.abv < 0.5 && !r.abvSheet ? 'zero' : 'low'];
      if (r.abvSheet === 0) bases = ['zero'];
      const strength = a.abv < 0.5 ? 'zero' : a.abv < 12 ? 'low' : a.abv < 22 ? 'medium' : 'strong';
      const ids = new Set(r.ings.map(x => x.i));
      const text = [r.zh, r.en, r.by, ...r.ings.map(x => ingName(x.i) + ' ' + (x.raw || '')), r.garnish].join(' ').toLowerCase();
      const tags = inferTags(r, a);
      META.set(r.id, { a, bases, strength, tags, color: colorOf(r), ids, text, allergens: allergensOf(r), occ: occasionsOf(r, a, tags, strength) });
    }
    // 配方有增改（我的配方）时，Pine 助手的检索索引下次用时重建
    if (typeof ASSISTANT !== 'undefined' && ASSISTANT) ASSISTANT.resetIndex();
  }
  // 过敏原：按材料及原料名/自制做法文字判断（奶洗工艺也会残留乳成分）
  const ALLERGEN_L = { egg: '蛋', dairy: '乳制品', nuts: '坚果', caffeine: '咖啡因' };
  const TRY_L = { want: '想试', liked: '喜欢', disliked: '不喜欢', none: '还没试过' };
  function allergensOf(r) {
    const ids = r.ings.map(x => x.i);
    const txt = r.ings.map(x => x.raw || '').join(' ') + ' ' + (r.preps || []).map(p => p.name + p.how).join(' ');
    const out = new Set();
    if (ids.some(i => ['egg_white', 'egg_yolk', 'egg'].includes(i)) || /蛋/.test(txt)) out.add('egg');
    if (ids.some(i => ['cream', 'milk', 'yogurt', 'irish_cream'].includes(i)) || /牛奶|奶油|酸奶|乳清|奶酪|芝士|黄油|酥油|奶洗|奶泡|milk|cream|yogurt/i.test(txt)) out.add('dairy');
    if (ids.some(i => ['orgeat', 'hazelnut_liqueur'].includes(i)) || /杏仁|榛子|花生|核桃|开心果|夏威夷果|碧根果|松子|almond|hazelnut|peanut/i.test(txt)) out.add('nuts');
    if (ids.some(i => ['espresso', 'coffee', 'coffee_liqueur', 'tea'].includes(i)) || /咖啡|茶/.test(txt)) out.add('caffeine');
    return [...out];
  }
  // 场合与季节（按风味、酒精度与酒系推断）
  const OCC_L = { aperitif: '餐前开胃', digestif: '餐后', nightcap: '睡前', brunch: '早午餐', party: '派对', summer: '夏日', winter: '冬日' };
  function occasionsOf(r, a, tags, strength) {
    const o = new Set(), f = r.family, ids = r.ings.map(x => x.i);
    if (strength !== 'zero' && a.abv < 20 && !tags.includes('creamy') && (tags.includes('bitter') || tags.includes('dry') || ['spritz', 'negroni', 'martini'].includes(f))) o.add('aperitif');
    if (strength !== 'zero' && (['flip', 'duo'].includes(f) || tags.includes('coffee') || tags.includes('nutty') || (tags.includes('herbal') && a.abv > 20 && !tags.includes('sour')))) o.add('digestif');
    if (a.abv >= 24 && ['oldfashioned', 'martini', 'duo'].includes(f) && !tags.includes('fresh')) o.add('nightcap');
    if ((ids.includes('sparkling_wine') && ids.some(i => ['orange_juice', 'peach_juice', 'grapefruit_juice'].includes(i))) || ids.includes('tomato_juice')) o.add('brunch');
    if (['highball', 'fizz', 'tiki', 'spritz', 'punch', 'mule'].includes(f) && a.abv < 16) o.add('party');
    if (!tags.includes('hot') && (tags.includes('fresh') || r.ice === 'crushed' || f === 'tiki' || (tags.includes('sour') && tags.includes('fruity')))) o.add('summer');
    if (tags.includes('hot') || (tags.includes('spicy') && (tags.includes('creamy') || a.abv > 22)) || (tags.includes('creamy') && f === 'flip')) o.add('winter');
    return [...o];
  }
  const M = r => META.get(r.id);

  // ---------------------------------------------------------------- 吧台匹配
  let BAR = new Set(store.bar);
  // 替代宽容度：strict 只认同一材料及其细分/大类；common 允许同类替代；loose 再放宽到同一大家族（如黑麦↔苏格兰）
  if (!store.set.tol) store.set.tol = store.set.flex === false ? 'strict' : 'common';
  const TOL_L = { strict: '严格', common: '常见替代', loose: '宽松' };
  function ingMatch(x, bar = BAR) {
    const g = ING[x.i] || ING.other, tol = store.set.tol;
    if (x.opt) return { s: 'skip' };
    if (store.set.staples && (g.staple || ['water', 'salt', 'pepper'].includes(x.i))) return { s: 'ok' };
    if (bar.has(x.i)) return { s: 'ok' };
    if (EQUIV[x.i] && bar.has(EQUIV[x.i])) return { s: 'ok', by: EQUIV[x.i] };
    const d = desc(x.i).find(k => bar.has(k)); if (d) return { s: 'ok', by: d };
    const a = anc(x.i).find(k => bar.has(k));
    if (a) return g.strict ? (tol === 'strict' ? { s: 'miss' } : { s: 'sub', by: a }) : { s: 'ok', by: a };
    if (tol === 'strict') return { s: 'miss' };
    const alt = (x.alts || []).find(k => bar.has(k)); if (alt) return { s: 'sub', by: alt };
    if (g.parent && (!g.strict || tol === 'loose')) {
      const sib = desc(g.parent).find(k => bar.has(k) && (tol === 'loose' || !ING[k].strict)); if (sib) return { s: 'sub', by: sib };
    }
    if (tol === 'loose') {
      const top = [x.i, ...anc(x.i)].pop();
      const fam = desc(top).find(k => bar.has(k)); if (fam) return { s: 'sub', by: fam };
    }
    return { s: 'miss' };
  }
  const ingStatus = x => ingMatch(x).s;
  function barCheck(r, bar = BAR) {
    const miss = [], sub = [], pairs = [];
    for (const x of r.ings) { const m = ingMatch(x, bar); if (m.s === 'miss') miss.push(x.i); else if (m.s === 'sub') { sub.push(x.i); pairs.push([m.by, x.i]); } }
    return { miss: uniq(miss), sub: uniq(sub), pairs };
  }
  const subText = c => c.pairs.map(([by, i]) => `用${ingName(by)}代替${ingName(i)}`).join('；');
  function barSummary() {
    const can = [], one = [], two = [], buy = {}, near = [];
    if (!BAR.size) return { can, one, two, buy: [], near };
    for (const r of ALL) {
      const c = barCheck(r);
      if (!c.miss.length) can.push(r); else if (c.miss.length === 1) { one.push(r); buy[c.miss[0]] = (buy[c.miss[0]] || 0) + 1; } else if (c.miss.length === 2) two.push(r);
      if (c.miss.length && c.miss.length <= 3) { near.push(c.miss); c.miss.forEach(i => { buy[i] = buy[i] || 0; }); }
    }
    return { can, one, two, near, buy: Object.entries(buy).sort((a, b) => b[1] - a[1]).slice(0, 12) };
  }

  // ---------------------------------------------------------------- 用量显示
  function amtText(x, mult = 1) {
    if (x.unit === 'top') return '加满';
    if (x.amt == null) return x.text && x.text.length < 6 ? x.text : '适量';
    const u = store.set.unit;
    const a = x.amt * mult, mx = x.max ? x.max * mult : null;
    const num = v => {
      if (x.unit === 'ml' && u === 'oz') { const oz = v / 30; const q = Math.round(oz * 4) / 4; return (q === Math.floor(q) ? q : q.toFixed(2).replace(/0$/, '')) ; }
      return fmt(v);
    };
    const UNIT = { ml: u === 'oz' ? 'oz' : 'ml', dash: 'dash', drop: '滴', bsp: '吧勺', tsp: '茶匙', g: 'g', pc: '' };
    let unit = UNIT[x.unit] ?? '';
    if (x.unit === 'pc') { const m = (x.text || '').match(/[块片个颗根瓣枝撮份杯半]/); unit = m ? m[0] : '个'; }
    const range = x.min != null ? `${num(x.min * mult)}~${num((x.max || x.amt) * mult)}` : mx ? `${num(a)}~${num(mx)}` : num(a);
    return range + ' ' + unit;
  }

  // ---------------------------------------------------------------- 酒杯图
  const GL = {
    cocktail: ['M10 15 L90 15 L52 62 L48 62 Z', 'M50 62 V105 M32 108 H68', 24],
    coupe: ['M12 30 Q12 62 50 64 Q88 62 88 30 Z', 'M50 64 V106 M32 108 H68', 37],
    nicknora: ['M24 18 Q22 64 50 66 Q78 64 76 18 Z', 'M50 66 V106 M32 108 H68', 30],
    rocks: ['M18 50 L82 50 L78 108 L22 108 Z', '', 64],
    highball: ['M28 10 L72 10 L70 112 L30 112 Z', '', 24],
    flute: ['M38 8 L62 8 Q64 60 50 72 Q36 60 38 8 Z', 'M50 72 V108 M36 110 H64', 18],
    wine: ['M22 12 Q18 66 50 70 Q82 66 78 12 Z', 'M50 70 V107 M32 109 H68', 38],
    margarita: ['M8 18 L92 18 Q80 40 62 42 Q56 44 56 54 Q56 62 50 64 Q44 62 44 54 Q44 44 38 42 Q20 40 8 18 Z', 'M50 64 V106 M32 108 H68', 24],
    tiki: ['M26 12 L74 12 Q80 60 72 110 L28 110 Q20 60 26 12 Z', '', 22],
    hurricane: ['M30 8 L70 8 Q58 40 66 70 Q72 92 56 98 L44 98 Q28 92 34 70 Q42 40 30 8 Z', 'M50 98 V108 M34 110 H66', 20],
    mug: ['M18 28 L72 28 L72 110 L18 110 Z', 'M72 45 Q94 45 94 70 Q94 92 72 92', 40],
    julep: ['M24 20 L76 20 L72 110 L28 110 Z', '', 26],
    hot: ['M22 40 L76 40 L72 106 L26 106 Z', 'M76 52 Q92 52 90 72 Q88 90 73 90', 50],
    shot: ['M32 58 L68 58 L64 108 L36 108 Z', '', 66],
    snifter: ['M30 22 Q12 50 24 70 Q36 82 50 82 Q64 82 76 70 Q88 50 70 22 Z', 'M50 82 V106 M34 108 H66', 56],
    special: ['M32 18 Q20 30 22 60 Q24 100 50 108 Q76 100 78 60 Q80 30 68 18 Z', '', 38],
  };
  let glId = 0;
  function glassSvg(g, color, cls = 'glass-art') {
    const s = GL[g] || GL.rocks; const id = 'gc' + (++glId);
    return `<svg class="${cls}" viewBox="0 0 100 125"><defs><clipPath id="${id}"><path d="${s[0]}"/></clipPath></defs>
      <rect x="0" y="${s[2]}" width="100" height="125" fill="${color}" opacity=".92" clip-path="url(#${id})"/>
      <path d="${s[0]}" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.9)" stroke-width="2.4" stroke-linejoin="round"/>
      ${s[1] ? `<path d="${s[1]}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.4" stroke-linecap="round"/>` : ''}</svg>`;
  }

  // ---------------------------------------------------------------- 通用 UI
  let toastT;
  function toast(msg, onClick) {
    let el = $('.toast'); if (el) el.remove();
    el = document.createElement('div'); el.className = 'toast'; el.innerHTML = msg;
    if (onClick) el.onclick = onClick;
    document.body.appendChild(el); clearTimeout(toastT);
    toastT = setTimeout(() => el.remove(), onClick ? 9000 : 2200);
  }
  function sheet(html, onMount) {
    closeSheet();
    const m = document.createElement('div'); m.className = 'sheet-mask';
    const s = document.createElement('div'); s.className = 'sheet'; s.innerHTML = '<div class="grab"></div>' + html;
    m.onclick = closeSheet;
    document.body.append(m, s);
    requestAnimationFrame(() => { m.classList.add('show'); s.classList.add('show'); });
    onMount && onMount(s);
    return s;
  }
  function closeSheet() {
    $$('.sheet-mask,.sheet').forEach(e => { e.classList.remove('show'); setTimeout(() => e.remove(), 220); });
  }
  const tagsHtml = (tags, n = 4) => tags.slice(0, n).map(t => `<span class="tag">${FLAVOR_L[t] || t}</span>`).join('');
  function card(r, extra = '') {
    const m = M(r);
    const ings = uniq(r.ings.filter(x => !['herb', 'fruit', 'other'].includes((ING[x.i] || {}).cat) || x.unit === 'ml').map(x => ingName(x.i))).slice(0, 5).join(' · ');
    const pt = photosOf(r.id)[0];
    return `<a class="rc" href="#/r/${encodeURIComponent(r.id)}">
      <div class="sw" style="background:${grad(m.color)}">${pt ? `<img class="sw-img" src="${esc(pt.t || pt.f)}" loading="lazy" decoding="async" alt="">` : ''}</div>
      <div class="grow"><div class="t"><b>${esc(r.zh)}</b><i>${esc(r.en || '')}</i></div>
      <div class="ings">${esc(ings)}</div>
      <div class="tags">${r.src !== 'classic' ? `<span class="tag gold">${r.src === 'mine' ? '我的' : '特调'}</span>` : ''}${(r.methods || []).slice(0, 2).map(x => `<span class="tag pine">${METHOD_EN[x] || x}</span>`).join('')}${tagsHtml(m.tags, 2)}</div>${extra}</div>
      <div class="abv"><b>${m.a.abv < 0.5 ? '0' : fmt(m.a.abv)}%</b><span>${STR_L[m.strength]}</span></div></a>`;
  }
  const topbar = (title, back = true, right = '') => `<div class="topbar">${back ? `<button class="back" data-act="back">${ic('back')}</button>` : ''}<h1>${title}</h1>${right}</div>`;

  // ---------------------------------------------------------------- 路由
  const ROUTES = [];
  const route = (re, fn, tab) => ROUTES.push({ re, fn, tab });
  let lastHash = '';
  // 三种模式：launch 启动选择页 / cocktail 调酒 / coffee 咖啡（路由以 /c 开头）
  const modeOf = path => path === '/' ? 'launch' : /^\/c(\/|$)/.test(path) ? 'coffee' : 'cocktail';
  const TABS = {
    cocktail: [['home', '#/home', '发现', 'home'], ['find', '#/search', '找酒', 'find'], ['barrel', '#/spirits', '基酒', 'spirits'], ['bar', '#/bar', '吧台', 'bar'], ['book', '#/wiki', '百科', 'wiki'], ['user', '#/me', '我的', 'me']],
    coffee: [['home', '#/c', '首页', 'c-home'], ['drip', '#/c/brew', '冲煮', 'c-brew'], ['cup', '#/c/drinks', '饮品', 'c-drinks'], ['bean', '#/c/beans', '豆子', 'c-beans'], ['book', '#/c/wiki', '百科', 'c-wiki'], ['user', '#/c/me', '我的', 'c-me']],
  };
  let curMode = '';
  function setMode(mode) {
    if (mode === curMode) return;
    curMode = mode;
    document.documentElement.dataset.mode = mode;
    $('#tabs').innerHTML = (TABS[mode] || []).map(([i, h, l, t]) => `<a href="${h}" data-tab="${t}">${ic(i)}<span>${l}</span></a>`).join('');
    $('#tabs').classList.toggle('hide', !TABS[mode]);
    applyTheme();
    if (mode === 'cocktail') ageGate(); else { const g = $('.age-gate'); g && g.remove(); }
  }
  function render() {
    const h = location.hash.slice(1) || '/';
    let [path, qs] = h.split('?');
    path = path.split('#')[0];
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    for (const r of ROUTES) {
      const m = path.match(r.re);
      if (m) {
        const app = $('#app');
        stopTimers();
        setMode(modeOf(path));
        app.innerHTML = `<div class="page">${r.fn(m.slice(1).map(decodeURIComponent), q)}</div>`;
        $$('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === r.tab));
        if (h !== lastHash && !h.startsWith('/search')) window.scrollTo(0, 0);
        lastHash = h;
        AFTER.forEach(f => f()); AFTER.length = 0;
        if (window.PineVision && app.querySelector('img[data-img]')) window.PineVision.img.hydrate(app);
        return;
      }
    }
    location.hash = '#/';
  }
  const AFTER = [];
  const after = f => AFTER.push(f);
  const go = h => { location.hash = h; };

  // ================================================================= 发现
  let pickId = null;
  function randomPick(pool) {
    pool = pool && pool.length ? pool : ALL.filter(r => r.src !== 'mine' && !r.batch);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  // ================================================================= 启动选择页
  route(/^\/$/, () => `<div class="launch">
      <div class="launch-head">${LOGO}<h1 class="serif">Pine</h1><p>今天想喝点什么？</p></div>
      <a class="launch-card lc-cocktail" href="#/home">
        <svg viewBox="0 0 120 120" class="lc-art"><path d="M22 28h76L62 70v26M42 100h40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 40h52L60 66z" fill="currentColor" opacity=".35"/><circle cx="84" cy="22" r="7" fill="none" stroke="currentColor" stroke-width="3"/></svg>
        <div><b class="serif">Cocktail</b><span>调酒 · 配方 · 吧台 · 基酒百科</span></div><i>›</i></a>
      <a class="launch-card lc-coffee" href="#/c">
        <svg viewBox="0 0 120 120" class="lc-art"><path d="M24 50h60v18a26 26 0 0 1-26 26h-8a26 26 0 0 1-26-26z" fill="currentColor" opacity=".35"/><path d="M24 50h60v18a26 26 0 0 1-26 26h-8a26 26 0 0 1-26-26zM84 56h6a10 10 0 0 1 0 20h-8M18 104h78" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 22c-6 8 6 10 0 20M58 18c-6 8 6 10 0 20" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>
        <div><b class="serif">Coffee</b><span>咖啡 · 冲煮 · 饮品 · 豆子百科</span></div><i>›</i></a>
      <p class="faint" style="text-align:center;margin-top:18px">两个板块的收藏和记录都只保存在这台设备上</p></div>`, 'none');

  route(/^\/home$/, () => {
    if (!pickId || !BY[pickId]) pickId = randomPick().id;
    const p = BY[pickId], pm = M(p);
    const hr = new Date().getHours();
    const greet = hr < 5 ? '夜深了，来杯睡前酒？' : hr < 11 ? '早上好，今天也要清醒地微醺' : hr < 17 ? '下午好，来点开胃的？' : hr < 21 ? '晚上好，吧台已就绪' : '夜色正好，来一杯';
    const bs = barSummary();
    const colls = [['classic', '经典鸡尾酒', '历久弥新的标准配方'], ['signature', '创意特调', '浸泡 · 奶洗 · 低温慢煮']];
    const smart = [['easy', '新手入门', '≤4 种材料，无需自制'], ['fresh', '清爽气泡', '高球 · 菲士 · Spritz'], ['aperitif', '餐前开胃', '低度 · 微苦 · 起泡'],
      ['dessert', '餐后甜点', '奶香 · 咖啡 · 坚果'], ['zero', '无酒精', '人人都能喝'], ['hot', '热饮', '冬日暖身']];
    return `<div class="hello"><div class="logo">${LOGO}<h1 class="serif">Pine</h1><a class="mode-switch" href="#/c">${ic('swapmode')}Coffee</a></div><p>${greet}</p></div>
      <div class="row"><a class="search grow" href="#/search?focus=1">${ic('find')}<input placeholder="搜酒名、材料、品牌…" readonly tabindex="-1"></a>${ASSISTANT ? `<button class="icon-btn" data-act="assist" title="问 Pine">${ic('spark')}</button>` : ''}<button class="icon-btn" data-act="scan-cocktail" title="识图">${ic('camera')}</button></div>
      <div class="gap"></div>
      <div class="hero-pick" style="background:${grad(pm.color)}" data-act="open" data-id="${esc(p.id)}">
        <span class="lbl">今晚来一杯</span>
        <button class="shuffle" data-act="shuffle">${ic('shuffle')}换一杯</button>
        ${glassSvg(p.glass, 'rgba(255,255,255,.35)')}
        <h2 class="serif">${esc(p.zh)}</h2><div class="en">${esc(p.en || '')}</div>
        <div class="meta">${fmt(pm.a.abv)}% · ${(p.methods || []).map(x => METHOD_EN[x]).join(' + ')} · ${glassL(p.glass) || '—'}</div>
      </div>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="motion">${ic('phone')}摇一摇换酒</button><button class="btn sm" data-act="quiz">${ic('quiz')}帮我选一杯</button></div>

      <div class="sec-title"><h2>按基酒</h2><a href="#/search">全部筛选 ›</a></div>
      <div class="grid-base">${D.bases.map(([id, zh]) => `<a href="#/search?base=${id}"><span class="dot" style="background:${BASE_COLOR[id]}"></span>${zh.split('/')[0]}</a>`).join('')}</div>

      <div class="sec-title"><h2>按调制方法</h2></div>
      <div class="chips scroll">${['build', 'stir', 'shake', 'throw', 'roll', 'muddle', 'blend', 'float', 'swizzle', 'heat'].map(m => `<a class="chip" href="#/search?method=${m}">${methodL(m)}</a>`).join('')}</div>
      <div class="sec-title"><h2>想要的味道</h2></div>
      <div class="chips scroll">${Object.entries(FLAVOR_L).map(([k, v]) => `<a class="chip" href="#/search?flavor=${k}">${v}</a>`).join('')}</div>
      <div class="sec-title"><h2>酒精度</h2></div>
      <div class="chips scroll">${Object.entries(STR_L).map(([k, v]) => `<a class="chip" href="#/search?str=${k}">${v}</a>`).join('')}</div>

      <div class="sec-title"><h2>我的吧台</h2><a href="#/bar">管理 ›</a></div>
      <a class="card bar-cta" href="#/bar" style="color:inherit">
        ${BAR.size ? `<div class="num">${bs.can.length}</div><div class="grow"><b>款现在就能调</b><div class="faint">还有 ${bs.one.length} 款只差 1 样材料</div></div>` :
        `<div class="num">${ic('bar')}</div><div class="grow"><b>告诉 Pine 你有哪些酒</b><div class="faint">按库存找出能调的鸡尾酒和采购建议</div></div>`}<span class="muted">›</span></a>

      <div class="sec-title"><h2>精选合集</h2></div>
      <div class="collections">${colls.map(([k, t, s]) => `<a class="coll" href="#/search?src=${k}"><b>${t}</b><span>${s} · ${ALL.filter(r => r.src === k).length} 款</span></a>`).join('')}
        ${smart.map(([k, t, s]) => `<a class="coll" href="#/search?smart=${k}"><b>${t}</b><span>${s}</span></a>`).join('')}</div>

      <div class="sec-title"><h2>配方骨架</h2><a href="#/wiki/families">全部 ›</a></div>
      <div class="chips scroll">${D.families.filter(f => f.slots.length).map(f => `<a class="chip" href="#/wiki/families#${f.id}">${f.zh}</a>`).join('')}</div>
      <p class="faint" style="margin-top:22px;text-align:center">理性饮酒 · 未成年人请勿饮酒 · 共收录 ${ALL.length} 款<br><a href="#/legal" style="color:inherit">${COPYRIGHT}</a></p>`;
  }, 'home');

  // ================================================================= 找酒（筛选）
  const F = newFilter();
  function newFilter() { return { q: '', base: new Set(), baseAll: false, src: new Set(), method: new Set(), fin: new Set(), fout: new Set(), glass: new Set(), fam: new Set(), str: new Set(), ingIn: [], ingOut: [], abvMin: 0, abvMax: 45, can: false, noPrep: false, fav: false, smart: '', sort: 'def', occ: new Set(), noAlg: new Set(), tried: '' }; }
  function applyQuery(q) {
    if (!Object.keys(q).length || q.focus) return;
    Object.assign(F, newFilter());
    // 多个值用逗号分隔（Pine 助手生成的链接会组合多个条件）
    const L = k => (q[k] ? q[k].split(',').filter(Boolean) : []);
    L('base').forEach(x => F.base.add(x));
    L('method').forEach(x => F.method.add(x));
    L('flavor').forEach(x => F.fin.add(x));
    L('noflavor').forEach(x => F.fout.add(x));
    if (q.src) F.src.add(q.src);
    if (q.fam) F.fam.add(q.fam);
    L('str').forEach(x => F.str.add(x));
    L('ing').forEach(x => F.ingIn.push(x));
    L('noing').forEach(x => F.ingOut.push(x));
    if (q.glass) F.glass.add(q.glass);
    if (q.smart) F.smart = q.smart;
    if (q.q) F.q = q.q;
    if (q.fav) F.fav = true;
    if (q.can) F.can = true;
    L('occ').forEach(x => F.occ.add(x));
    L('noalg').forEach(x => F.noAlg.add(x));
    if (q.tried) F.tried = q.tried;
  }
  function matchIng(m, id) { return m.ids.has(id) || desc(id).some(d => m.ids.has(d)); }
  function runFilter() {
    const q = F.q.trim().toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    let out = [];
    for (const r of ALL) {
      const m = M(r);
      if (F.src.size && !F.src.has(r.src)) continue;
      if (F.base.size && !(F.baseAll ? [...F.base].every(b => m.bases.includes(b)) : m.bases.some(b => F.base.has(b)))) continue;
      if (F.method.size && !(r.methods || []).some(x => F.method.has(x))) continue;
      if (F.fin.size && ![...F.fin].every(t => m.tags.includes(t))) continue;
      if (F.fout.size && [...F.fout].some(t => m.tags.includes(t))) continue;
      if (F.glass.size && !F.glass.has(r.glass)) continue;
      if (F.fam.size && !F.fam.has(r.family)) continue;
      if (F.str.size && !F.str.has(m.strength)) continue;
      if (m.a.abv < F.abvMin - 0.01 || (F.abvMax < 45 && m.a.abv > F.abvMax + 0.01)) continue;
      if (F.ingIn.some(id => !matchIng(m, id))) continue;
      if (F.ingOut.some(id => matchIng(m, id))) continue;
      if (F.noPrep && r.ings.some(x => x.prep)) continue;
      if (F.fav && !store.favs.includes(r.id)) continue;
      if (F.occ.size && ![...F.occ].some(o => m.occ.includes(o))) continue;
      if (F.noAlg.size && m.allergens.some(x => F.noAlg.has(x))) continue;
      if (F.tried && (F.tried === 'none' ? store.tried[r.id] : store.tried[r.id] !== F.tried)) continue;
      if (F.can && barCheck(r).miss.length) continue;
      if (F.smart === 'easy' && (r.ings.filter(x => !x.opt).length > 4 || r.ings.some(x => x.prep) || r.batch)) continue;
      if (F.smart === 'zero' && m.strength !== 'zero') continue;
      if (F.smart === 'hot' && !m.tags.includes('hot')) continue;
      if (F.smart === 'fresh' && !(['highball', 'fizz', 'spritz', 'mule'].includes(r.family) && m.a.abv < 15)) continue;
      if (F.smart === 'aperitif' && !(m.a.abv < 18 && m.strength !== 'zero' && (m.tags.includes('bitter') || ['spritz', 'negroni'].includes(r.family) || ['vermouth'].includes((ING[r.ings[0].i] || {}).cat)))) continue;
      if (F.smart === 'dessert' && !(m.strength !== 'zero' && ['creamy', 'coffee', 'nutty'].some(t => m.tags.includes(t)) && !m.tags.includes('fresh'))) continue;
      let score = 0;
      if (terms.length) {
        let ok = true;
        for (const t of terms) {
          const name = (r.zh + ' ' + (r.en || '')).toLowerCase();
          if (name.startsWith(t)) score += 10; else if (name.includes(t)) score += 6;
          else if (m.text.includes(t) || r.ings.some(x => (ING[x.i].aliases || []).concat(ING[x.i].brands || [], [ING[x.i].en]).join(' ').toLowerCase().includes(t))) score += 2;
          else { ok = false; break; }
        }
        if (!ok) continue;
      }
      out.push([r, score]);
    }
    const s = F.sort;
    const hist = store.hist;
    out.sort((A, B) => {
      const a = A[0], b = B[0];
      if (s === 'name') return a.zh.localeCompare(b.zh, 'zh');
      if (s === 'abvUp') return M(a).a.abv - M(b).a.abv;
      if (s === 'abvDown') return M(b).a.abv - M(a).a.abv;
      if (s === 'few') return a.ings.length - b.ings.length;
      if (s === 'recent') return (hist.indexOf(a.id) + 1 || 1e4) - (hist.indexOf(b.id) + 1 || 1e4);
      return B[1] - A[1];
    });
    return out.map(x => x[0]);
  }
  function activeChips() {
    const c = [];
    F.base.forEach(v => c.push(['base', v, BASE_L[v]]));
    F.src.forEach(v => c.push(['src', v, SRC_L[v]]));
    F.method.forEach(v => c.push(['method', v, methodL(v)]));
    F.fin.forEach(v => c.push(['fin', v, '要' + FLAVOR_L[v]]));
    F.fout.forEach(v => c.push(['fout', v, '不要' + FLAVOR_L[v]]));
    F.glass.forEach(v => c.push(['glass', v, glassL(v)]));
    F.fam.forEach(v => c.push(['fam', v, FAM[v].zh]));
    F.str.forEach(v => c.push(['str', v, STR_L[v]]));
    F.ingIn.forEach(v => c.push(['ingIn', v, '含 ' + ingName(v)]));
    F.ingOut.forEach(v => c.push(['ingOut', v, '不含 ' + ingName(v)]));
    if (F.abvMin > 0 || F.abvMax < 45) c.push(['abv', '', `${F.abvMin}%~${F.abvMax >= 45 ? '45%+' : F.abvMax + '%'}`]);
    if (F.can) c.push(['can', '', '吧台能调']);
    if (F.noPrep) c.push(['noPrep', '', '无需自制']);
    if (F.fav) c.push(['fav', '', '我的收藏']);
    F.occ.forEach(v => c.push(['occ', v, OCC_L[v]]));
    F.noAlg.forEach(v => c.push(['noAlg', v, '不含' + ALLERGEN_L[v]]));
    if (F.tried) c.push(['tried', '', TRY_L[F.tried]]);
    if (F.smart) c.push(['smart', '', { easy: '新手入门', zero: '无酒精', hot: '热饮', fresh: '清爽气泡', aperitif: '餐前开胃', dessert: '餐后甜点' }[F.smart]]);
    return c;
  }
  const PAGE = 40;
  let shown = PAGE;
  route(/^\/search$/, (_, q) => {
    applyQuery(q); shown = PAGE;
    if (q.focus || Object.keys(q).length) after(() => history.replaceState(null, '', '#/search'));
    if (q.focus) after(() => $('#q').focus());
    after(bindSearch);
    return `<div class="filter-bar">
      <div class="row"><label class="search grow">${ic('find')}<input id="q" type="search" placeholder="酒名 / 材料 / 品牌，空格分隔多个" value="${esc(F.q)}" enterkeyhint="search" autocomplete="off"></label>
      <button class="icon-btn" data-act="scan-cocktail" title="识图">${ic('camera')}</button><button class="icon-btn" data-act="filters">${ic('filter')}</button></div>
      <div class="chips scroll" id="active"></div></div>
      <div class="result-head"><span id="count"></span>
      <select id="sort">${[['def', '默认排序'], ['name', '按名称'], ['abvUp', '酒精度 低→高'], ['abvDown', '酒精度 高→低'], ['few', '材料少优先'], ['recent', '最近看过']].map(([k, v]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="list" id="results"></div><div id="more"></div>`;
  }, 'find');
  function bindSearch() {
    const q = $('#q');
    let t;
    q.oninput = () => { clearTimeout(t); t = setTimeout(() => { F.q = q.value; shown = PAGE; drawResults(); }, 120); };
    q.onkeydown = e => { if (e.key === 'Enter') q.blur(); };
    $('#sort').onchange = e => { F.sort = e.target.value; drawResults(); };
    drawResults();
  }
  function drawResults() {
    const res = runFilter();
    const ac = activeChips();
    $('#active').innerHTML = ac.length ? ac.map(([k, v, l]) => `<button class="chip sm on" data-act="unf" data-k="${k}" data-v="${esc(v)}">${esc(l)}<span class="x">×</span></button>`).join('') + `<button class="chip sm" data-act="unf" data-k="all">清除全部</button>` : '';
    $('#active').classList.toggle('hide', !ac.length);
    $('#count').textContent = `共 ${res.length} 款`;
    $('#results').innerHTML = res.length ? res.slice(0, shown).map(r => {
      let extra = '';
      if (BAR.size && (F.can || ac.length === 0)) { const c = barCheck(r); if (c.miss.length && c.miss.length <= 2) extra = `<div class="miss">缺：${c.miss.map(ingName).join('、')}</div>`; }
      return card(r, extra);
    }).join('') : emptyHint();
    $('#more').innerHTML = res.length > shown ? `<button class="btn block" data-act="more" style="margin-top:12px">再显示 ${Math.min(PAGE, res.length - shown)} 款（剩 ${res.length - shown}）</button>` : '';
  }
  function emptyHint() {
    let tip = '';
    if (F.abvMin > 0 || F.abvMax < 45) { const keep = [F.abvMin, F.abvMax]; F.abvMin = 0; F.abvMax = 45; const n = runFilter().length; [F.abvMin, F.abvMax] = keep; if (n) tip = `放宽酒精度范围后有 ${n} 款`; }
    if (!tip && F.fin.size > 1) tip = '试试减少口味条件';
    if (!tip && F.can) tip = '去吧台再添几种材料，或关闭“吧台能调”';
    return `<div class="empty">${ic('find')}<p>没有找到符合条件的鸡尾酒</p><p class="faint">${tip}</p></div>`;
  }
  function filterSheet() {
    const chipSet = (key, items) => items.map(([v, l]) => `<button class="chip ${F[key].has(v) ? 'on' : ''}" data-fk="${key}" data-fv="${v}">${esc(l)}</button>`).join('');
    const flavorChips = Object.entries(FLAVOR_L).map(([k, v]) => `<button class="chip ${F.fin.has(k) ? 'on' : F.fout.has(k) ? 'no' : ''}" data-flv="${k}">${v}</button>`).join('');
    const usedGlass = uniq(ALL.map(r => r.glass).filter(Boolean));
    const s = sheet(`<h3>筛选</h3>
      <div class="fgroup"><h4>基酒 <small><label><input type="checkbox" id="baseAll" ${F.baseAll ? 'checked' : ''}> 必须全部包含</label></small></h4><div class="chips">${chipSet('base', D.bases)}</div></div>
      <div class="fgroup"><h4>调制方法</h4><div class="chips">${chipSet('method', Object.keys(METHOD_ZH).map(m => [m, methodL(m)]))}</div></div>
      <div class="fgroup"><h4>酒精度 <small id="abvOut"></small></h4>
        <div class="chips" style="margin-bottom:8px">${chipSet('str', Object.entries(STR_L))}</div>
        <div class="range"><span class="faint">最低</span><input type="range" id="abvMin" min="0" max="45" step="1" value="${F.abvMin}"></div><div class="range" style="margin-top:6px"><span class="faint">最高</span><input type="range" id="abvMax" min="0" max="45" step="1" value="${F.abvMax}"></div></div>
      <div class="fgroup"><h4>口味 <small>点一次“要”，再点一次“不要”</small></h4><div class="chips">${flavorChips}</div></div>
      <div class="fgroup"><h4>材料 / 水果 <small>包含或排除</small></h4>
        <label class="search">${ic('find')}<input id="ingQ" placeholder="输入材料，如 青柠、金巴利、薄荷"></label>
        <div class="chips" id="ingSug" style="margin-top:8px"></div>
        <div class="chips" id="ingSel" style="margin-top:8px"></div></div>
      <div class="fgroup"><h4>场合 / 季节</h4><div class="chips">${chipSet('occ', Object.entries(OCC_L))}</div></div>
      <div class="fgroup"><h4>不含过敏原 <small>按材料与做法判断，仅供参考</small></h4><div class="chips">${chipSet('noAlg', Object.entries(ALLERGEN_L))}</div></div>
      <div class="fgroup"><h4>我的尝试</h4><div class="chips">${Object.entries(TRY_L).map(([k, v]) => `<button class="chip ${F.tried === k ? 'on' : ''}" data-tried="${k}">${v}</button>`).join('')}</div></div>
      <div class="fgroup"><h4>载杯</h4><div class="chips">${chipSet('glass', usedGlass.map(g => [g, glassL(g)]))}</div></div>
      <div class="fgroup"><h4>酒系 / 配方骨架</h4><div class="chips">${chipSet('fam', D.families.map(f => [f.id, f.zh]))}</div></div>
      <div class="fgroup"><h4>来源</h4><div class="chips">${chipSet('src', Object.entries(SRC_L).filter(([k]) => ALL.some(r => r.src === k)))}</div></div>
      <div class="fgroup"><h4>其他</h4><div class="chips">
        <button class="chip ${F.can ? 'on' : ''}" data-tog="can">只看吧台能调</button>
        <button class="chip ${F.noPrep ? 'on' : ''}" data-tog="noPrep">无需自制备料</button>
        <button class="chip ${F.fav ? 'on' : ''}" data-tog="fav">只看收藏</button></div></div>
      <div class="sheet-foot"><button class="btn" data-act="freset">重置</button><button class="btn primary grow" data-act="fdone" id="fdone">查看结果</button></div>`);
    const upd = () => { $('#fdone', s).textContent = `查看 ${runFilter().length} 款`; $('#abvOut', s).textContent = `${F.abvMin}% ~ ${F.abvMax >= 45 ? '45%+' : F.abvMax + '%'}`; };
    s.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fk) { const set = F[b.dataset.fk], v = b.dataset.fv; set.has(v) ? set.delete(v) : set.add(v); b.classList.toggle('on'); }
      if (b.dataset.flv) { const k = b.dataset.flv; if (F.fin.has(k)) { F.fin.delete(k); F.fout.add(k); b.className = 'chip no'; } else if (F.fout.has(k)) { F.fout.delete(k); b.className = 'chip'; } else { F.fin.add(k); b.className = 'chip on'; } }
      if (b.dataset.tog) { F[b.dataset.tog] = !F[b.dataset.tog]; b.classList.toggle('on'); }
      if (b.dataset.tried) { F.tried = F.tried === b.dataset.tried ? '' : b.dataset.tried; $$('[data-tried]', s).forEach(x => x.classList.toggle('on', x.dataset.tried === F.tried)); }
      if (b.dataset.ing) { const [mode, id] = b.dataset.ing.split(':'); const L = mode === 'in' ? F.ingIn : F.ingOut; if (!L.includes(id)) L.push(id); $('#ingQ', s).value = ''; $('#ingSug', s).innerHTML = ''; drawSel(); }
      if (b.dataset.rmIng) { const [mode, id] = b.dataset.rmIng.split(':'); const L = mode === 'in' ? F.ingIn : F.ingOut; L.splice(L.indexOf(id), 1); drawSel(); }
      upd();
    });
    const drawSel = () => { $('#ingSel', s).innerHTML = F.ingIn.map(i => `<button class="chip on" data-rm-ing="in:${i}">含 ${ingName(i)} ×</button>`).join('') + F.ingOut.map(i => `<button class="chip no" data-rm-ing="out:${i}">不含 ${ingName(i)} ×</button>`).join(''); };
    drawSel();
    $('#baseAll', s).onchange = e => { F.baseAll = e.target.checked; upd(); };
    $('#ingQ', s).oninput = e => {
      const t = e.target.value.trim().toLowerCase();
      $('#ingSug', s).innerHTML = t ? searchIngs(t).slice(0, 8).map(id => `<span class="row" style="gap:4px"><button class="chip sm" data-ing="in:${id}">+ ${ingName(id)}</button><button class="chip sm" data-ing="out:${id}" title="排除">−</button></span>`).join('') : '';
    };
    const mn = $('#abvMin', s), mx = $('#abvMax', s);
    mn.oninput = () => { F.abvMin = Math.min(+mn.value, F.abvMax); mn.value = F.abvMin; upd(); };
    mx.oninput = () => { F.abvMax = Math.max(+mx.value, F.abvMin); mx.value = F.abvMax; upd(); };
    upd();
  }
  function searchIngs(t) {
    const used = new Set(ALL.flatMap(r => r.ings.map(x => x.i)).flatMap(i => [i, ...anc(i)]));
    return D.ingredients.filter(x => x.id !== 'other' && used.has(x.id) && [x.zh, x.en, ...(x.aliases || []), ...(x.brands || [])].join(' ').toLowerCase().includes(t)).map(x => x.id);
  }

  // ================================================================= 详情
  let serv = 1;
  route(/^\/r\/(.+)$/, ([id]) => {
    const r = BY[id];
    if (!r) return topbar('找不到这款酒') + '<div class="empty">它可能已被删除。</div>';
    if (store.hist[0] !== id) { store.hist = [id, ...store.hist.filter(x => x !== id)].slice(0, 60); save(); }
    if (serv < 1) serv = 1;
    const m = M(r), fav = store.favs.includes(id);
    const fam = FAM[r.family];
    const bc = BAR.size ? true : false;
    const steps = genSteps(r);
    const made = store.made[id] || 0;
    const rate = store.rate[id] || 0;
    const ingRows = r.ings.map((x, k) => {
      const mt = bc ? ingMatch(x) : { s: 'none' }, st = mt.s;
      const g = ING[x.i] || ING.other;
      const showRaw = store.set.brands && x.raw && x.raw.replace(/\s/g, '') !== g.zh;
      const sw = swaps(x.i, x.alts).length;
      return `<li><span class="st ${st === 'skip' ? 'none' : st}" title="${{ ok: '吧台有', sub: '可用替代', miss: '缺少', skip: '可选', none: '' }[st]}"></span>
        <span class="amt">${amtText(x, serv)}</span>
        <button class="nm" data-act="ing" data-id="${x.i}" style="text-align:left"><b>${esc(g.zh)}</b>${x.opt ? ' <span class="tag">可选</span>' : ''}${x.prep ? ' <span class="tag gold">自制</span>' : ''}${x.note ? ` <span class="tag">${esc(x.note)}</span>` : ''}
        ${showRaw ? `<span class="raw">原配方：${esc(x.raw)}</span>` : ''}${st === 'sub' && mt.by ? `<span class="raw" style="color:var(--warn)">吧台：用${esc(ingName(mt.by))}代替</span>` : ''}</button>
        ${sw ? `<button class="swap" data-act="swaps" data-k="${k}">替换</button>` : ''}</li>`;
    }).join('');
    const versions = (r.versions || []).map(v => BY[v]).filter(Boolean);
    const kids = ALL.filter(x => x.parent === id);
    const parent = r.parent && BY[r.parent];
    const related = (r.related || []).map(v => BY[v]).filter(Boolean);
    const sim = similar(r);
    // 有照片时，头图换成可横向滑动的照片轮播（照片与署名见 js/photos.js）
    const ph = photosOf(id);
    if (ph.length) after(() => bindGallery(id));
    return `<div class="detail-hero${ph.length ? ' ph-hero' : ''}" style="background:${grad(m.color)}">
        ${ph.length ? `<div class="ph-track" id="phTrack">${ph.map((p, i) => `<img src="${esc(p.f)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" alt="${esc(r.zh)} 照片 ${i + 1}" data-act="ph-view" data-id="${esc(id)}" data-i="${i}" width="${p.w || 1000}" height="${p.h || 750}">`).join('')}</div><div class="ph-shade"></div>` : ''}
        <div class="bar"><button data-act="back">${ic('back')}</button>
        <div class="row"><button data-act="share">${ic('share')}</button><button data-act="fav" data-id="${esc(id)}" style="color:${fav ? '#ff8b7a' : '#fff'}">${ic(fav ? 'heartf' : 'heart')}</button></div></div>
        ${ph.length ? '' : glassSvg(r.glass, 'rgba(255,255,255,.32)')}
        <div class="ttl"><span class="src">${esc(SRC_L[r.src] || '')}</span>
        <h1 class="serif">${esc(r.zh)}</h1><div class="en">${esc(r.en || '')}</div>
        ${ph.length > 1 ? `<div class="ph-dots">${ph.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div></div>
      ${ph.length ? `<p class="ph-credit" id="phCredit">${photoCredit(ph[0], 0, ph.length)}</p>` : ''}
      <div class="stats">
        <div class="stat"><b>${m.a.abv < 0.5 ? '0' : fmt(m.a.abv)}%</b><span>${m.a.abvSrc}酒精度</span></div>
        <div class="stat"><b>${(r.methods || []).map(x => METHOD_EN[x]).join('+') || '—'}</b><span>调制方法</span></div>
        <div class="stat"><b>${(glassL(r.glass) || '—').split('/')[0]}</b><span>载杯</span></div>
        <div class="stat"><b>${fam ? fam.zh.split(' ')[0] : '—'}</b><span>酒系</span></div></div>
      <div class="actions"><button class="btn primary" data-act="stepmode">${ic('play')}开始调制</button><button class="btn" data-act="lab" data-id="${esc(id)}">${ic('flask')}调整配方</button><button class="btn" data-act="made" data-id="${esc(id)}">${ic('check')}调过${made ? ' ' + made : ''}</button></div>
      <div class="seg block-seg" style="margin-bottom:12px">${['want', 'liked', 'disliked'].map(k => `<button class="${store.tried[id] === k ? 'on' : ''}" data-act="try" data-id="${esc(id)}" data-v="${k}">${{ want: '☆ 想试', liked: '♥ 喜欢', disliked: '✕ 不喜欢' }[k]}</button>`).join('')}</div>
      <div class="chips" style="margin-bottom:12px">${m.bases.map(b => `<a class="chip sm" href="#/search?base=${b}">${BASE_L[b]}</a>`).join('')}${m.tags.map(t => `<a class="chip sm" href="#/search?flavor=${t}">${FLAVOR_L[t] || t}</a>`).join('')}${m.occ.map(o => `<a class="chip sm" href="#/search?occ=${o}">${OCC_L[o]}</a>`).join('')}</div>
      ${m.allergens.length ? `<p class="small" style="margin:-4px 0 12px;color:var(--warn)">⚠ 含${m.allergens.map(x => ALLERGEN_L[x]).join('、')}（按材料与做法判断，仅供参考）</p>` : ''}
      ${r.batch ? `<div class="card small">这是<b>批量预调</b>配方（表中为整批用量）${r.serve ? `，出品时每杯取 <b>${r.serve}ml</b>` : ''}。下方可按比例缩放。</div>` : ''}
      <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">材料</h3>
        <div class="serv"><div class="stepper"><button data-act="serv" data-d="-1">−</button><span>${serv}${r.batch ? '×' : '杯'}</span><button data-act="serv" data-d="1">+</button></div>
        <div class="seg"><button class="${store.set.unit === 'ml' ? 'on' : ''}" data-act="unit" data-u="ml">ml</button><button class="${store.set.unit === 'oz' ? 'on' : ''}" data-act="unit" data-u="oz">oz</button></div></div></div>
        <ul class="ing-list">${ingRows}</ul>
        ${bc ? `<p class="faint" style="margin:8px 0 0">● 绿=吧台有 ● 黄=可用同类替代 ● 红=缺少</p>` : ''}
        <p class="faint" style="margin:6px 0 0">基酒不限品牌：点材料名查看可用品牌，点“替换”看同类替代。</p></div>
      <div class="card"><h3>做法</h3><dl class="kv">
        <dt>调制</dt><dd>${(r.methods || []).map(methodL).join(' → ')}${r.methodGuess ? ' <span class="faint">(按酒系推断)</span>' : ''}</dd>
        <dt>载杯</dt><dd>${esc(r.glassRaw || glassL(r.glass) || '—')}</dd>
        ${r.ice || r.iceRaw ? `<dt>冰</dt><dd>${esc(ICE_L[r.ice] || r.iceRaw || '')}</dd>` : ''}
        <dt>装饰</dt><dd>${esc(r.garnish || '—')}</dd>
        ${r.methodRaw && r.methodRaw.length > 8 ? `<dt>做法备注</dt><dd style="white-space:pre-line">${esc(r.methodRaw)}</dd>` : ''}
        ${(r.notes || []).length ? `<dt>备注</dt><dd>${esc(r.notes.join('；'))}</dd>` : ''}</dl>
        <ol class="steps" style="margin-top:12px">${steps.list.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        ${steps.auto ? '<p class="faint" style="margin:4px 0 0">步骤根据调制方法自动生成，仅供参考。</p>' : ''}</div>
      ${(r.preps || []).length ? `<div class="card"><h3>自制材料</h3>${r.preps.map(p => `<div class="prep"><b>${esc(p.name)}</b><p>${esc(p.how)}</p></div>`).join('')}</div>` : ''}
      <div class="card"><h3>风味</h3>${profileHtml(m.a)}</div>
      ${r.story ? `<div class="card"><h3>故事</h3><p class="story" style="margin:0">${esc(r.story)}</p>${refLinks(r.refs)}</div>` : ''}
      ${(r.variants || []).length || versions.length || kids.length || parent || related.length ? `<div class="card"><h3>变化与改编</h3>
        ${versions.map(v => `<a class="var-item" href="#/r/${v.id}"><b>另一版本 ›</b><p>${esc(v.ings.map(x => ingName(x.i) + ' ' + amtText(x)).join('、'))}</p></a>`).join('')}
        ${parent ? `<a class="var-item" href="#/r/${parent.id}"><b>原版：${esc(parent.zh)} ›</b></a>` : ''}
        ${kids.map(v => `<a class="var-item" href="#/r/${v.id}"><b>衍生：${esc(v.zh)} ›</b></a>`).join('')}
        ${(r.variants || []).map(v => v.ref && BY[v.ref] ? `<a class="var-item" href="#/r/${v.ref}"><b>${esc(v.t)} ›</b><p>${esc(v.d)}</p></a>` : `<div class="var-item"><b>${esc(v.t)}</b><p>${esc(v.d)}</p></div>`).join('')}
        ${related.map(v => `<a class="var-item" href="#/r/${v.id}"><b>源自：${esc(v.zh)} ›</b></a>`).join('')}
        ${fam && fam.slots.length ? `<a class="var-item" href="#/wiki/families#${fam.id}"><b>${esc(fam.zh)}骨架 ›</b><p>${esc(fam.core)}：${esc(fam.ratio)}。换掉任意一个位置的材料，就是一款新酒。</p></a>` : ''}</div>` : ''}
      <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">我的照片</h3><button class="btn sm" data-act="photo-add" data-id="${esc(id)}">${ic('camera')}添加</button></div>
        ${(store.photos[id] || []).length ? `<div class="photo-row">${store.photos[id].map(p => `<button data-act="photo-view" data-id="${esc(id)}" data-img="${p}"><img data-img="${p}" alt=""></button>`).join('')}</div>` : '<p class="faint small" style="margin:6px 0 0">给你调的这杯拍张照，记录在这里（只存在本机）。</p>'}</div>
      <div class="card"><h3>我的笔记</h3>
        <div class="stars row" style="margin-bottom:8px">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= rate ? 'on' : ''}" data-act="rate" data-id="${esc(id)}" data-n="${n}">★</button>`).join('')}</div>
        <textarea class="note" id="note" placeholder="例如：下次糖浆减 5ml；客人喜欢多一点柠檬">${esc(store.notes[id] || '')}</textarea>
        <div class="row" style="margin-top:10px"><button class="btn sm" data-act="party-add" data-id="${esc(id)}">${ic('party')}加入派对清单</button>
        ${r.src === 'mine' ? `<button class="btn sm" data-act="lab" data-id="${esc(id)}" data-edit="1">${ic('edit')}编辑</button><button class="btn sm" data-act="del-mine" data-id="${esc(id)}">${ic('trash')}删除</button>` : ''}</div></div>
      ${sim.length ? `<div class="sec-title"><h2>相似的酒</h2></div><div class="list">${sim.map(x => card(x)).join('')}</div>` : ''}`;
  }, 'find');
  // 热量：酒精 7 kcal/g；糖按“单糖浆当量”折算（1ml 单糖浆约含 0.62g 糖，4 kcal/g）
  const kcal = a => a.alc * 0.789 * 7 + a.sweet * a.vol / 100 * 0.62 * 4;
  function refLinks(refs) {
    if (!refs || !refs.length) return '';
    return `<p class="refs">资料来源：${refs.map((u, k) => { let h = u; try { h = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { } return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(h)}</a>`; }).join('、')}</p>`;
  }
  function profileHtml(a) {
    const row = (l, v, max, cls) => `<span>${l}</span><div class="meter ${cls}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div><span class="faint">${Math.round(Math.min(100, v / max * 100))}</span>`;
    return `<div class="prof">${row('甜', a.sweet, 32, '')}${row('酸', a.sour, 32, 'sour')}${row('苦', a.bitter, 22, 'bitter')}${row('烈', a.abv, 40, 'strong')}</div>
      <p class="faint" style="margin:8px 0 0">按材料估算：单杯约 ${Math.round(a.vol * (1 + a.dil))}ml（含化水），纯酒精约 ${fmt(a.alc * 0.789)}g，约 ${fmt(a.alc * 0.789 / 10)} 个标准饮酒单位（10g/单位），热量约 ${Math.round(kcal(a))} 千卡。</p>`;
  }
  // ---------------------------------------------------------------- 酒款照片（js/photos.js：{ 配方 id: [{ f 大图, t 缩略图, w, h, by 作者, lic 许可, lu 许可链接, src 原图页面, ai 是否 AI 示意图 }] }）
  const photosOf = id => ((window.PINE_PHOTOS || {})[id] || []);
  function photoCredit(p, i, n) {
    const who = p.ai ? 'AI 生成示意图（按配方的杯型、颜色、装饰生成并人工核对，非实拍）' : `照片：${esc(p.by || '佚名')} · ${p.lu ? `<a href="${esc(p.lu)}" target="_blank" rel="noopener noreferrer">${esc(p.lic)}</a>` : esc(p.lic || '')}${p.src ? ` · <a href="${esc(p.src)}" target="_blank" rel="noopener noreferrer">维基共享资源</a>` : ''}`;
    return `${n > 1 ? `${i + 1}/${n} · ` : ''}${who}`;
  }
  function bindGallery(id) {
    const tr = $('#phTrack'); if (!tr) return;
    const ph = photosOf(id), dots = $$('.ph-dots i');
    let cur = 0;
    tr.onscroll = () => {
      const i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
      if (i === cur || !ph[i]) return; cur = i;
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      const c = $('#phCredit'); if (c) c.innerHTML = photoCredit(ph[i], i, ph.length);
    };
  }
  // 全屏看图：可左右滑；切页面（含返回键）时和其他全屏层一起关掉
  function photoView(el) {
    const id = el.dataset.id, ph = photosOf(id), start = +el.dataset.i || 0; if (!ph.length) return;
    const lb = document.createElement('div'); lb.className = 'stepmode ph-lb';
    lb.innerHTML = `<button class="ph-x" data-x="close" aria-label="关闭">${ic('close')}</button><div class="ph-lb-track">${ph.map((p, i) => `<figure><img src="${esc(p.f)}" alt="照片 ${i + 1}" ${Math.abs(i - start) > 1 ? 'loading="lazy"' : ''}><figcaption>${photoCredit(p, i, ph.length)}</figcaption></figure>`).join('')}</div>`;
    lb._close = () => lb.remove();
    lb.onclick = e => { if (e.target.closest('[data-x]') || e.target === lb) lb.remove(); };
    document.body.appendChild(lb);
    const t = lb.querySelector('.ph-lb-track'); requestAnimationFrame(() => { t.scrollLeft = start * t.clientWidth; });
  }
  function similar(r) {
    const m = M(r), skip = new Set([r.id, ...(r.versions || [])]);
    return ALL.filter(x => !skip.has(x.id)).map(x => {
      const n = M(x); let s = 0;
      m.ids.forEach(i => { if (n.ids.has(i)) s += ['spirit', 'liqueur', 'amaro', 'vermouth'].includes(ING[i].cat) ? 3 : 1; });
      if (x.family === r.family) s += 3;
      if (n.bases.some(b => m.bases.includes(b))) s += 2;
      return [x, s];
    }).filter(x => x[1] >= 6).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
  }
  function genSteps(r) {
    if (r.steps && r.steps.length) return { list: r.steps, auto: false };
    const ms = r.methods || [], L = [];
    const g = glassL(r.glass) || '杯', ice = ICE_L[r.ice];
    const isMixer = x => ['mixer'].includes(ING[x.i].cat) || (x.i === 'sparkling_wine' && ms.length > 1) || x.unit === 'top';
    const mixers = r.ings.filter(isMixer).filter(x => x.i !== 'water' || ms.includes('build'));
    const muddled = r.ings.filter(x => ['fruit', 'herb'].includes(ING[x.i].cat) || (SUGARS.has(x.i) && ms.includes('muddle')));
    const main = r.ings.filter(x => !mixers.includes(x) && !(ms.includes('muddle') && muddled.includes(x)) && !['salt'].includes(x.i));
    const names = a => a.map(x => ingName(x.i)).join('、');
    if (r.batch) L.push(`提前按表中比例整批制作${r.ings.some(x => ['milk', 'yogurt'].includes(x.i)) ? '（奶洗：静置后滤布/咖啡滤纸过滤至清澈）' : ''}，冷藏保存`);
    if ((r.preps || []).length) L.push(`提前准备自制材料：${r.preps.map(p => p.name.split(/[：:（(]/)[0]).join('、')}`);
    if (/盐边|糖边|辣盐/.test(r.garnish || '')) L.push(`杯口抹柠檬/青柠后蘸上${(r.garnish.match(/(辣?盐|糖)边/) || ['盐边'])[0]}（可只做半圈）`);
    if (r.ice === 'none' || (!ice && ['cocktail', 'coupe', 'nicknora', 'flute'].includes(r.glass))) L.push(`冰镇${g}`);
    if (ms.includes('heat')) {
      L.push(`将${names(main)}加热至约 65℃（勿沸腾）`); L.push(`倒入预热过的${g}`);
    } else if (ms.includes('blend')) {
      L.push(`把${names(main)}与一杯碎冰放入搅拌机`); L.push('高速搅打至顺滑'); L.push(`倒入${g}`);
    } else if (ms.includes('shake') || ms.includes('dry_shake')) {
      if (ms.includes('muddle') && muddled.length) L.push(`在摇壶中轻压${names(muddled)}，压出汁液与香气`);
      L.push(`将${names(main)}倒入摇酒壶`);
      if (r.ings.some(x => ['egg_white', 'egg', 'egg_yolk'].includes(x.i)) || ms.includes('dry_shake')) L.push('先不加冰干摇约 10 秒，打发蛋清');
      L.push('加满冰块，用力摇和 10~15 秒至壶身结霜');
      L.push(`${ice ? `${g}中加入${ice}，` : ''}双重过滤倒入${g}`);
    } else if (ms.includes('stir')) {
      if (ms.includes('muddle') && muddled.length) L.push(`杯中放入${names(muddled)}轻压出香`);
      L.push(`调酒杯加满冰，倒入${names(main)}`); L.push('搅拌约 20~30 秒至充分冰凉');
      L.push(`滤入${g}${ice ? `（杯中加${ice}）` : ''}`);
    } else if (ms.includes('throw') || ms.includes('roll')) {
      L.push(`将${names(main)}倒入加冰的听`);
      L.push(ms.includes('throw') ? '在两个听之间拉开距离来回抛酒 5~6 次' : `在两个听之间来回滚动 6~8 次`);
      L.push(`滤入${g}${ice ? `（加${ice}）` : ''}`);
    } else if (ms.includes('swizzle')) {
      L.push(`${g}中放入${names(r.ings.filter(x => !mixers.includes(x)))}`); L.push('加满碎冰，用 swizzle 棒旋搅至杯壁结霜'); L.push('补满碎冰');
    } else {
      if (ms.includes('muddle') && muddled.length) L.push(`${g}中放入${names(muddled)}，轻轻捣压`);
      L.push(`${g}中加入${ice || '冰块'}`);
      if (main.length) L.push(`依次倒入${names(main)}`);
    }
    if (mixers.length) L.push(`注入${names(mixers)}，吧勺轻轻提拉一次保留气泡`);
    if (ms.includes('float')) { const fl = [...r.ings].reverse().find(x => ['liqueur', 'wine', 'amaro'].includes(ING[x.i].cat)); if (fl) L.push(`沿吧勺背缓慢倒入${ingName(fl.i)}，使其漂浮在表层`); }
    if (r.garnish) L.push(`装饰：${r.garnish}`);
    return { list: L, auto: true };
  }

  // ---------------------------------------------------------------- 分步模式
  let wake = null, timerI = null;
  function stopTimers() { clearInterval(timerI); timerI = null; }
  function stepMode(r) {
    const steps = genSteps(r).list;
    const ingStep = '准备材料：' + r.ings.map(x => `${ingName(x.i)} ${amtText(x, serv)}`).join('；');
    const all = [ingStep, ...steps];
    let i = 0;
    const el = document.createElement('div'); el.className = 'stepmode';
    document.body.appendChild(el);
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => wake = w).catch(() => { }); } catch (e) { }
    const close = () => { el.remove(); stopTimers(); try { wake && wake.release(); } catch (e) { } wake = null; };
    el._close = close;   // 切换页面（含手机返回键）时由 hashchange 关掉，免得全屏层留在新页面上挡住操作
    const draw = () => {
      const s = all[i];
      const t = /摇和|干摇/.test(s) ? 12 : /搅拌约/.test(s) ? 25 : /静置/.test(s) ? 0 : 0;
      el.innerHTML = `<div class="top"><button class="back" data-x="close">${ic('close')}</button><b>${esc(r.zh)}</b><span class="faint">${i + 1}/${all.length}</span></div>
        <div class="progress"><i style="width:${(i + 1) / all.length * 100}%"></i></div>
        <div class="body"><div class="n">STEP ${i + 1}</div><h2>${esc(s)}</h2>
        ${t ? `<div class="timer" id="tm">${t}</div><div><button class="btn" data-x="timer" data-t="${t}">${ic('clock')}开始计时 ${t} 秒</button></div>` : ''}</div>
        <div class="ctrl"><button class="btn" data-x="prev" ${i ? '' : 'disabled'}>上一步</button><button class="btn primary" data-x="next">${i === all.length - 1 ? '完成 🍸' : '下一步'}</button></div>`;
    };
    el.onclick = e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      const x = b.dataset.x;
      if (x === 'close') close();
      if (x === 'prev' && i > 0) { i--; stopTimers(); draw(); }
      if (x === 'next') { if (i < all.length - 1) { i++; stopTimers(); draw(); } else { close(); store.made[r.id] = (store.made[r.id] || 0) + 1; save(); toast('已记录“调过一次” 🍸'); render(); } }
      if (x === 'timer') {
        let t = +b.dataset.t; stopTimers(); const tm = $('#tm', el);
        timerI = setInterval(() => { t--; tm.textContent = Math.max(t, 0); if (t <= 0) { stopTimers(); tm.textContent = '好了！'; try { navigator.vibrate && navigator.vibrate([200, 80, 200]); } catch (e) { } } }, 1000);
      }
    };
    let sx = 0;
    el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) { if (dx < 0 && i < all.length - 1) i++; else if (dx > 0 && i > 0) i--; stopTimers(); draw(); } });
    draw();
  }

  // ---------------------------------------------------------------- 材料信息弹层
  function ingSheet(id) {
    const g = ING[id]; if (!g) return;
    const uses = ALL.filter(r => matchIng(M(r), id));
    const sw = swaps(id);
    const chain = [...anc(id).reverse(), id].map(ingName).join(' › ');
    const inBar = BAR.has(id);
    sheet(`<h3>${esc(g.zh)} <span class="faint">${esc(g.en)}</span></h3>
      <div class="chips" style="margin-bottom:12px"><span class="tag">${CAT_L[g.cat]}</span>${g.abv ? `<span class="tag">约 ${g.abv}%</span>` : ''}${g.strict ? '<span class="tag red">风味独特，不建议随意替换</span>' : ''}</div>
      <p class="faint" style="margin:0 0 10px">${esc(chain)}</p>
      ${(g.brands || []).length ? `<div class="fgroup"><h4>常见品牌（任选其一）</h4><div class="chips">${g.brands.map(b => `<span class="chip sm">${esc(b)}</span>`).join('')}</div></div>` : ''}
      ${desc(id).length ? `<div class="fgroup"><h4>细分种类</h4><div class="chips">${desc(id).map(k => `<button class="chip sm" data-act="ing" data-id="${k}">${ingName(k)}</button>`).join('')}</div></div>` : ''}
      ${sw.length ? `<div class="fgroup"><h4>可替代</h4><div class="chips">${sw.map(k => `<button class="chip sm" data-act="ing" data-id="${k}">${ingName(k)}</button>`).join('')}</div></div>` : ''}
      ${(g.aliases || []).length ? `<p class="faint">也叫：${esc(g.aliases.join('、'))}</p>` : ''}
      ${spiritOf(id) ? `<a class="btn sm" href="#/spirits/${spiritOf(id).id}" data-act="close" style="margin-bottom:8px">${ic('barrel')}${esc(spiritOf(id).zh)}百科：种类、产区、品牌故事 ›</a>` : ''}
      <div class="sheet-foot"><button class="btn" data-act="bar-tog" data-id="${id}">${inBar ? '从吧台移除' : '加入我的吧台'}</button><a class="btn primary grow" href="#/search?ing=${id}" data-act="close">用到它的 ${uses.length} 款酒</a></div>`);
  }
  function swapSheet(r, k) {
    const x = r.ings[k];
    const list = swaps(x.i, x.alts);
    sheet(`<h3>替换 ${ingName(x.i)}</h3><p class="faint" style="margin-top:-6px">同类材料可以直接替换，风味会有所变化。想保存修改，可以用“调整配方”。</p>
      ${list.map(id => { const g = ING[id]; const n = ALL.filter(q => matchIng(M(q), id)).length; return `<button class="ing-item" data-act="ing" data-id="${id}"><span><b>${g.zh}</b> <span class="faint">${g.en}</span><br><span class="faint">${(g.brands || []).slice(0, 3).join(' / ')}</span></span><span class="row">${BAR.has(id) ? '<span class="tag pine">吧台有</span>' : ''}<span class="faint">${n} 款</span></span></button>`; }).join('')}
      <div class="sheet-foot"><button class="btn primary block" data-act="lab" data-id="${esc(r.id)}">在配方实验室中替换</button></div>`);
  }

  // ================================================================= 吧台
  const PRESETS = {
    '入门家庭吧': ['london_dry_gin', 'vodka', 'white_rum', 'bourbon', 'blanco_tequila', 'triple_sec', 'sweet_vermouth', 'dry_vermouth', 'campari', 'angostura', 'simple_syrup', 'lemon_juice', 'lime_juice', 'soda', 'tonic', 'ginger_beer', 'mint', 'orange_juice'],
    '专业吧台': ['london_dry_gin', 'old_tom_gin', 'sloe_gin', 'vodka', 'white_rum', 'aged_rum', 'dark_rum', 'gold_rum', 'blanco_tequila', 'mezcal', 'bourbon', 'rye', 'scotch', 'peated_scotch', 'cognac', 'pisco', 'triple_sec', 'curacao', 'maraschino', 'apricot_liqueur', 'amaretto', 'coffee_liqueur', 'white_cacao', 'chartreuse_green', 'chartreuse_yellow', 'benedictine', 'drambuie', 'elderflower', 'violette', 'campari', 'aperol', 'fernet', 'montenegro', 'sweet_vermouth', 'dry_vermouth', 'lillet_blanc', 'fino_sherry', 'absinthe', 'angostura', 'orange_bitters', 'peychauds', 'simple_syrup', 'honey_syrup', 'agave_syrup', 'grenadine', 'orgeat', 'lemon_juice', 'lime_juice', 'orange_juice', 'grapefruit_juice', 'pineapple_juice', 'cranberry_juice', 'egg_white', 'cream', 'milk', 'soda', 'tonic', 'ginger_beer', 'cola', 'mint', 'sparkling_wine', 'espresso'],
  };
  let barView = 'can';
  const BUYSEL = new Set();
  let LAST_NEAR = [];
  function comboText(near) {
    LAST_NEAR = near;
    if (!BUYSEL.size) return '';
    const n = near.filter(miss => miss.every(i => BUYSEL.has(i))).length;
    return `同时买这 ${BUYSEL.size} 样（${[...BUYSEL].map(ingName).join('、')}），可新解锁 ${n} 款`;
  }
  route(/^\/bar$/, (_, q) => {
    if (q.v) barView = q.v;
    const bs = barSummary();
    const list = barView === 'one' ? bs.one : barView === 'two' ? bs.two : bs.can;
    const used = new Set(ALL.flatMap(r => r.ings.map(x => x.i)).flatMap(i => [i, ...anc(i)]));
    const byCat = D.cats.map(([c, l]) => [c, l, D.ingredients.filter(x => x.cat === c && used.has(x.id) && !['other', 'citrus', 'liqueur_other'].includes(x.id))]).filter(x => x[2].length);
    after(() => { const s = $('#barQ'); s && (s.oninput = () => { const t = s.value.trim().toLowerCase(); $$('[data-bar-item]').forEach(b => { b.classList.toggle('hide', t && !b.dataset.barItem.includes(t)); }); $$('.cat-block').forEach(d => { if (t) d.open = true; }); }); });
    return topbar('我的吧台', false, `<a class="btn sm" href="#/cellar">${ic('bottle')}酒库 ${store.bottles.length}</a><button class="icon-btn" data-act="scan-cocktail" title="拍酒标">${ic('camera')}</button>`) + `<p class="faint" style="margin:-6px 0 10px">${BAR.size} 种材料 · 拍酒标可自动认出品牌并加入</p>` +
      (BAR.size ? `<div class="bar-sum">
        <a href="#/bar?v=can" class="${barView === 'can' ? 'on' : ''}"><b>${bs.can.length}</b><span>现在就能调</span></a>
        <a href="#/bar?v=one" class="${barView === 'one' ? 'on' : ''}"><b>${bs.one.length}</b><span>只差 1 样</span></a>
        <a href="#/bar?v=two" class="${barView === 'two' ? 'on' : ''}"><b>${bs.two.length}</b><span>只差 2 样</span></a></div>
        ${bs.buy.length ? `<div class="card"><h3>${ic('cart')} 采购建议</h3><p class="faint" style="margin:-4px 0 6px">数字 = 只买这一样能新解锁的酒款；勾选多样，看组合能解锁多少</p>${bs.buy.slice(0, 8).map(([id, n]) => `<div class="buy"><button class="n ${BUYSEL.has(id) ? 'sel' : ''}" data-act="buy-sel" data-id="${id}" data-n="+${n}">${BUYSEL.has(id) ? '✓' : '+' + n}</button><button class="grow" style="text-align:left" data-act="ing" data-id="${id}"><b>${ingName(id)}</b><br><span class="faint">${(ING[id].brands || []).slice(0, 2).join(' / ') || CAT_L[ING[id].cat]}</span></button><button class="btn sm" data-act="bar-tog" data-id="${id}">已买</button></div>`).join('')}
          <p class="small" id="buyCombo" style="margin:8px 0 0;color:var(--gold2)">${comboText(bs.near)}</p></div>` : ''}
        <div class="list">${list.slice(0, 60).map(r => { const c = barCheck(r); return card(r, c.miss.length ? `<div class="miss">缺：${c.miss.map(ingName).join('、')}</div>` : c.sub.length ? `<div class="miss" style="color:var(--pine)">${esc(subText(c))}</div>` : ''); }).join('') || '<div class="empty">这一栏暂时没有酒款</div>'}</div>` :
        `<div class="card"><h3>先告诉 Pine 你有什么</h3><p class="muted" style="margin:0 0 10px">勾选你拥有的酒和材料。选“金酒”这样的大类，所有用金酒的配方都算你能调；品牌只是参考，不影响匹配。</p>
        <div class="row wrap">${Object.keys(PRESETS).map(k => `<button class="btn sm" data-act="preset" data-k="${k}">一键导入：${k}</button>`).join('')}</div></div>`) +
      `<div class="sec-title"><h2>库存</h2><span class="row"><button data-act="bar-clear">清空</button></span></div>
      <label class="search">${ic('find')}<input id="barQ" placeholder="搜索材料或品牌"></label>
      <div class="card" style="margin-top:10px;padding:2px 14px">${byCat.map(([c, l, items]) => {
        const n = items.filter(x => BAR.has(x.id)).length;
        return `<details class="cat-block" ${['spirit', 'liqueur'].includes(c) ? 'open' : ''}><summary>${l}<span>${n ? n + ' 种 ·' : ''} ${items.length} ›</span></summary><div class="chips">${items.map(x =>
          `<button class="chip ${BAR.has(x.id) ? 'on' : ''} ${x.parent && ING[x.parent].cat === c ? 'child' : ''}" data-act="bar-chip" data-id="${x.id}" data-bar-item="${esc([x.zh, x.en, ...(x.aliases || []), ...(x.brands || [])].join(' ').toLowerCase())}">${x.zh}</button>`).join('')}</div></details>`;
      }).join('')}</div>
      <div class="card"><h3>匹配方式</h3>
        <div style="padding:6px 0"><div class="row" style="justify-content:space-between"><span>替代宽容度</span><div class="seg">${Object.entries(TOL_L).map(([k, v]) => `<button class="${store.set.tol === k ? 'on' : ''}" data-act="tol" data-v="${k}">${v}</button>`).join('')}</div></div>
          <p class="faint" style="margin:6px 0 0">${{ strict: '只认同一种材料（有“金酒”大类也算有伦敦干金），不做替代。', common: '允许常见替代：波本↔黑麦、青柠汁↔柠檬汁、配方注明的替代品。风味独特的材料（如查特、梅斯卡尔）不替代。', loose: '尽量能调：同一大家族都可互替，如用苏格兰威士忌代替黑麦、用梅斯卡尔代替龙舌兰。' }[store.set.tol]}</p></div>
        <label class="row" style="justify-content:space-between;padding:6px 0"><span>常备材料视为已有<br><span class="faint">水、糖、单糖浆、盐、苏打水、黑胡椒</span></span><input type="checkbox" data-set="staples" ${store.set.staples ? 'checked' : ''}></label></div>`;
  }, 'bar');

  // ================================================================= 配方实验室
  let LAB = null;
  function labFrom(r, edit) {
    LAB = { name: edit ? r.zh : r.zh + '（我的版本）', en: edit ? (r.en || '') : '', family: r.family, methods: [...(r.methods || [])], glass: r.glass || '', ice: r.ice || '', garnish: r.garnish || '',
      ings: r.ings.map(x => Object.assign({}, x)), story: edit ? (r.story || '') : '', parent: edit ? r.parent : r.id, editId: edit ? r.id : null, origin: r.id };
  }
  function labFromFamily(fid) {
    const f = FAM[fid];
    LAB = { name: '我的' + f.zh.split(' ')[0], en: '', family: fid, methods: (f.method || 'shake').split(','), glass: f.glass || '', ice: '', garnish: '', story: '', parent: null, editId: null,
      ings: f.slots.map((s, k) => ({ i: f.defaults[k] || 'other', amt: s[2] || null, unit: s[0] === 'bitters' ? 'dash' : s[0] === 'herb' ? 'pc' : 'ml', slot: s[1], opt: s[2] ? 0 : 1 })).filter(x => x.amt) };
  }
  route(/^\/lab$/, (_, q) => {
    if (q.from && BY[q.from]) labFrom(BY[q.from], q.edit === '1');
    else if (q.fam && FAM[q.fam]) labFromFamily(q.fam);
    else if (!LAB || q.new) LAB = { name: '我的新酒', en: '', family: 'other', methods: ['shake'], glass: 'coupe', ice: '', garnish: '', story: '', ings: [], parent: null, editId: null };
    if (Object.keys(q).length) after(() => history.replaceState(null, '', '#/lab'));
    after(drawLab);
    const f = FAM[LAB.family];
    return topbar('配方实验室', true) +
      `<div class="card"><input class="txt" id="labName" value="${esc(LAB.name)}" placeholder="给这杯酒起个名字">
        ${f && f.core ? `<p class="faint" style="margin:8px 0 0">骨架：<b style="color:var(--gold2)">${esc(f.zh)}</b> — ${esc(f.core)}（${esc(f.ratio)}）</p>` : ''}</div>
      <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">材料</h3><button class="btn sm" data-act="lab-add">${ic('plus')}添加材料</button></div>
        <div id="labIngs"></div></div>
      <div class="card"><h3>做法</h3>
        <div class="fgroup"><h4>调制方法</h4><div class="chips" id="labMethods">${Object.keys(METHOD_ZH).map(m => `<button class="chip ${LAB.methods.includes(m) ? 'on' : ''}" data-lm="${m}">${methodL(m)}</button>`).join('')}</div></div>
        <div class="fgroup"><h4>载杯</h4><select class="txt" id="labGlass">${W.glasses.map(g => `<option value="${g.id}" ${LAB.glass === g.id ? 'selected' : ''}>${g.zh}</option>`).join('')}</select></div>
        <div class="fgroup"><h4>冰</h4><select class="txt" id="labIce"><option value="">默认</option>${W.ice.map(g => `<option value="${g.id}" ${LAB.ice === g.id ? 'selected' : ''}>${g.zh}</option>`).join('')}</select></div>
        <div class="fgroup"><h4>装饰</h4><input class="txt" id="labGarnish" value="${esc(LAB.garnish)}" placeholder="如 柠檬皮、薄荷尖"></div>
        <div class="fgroup"><h4>笔记 / 灵感</h4><textarea class="note" id="labStory">${esc(LAB.story)}</textarea></div></div>
      <div class="lab-panel" id="labPanel"></div>
      <div class="row" style="margin-top:12px"><button class="btn primary grow" data-act="lab-save">${ic('check')}${LAB.editId ? '保存修改' : '保存到我的配方'}</button></div>`;
  }, 'me');
  function drawLab() {
    const box = $('#labIngs'); if (!box) return;
    box.innerHTML = LAB.ings.length ? LAB.ings.map((x, k) => {
      const g = ING[x.i] || ING.other;
      const step = x.unit === 'ml' ? 2.5 : 1;
      return `<div class="lab-row"><button class="nm" data-act="lab-swap" data-k="${k}"><b>${esc(g.zh)} ${ic('swap', '').replace('<svg', '<svg style="width:13px;height:13px;vertical-align:-2px;color:var(--pine)"')}</b><small>${x.slot ? `<span class="slot-hint">${esc(x.slot)}</span> · ` : ''}${esc(x.raw && x.raw !== g.zh ? x.raw : CAT_L[g.cat])}</small></button>
        <div class="amt"><button data-act="lab-amt" data-k="${k}" data-d="-${step}">−</button><input inputmode="decimal" data-lab-amt="${k}" data-step="${x.unit === 'ml' ? 5 : x.unit === 'g' ? 1 : 1}" data-min="0" value="${x.amt ?? ''}" placeholder="${x.unit === 'top' ? '加满' : '适量'}"><button data-act="lab-amt" data-k="${k}" data-d="${step}">+</button></div>
        <select class="unit" data-lab-unit="${k}" style="background:none;border:0;width:46px">${['ml', 'dash', 'drop', 'bsp', 'tsp', 'g', 'pc', 'top'].map(u => `<option value="${u}" ${x.unit === u ? 'selected' : ''}>${{ ml: 'ml', dash: 'dash', drop: '滴', bsp: '吧勺', tsp: '茶匙', g: 'g', pc: '个', top: '加满' }[u]}</option>`).join('')}</select>
        <button class="del" data-act="lab-del" data-k="${k}">${ic('close')}</button></div>`;
    }).join('') : '<div class="empty" style="padding:20px">还没有材料，点“添加材料”开始</div>';
    $$('[data-lab-amt]').forEach(inp => inp.oninput = () => { const v = parseFloat(inp.value); LAB.ings[+inp.dataset.labAmt].amt = isNaN(v) ? null : v; drawPanel(); });
    $$('[data-lab-unit]').forEach(s => s.onchange = () => { LAB.ings[+s.dataset.labUnit].unit = s.value; drawPanel(); });
    $('#labName').oninput = e => LAB.name = e.target.value;
    $('#labGlass').onchange = e => { LAB.glass = e.target.value; drawPanel(); };
    $('#labIce').onchange = e => { LAB.ice = e.target.value; drawPanel(); };
    $('#labGarnish').oninput = e => LAB.garnish = e.target.value;
    $('#labStory').oninput = e => LAB.story = e.target.value;
    $('#labMethods').onclick = e => { const b = e.target.closest('[data-lm]'); if (!b) return; const m = b.dataset.lm; LAB.methods = LAB.methods.includes(m) ? LAB.methods.filter(x => x !== m) : [...LAB.methods, m]; b.classList.toggle('on'); drawPanel(); };
    drawPanel();
  }
  function drawPanel() {
    const r = { ings: LAB.ings.filter(x => ING[x.i]), methods: LAB.methods, glass: LAB.glass, ice: LAB.ice };
    const a = analyze(r);
    const orig = LAB.origin && BY[LAB.origin] ? M(BY[LAB.origin]).a : null;
    let hint = '', ok = false;
    if (a.sour > 4) {
      const ratio = a.sweet / a.sour;
      if (ratio < 0.55) hint = `偏酸（甜酸比 ${ratio.toFixed(2)}），可加 ${Math.max(2.5, Math.round((0.75 * a.sour - a.sweet) * a.vol / 100 / 2.5) * 2.5)}ml 单糖浆`;
      else if (ratio > 1.25) hint = `偏甜（甜酸比 ${ratio.toFixed(2)}），可加 ${Math.max(2.5, Math.round((a.sweet / 0.95 - a.sour) * a.vol / 100 / 2.5) * 2.5)}ml 柠檬/青柠汁`;
      else { hint = `甜酸平衡（甜酸比 ${ratio.toFixed(2)}，酸酒常见 0.6~1.1）`; ok = true; }
    } else if (a.vol) {
      if (a.abv > 30) hint = '酒精度很高，可适当延长搅拌/摇和时间增加化水';
      else if (a.sweet > 25) hint = '甜度较高，可加苦精或柑橘皮平衡';
      else { hint = '结构清晰'; ok = true; }
    }
    $('#labPanel').innerHTML = `<div class="row" style="justify-content:space-between"><div><div class="big">${fmt(a.abv)}%</div><div class="faint">估算酒精度${orig ? `（原版 ${fmt(orig.abv)}%）` : ''}</div></div>
      <div style="text-align:right"><div class="big" style="font-size:20px">${Math.round(a.vol * (1 + a.dil))}ml</div><div class="faint">含化水约 ${Math.round(a.dil * 100)}%</div></div></div>
      <div class="prof" style="margin-top:8px">${['甜', '酸', '苦'].map((l, k) => { const v = [a.sweet, a.sour, a.bitter][k], mx = [32, 32, 22][k]; return `<span>${l}</span><div class="meter ${['', 'sour', 'bitter'][k]}"><i style="width:${Math.min(100, v / mx * 100)}%"></i></div><span class="faint">${Math.round(Math.min(100, v / mx * 100))}</span>`; }).join('')}</div>
      ${hint ? `<div class="hint ${ok ? 'ok' : ''}">${hint}</div>` : ''}`;
  }
  function pickIngredient(title, current, cb) {
    const sw = current ? swaps(current) : [];
    const used = new Set(ALL.flatMap(r => r.ings.map(x => x.i)).flatMap(i => [i, ...anc(i)]));
    const s = sheet(`<h3>${title}</h3><label class="search">${ic('find')}<input id="pq" placeholder="搜索材料 / 品牌"></label>
      ${sw.length ? `<div class="fgroup" style="margin-top:12px"><h4>同类替换</h4><div class="chips">${sw.map(id => `<button class="chip" data-pick="${id}">${ingName(id)}</button>`).join('')}</div></div>` : ''}
      <div id="plist" style="margin-top:8px"></div>`);
    const draw = t => {
      const items = D.ingredients.filter(x => x.id !== 'citrus' && (used.has(x.id) || x.cat === 'spirit') && (!t || [x.zh, x.en, ...(x.aliases || []), ...(x.brands || [])].join(' ').toLowerCase().includes(t)));
      $('#plist', s).innerHTML = D.cats.map(([c, l]) => { const its = items.filter(x => x.cat === c); return its.length ? `<div class="fgroup"><h4>${l}</h4><div class="chips">${its.map(x => `<button class="chip sm" data-pick="${x.id}">${x.zh}</button>`).join('')}</div></div>` : ''; }).join('');
    };
    draw('');
    $('#pq', s).oninput = e => draw(e.target.value.trim().toLowerCase());
    s.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { closeSheet(); cb(b.dataset.pick); } });
  }

  // ================================================================= 百科
  route(/^\/wiki$/, () => {
    const preps = allPreps();
    return topbar('调酒百科', false) + `<div class="wiki-nav">
      <a href="#/spirits"><b>基酒百科</b><span>${SP.length} 类基酒 · 定义、历史与品牌故事</span></a>
      <a href="#/wiki/families"><b>配方骨架</b><span>${D.families.filter(f => f.slots.length).length} 种母体，学会一个就会一家</span></a>
      <a href="#/wiki/methods"><b>调制方法</b><span>Build / Stir / Shake / Throw…</span></a>
      <a href="#/wiki/ingredients"><b>基酒与材料</b><span>${D.ingredients.length} 种材料与品牌</span></a>
      <a href="#/wiki/glass"><b>载杯与冰</b><span>${W.glasses.length} 种杯型</span></a>
      <a href="#/wiki/preps"><b>自制备料</b><span>${preps.length} 种糖浆、浸泡、奶洗</span></a>
      <a href="#/wiki/training"><b>技法训练</b><span>Jigger / Stir / Shake 标准</span></a>
      <a href="#/wiki/terms"><b>术语表</b><span>Dash、Twist、奶洗…</span></a>
      <a href="#/wiki/responsible"><b>理性饮酒</b><span>须知</span></a></div>`;
  }, 'wiki');
  function allPreps() {
    const seen = new Map();
    ALL.forEach(r => (r.preps || []).forEach(p => { const k = p.name.split(/[：:（(]/)[0].trim(); if (!seen.has(k)) seen.set(k, { name: p.name, how: p.how, from: [] }); seen.get(k).from.push(r); }));
    return [...seen.values()];
  }
  route(/^\/wiki\/(\w+)$/, ([sec]) => {
    if (sec === 'families') {
      after(() => { const h = location.hash.split('#')[2]; if (h) { const el = document.getElementById('fam-' + h); el && el.scrollIntoView({ block: 'start' }); } });
      return topbar('配方骨架') + `<p class="muted" style="margin-top:-6px">鸡尾酒的配方从来不是死的。每一款酒都可以看作某个“骨架”上的一种填法：换基酒、换甜味剂、换柑橘、调比例，就是新的一杯。</p>` +
        D.families.filter(f => f.slots.length).map(f => {
          const mem = ALL.filter(r => r.family === f.id);
          return `<div class="card fam" id="fam-${f.id}"><h3>${esc(f.zh)}</h3><div class="core">${esc(f.core)} · ${esc(f.ratio)}</div><p class="muted small" style="margin:4px 0 8px">${esc(f.desc)}</p>
            <div class="small" style="margin-bottom:8px">${f.slots.map(s => `<span class="tag">${esc(s[1])} ${s[3] === s[4] ? s[3] : s[3] + '~' + s[4]}${s[0] === 'bitters' ? 'dash' : s[0] === 'herb' ? '片' : 'ml'}</span>`).join(' ')}</div>
            <div class="chips" style="margin-bottom:10px">${mem.slice(0, 10).map(r => `<a class="chip sm" href="#/r/${r.id}">${esc(r.zh)}</a>`).join('')}${mem.length > 10 ? `<a class="chip sm" href="#/search?fam=${f.id}">全部 ${mem.length} 款 ›</a>` : ''}</div>
            <a class="btn sm" href="#/lab?fam=${f.id}">${ic('flask')}用这个骨架创作</a></div>`;
        }).join('');
    }
    if (sec === 'methods') return topbar('调制方法') + W.methods.map(m => `<div class="card"><h3>${m.zh}</h3><p class="muted small" style="margin:0 0 6px">适用：${m.when}</p><ol class="steps">${m.how.map(s => `<li>${s}</li>`).join('')}</ol><p class="small" style="color:var(--gold2);margin:4px 0 8px">💡 ${m.tip}</p><a class="chip sm" href="#/search?method=${m.id}">${ALL.filter(r => (r.methods || []).includes(m.id)).length} 款使用 ›</a></div>`).join('');
    if (sec === 'glass') return topbar('载杯与冰') + `<div class="list">${W.glasses.map(g => `<a class="rc" href="#/search?glass=${g.id}"><div class="sw" style="background:var(--card2);display:grid;place-items:center">${glassSvg(g.id, 'rgba(217,168,91,.6)', '').replace('<svg', '<svg style="width:40px;height:50px"')}</div><div class="grow"><div class="t"><b>${g.zh}</b><i>${g.en}</i></div><div class="ings">${g.ml} · ${g.use}</div></div><div class="abv"><span>${ALL.filter(r => r.glass === g.id).length} 款</span></div></a>`).join('')}</div>
      <div class="sec-title"><h2>冰</h2></div><div class="card">${W.ice.map(i => `<div class="ing-item"><span><b>${i.zh}</b> <span class="faint">${i.en}</span></span><span class="faint">${i.use}</span></div>`).join('')}</div>`;
    if (sec === 'ingredients') {
      return topbar('基酒与材料') + `<p class="muted" style="margin-top:-6px">配方里写的是品牌（如“必富达”），Pine 会把它归到通用材料（伦敦干金 › 金酒）。点开任何材料，都能看到可用品牌和替代品。</p>` +
        D.cats.map(([c, l]) => { const items = D.ingredients.filter(x => x.cat === c && x.id !== 'other'); return items.length ? `<details class="card cat-block" ${c === 'spirit' ? 'open' : ''}><summary>${l}<span>${items.length} ›</span></summary>${items.map(x => `<button class="ing-item" data-act="ing" data-id="${x.id}"><span>${x.parent && ING[x.parent].cat === c ? '　' : ''}<b>${x.zh}</b> <span class="faint">${x.en}</span></span><span class="faint">${x.abv ? x.abv + '%' : ''}</span></button>`).join('')}</details>` : ''; }).join('');
    }
    if (sec === 'preps') {
      after(() => { const s = $('#prepQ'); s.oninput = () => { const t = s.value.trim(); $$('[data-prep]').forEach(e => e.classList.toggle('hide', t && !e.dataset.prep.includes(t))); }; });
      return topbar('自制备料') + `<label class="search">${ic('find')}<input id="prepQ" placeholder="搜索：糖浆、奶洗、百香果…"></label><div class="gap"></div>` +
        allPreps().map(p => `<div class="card" data-prep="${esc(p.name + p.how)}"><h3>${esc(p.name)}</h3><p class="story small" style="margin:0 0 8px">${esc(p.how || '（表中未写做法）')}</p><div class="chips">${p.from.map(r => `<a class="chip sm" href="#/r/${r.id}">${esc(r.zh)}</a>`).join('')}</div></div>`).join('');
    }
    if (sec === 'training') return topbar('技法训练') + W.training.map(t => `<div class="card"><h3>${t.title}</h3><ol class="steps">${t.items.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`).join('');
    if (sec === 'terms') return topbar('术语表') + `<div class="card">${W.terms.map(([a, b]) => `<div class="ing-item"><b>${a}</b><span class="muted small" style="text-align:right">${b}</span></div>`).join('')}</div>`;
    if (sec === 'responsible') return topbar('理性饮酒') + `<div class="card"><ol class="steps">${W.responsible.map(s => `<li>${s}</li>`).join('')}</ol></div>`;
    return topbar('百科') + '<div class="empty">没有这个页面</div>';
  }, 'wiki');

  // ================================================================= 版权与声明
  route(/^\/legal$/, () => topbar('版权与声明') + `
    <div class="card"><h3>版权</h3><p class="story" style="margin:0">${COPYRIGHT}。<br>Pine 中的原创内容受著作权法保护，著作权人为 Song-Alex。原创内容包括源代码、界面与视觉设计、图标、文字与百科撰写、配方的选编与编排、数据的整理与结构（如材料分类体系、配方骨架、风味与平衡算法）。</p></div>
    <div class="card"><h3>使用许可</h3><p class="story" style="margin:0">你可以通过官方网址浏览，并个人、非商业地使用本应用（包括添加到主屏幕和离线使用）。<br>未经著作权人书面许可，不得复制、修改、改编、转载、镜像、分发、出售或商用本应用的全部或部分内容，也不得批量抓取或用于训练、构建其他产品。</p></div>
    <div class="card"><h3>商标</h3><p class="story" style="margin:0">应用中提及的酒类、咖啡及其他品牌名称与标志归各自所有者所有，仅用于识别与说明。本应用与这些品牌及其公司没有任何关联，也不代表其认可。</p></div>
    <div class="card"><h3>资料与免责</h3><p class="story" style="margin:0">配方、百科与工具计算结果仅供学习参考。法规、品牌归属等以官方最新发布为准，酒精度、热量等为估算值。本应用按“现状”提供，不作任何保证。请理性饮酒，未成年人请勿饮酒。</p></div>
    <div class="card"><h3>第三方组件</h3><p class="story" style="margin:0">本应用使用了以下开源组件，各自遵循其许可证：MiniSearch（MIT）、zxing-wasm（MIT）、paddleocr.js（MIT）、onnxruntime-web（MIT）、PaddleOCR PP-OCRv5 模型（Apache-2.0）、Tesseract.js（Apache-2.0）。</p></div>
    <div class="card"><h3>地图与开放数据</h3><p class="story" style="margin:0">苏格兰威士忌产区地图依《2009 年苏格兰威士忌法规》第 10 条绘制（Open Government Licence v3.0）。选区边界 © Boundary Commission for Scotland, Local Government Boundary Commission for Scotland. Contains Ordnance Survey data © Crown copyright and database rights 2013。Contains OS data © Crown copyright and database right 2026（Boundary-Line、Open Roads、Open Rivers、Open Names、Code-Point Open）。酒厂名录参考 Scotch Whisky Association 酒厂地图（04/2026）；酒厂坐标与建厂年份来自 Wikidata（CC0）；酒厂照片来自维基共享资源，逐张署名并标明许可。</p></div>
    <div class="card"><h3>授权联系</h3><p class="story" style="margin:0">如需引用、转载、合作或商业授权，请通过 GitHub 联系：<a href="https://github.com/Song-Alex" target="_blank" rel="noopener noreferrer">github.com/Song-Alex</a></p></div>`, 'me');

  // ================================================================= 基酒百科
  const SP = window.PINE_SPIRITS || [];
  const SPI = Object.fromEntries(SP.map(s => [s.id, s]));
  const spColor = s => s.color || '#b5651d';
  const recipeByEn = en => { const k = (en || '').toLowerCase().trim(); return ALL.find(r => (r.en || '').toLowerCase() === k); };
  function cocktailChips(list) {
    return (list || []).map(en => { const r = recipeByEn(en); return r ? `<a class="chip sm" href="#/r/${encodeURIComponent(r.id)}">${esc(r.zh)} <span class="faint">${esc(r.en)}</span></a>` : `<a class="chip sm" href="#/search?q=${encodeURIComponent(en)}">${esc(en)}</a>`; }).join('');
  }
  function spiritOf(ingId) { return SP.find(s => (s.ingIds || []).includes(ingId) || (s.ingIds || []).some(i => anc(ingId).includes(i))); }
  const shortYear = f => { const m = String(f || '').match(/(约\s*)?\d{3,4}(\s*年代)?/); return m ? m[0].replace(/\s/g, '') : ''; };
  const brandKey = b => [b.zh, b.en, b.country, b.region, b.owner, b.founder, b.style, b.distillery, ...(b.products || [])].join(' ').toLowerCase();
  route(/^\/spirits$/, (_, q) => {
    if (!SP.length) return topbar('基酒', false) + '<div class="empty">基酒资料尚未加载</div>';
    const total = SP.reduce((s, x) => s + (x.brands || []).length, 0);
    after(() => {
      const inp = $('#spQ'), box = $('#spHits');
      inp.oninput = () => {
        const t = inp.value.trim().toLowerCase();
        if (!t) { box.innerHTML = ''; return; }
        const hits = [];
        SP.forEach(s => (s.brands || []).forEach((b, k) => { if (brandKey(b).includes(t)) hits.push([s, b, k]); }));
        SP.forEach(s => (s.styles || []).forEach(st => { if ([st.zh, st.en, st.def].join(' ').toLowerCase().includes(t)) hits.push([s, null, st]); }));
        box.innerHTML = hits.length ? `<div class="card" style="padding:4px 14px">${hits.slice(0, 40).map(([s, b, k]) => b
          ? `<button class="ing-item" data-act="brand" data-s="${s.id}" data-k="${k}"><span><b>${esc(b.zh || b.en)}</b> <span class="faint">${esc(b.en && b.zh ? b.en : '')}</span><br><span class="faint">${esc([s.zh, b.style, b.country].filter(Boolean).join(' · '))}</span></span><span class="faint" style="flex:none">${esc(shortYear(b.founded))}</span></button>`
          : `<a class="ing-item" href="#/spirits/${s.id}#styles"><span><b>${esc(k.zh)}</b> <span class="faint">${esc(k.en || '')}</span><br><span class="faint">${esc(s.zh)} · 种类</span></span></a>`).join('')}</div>` : '<p class="faint">没有找到</p>';
      };
    });
    return topbar('基酒', false, `<span class="faint">${SP.length} 类 · ${total} 个品牌</span>`) +
      `<p class="muted" style="margin-top:-6px">每种基酒的法定定义、种类与等级、产区、历史，以及品牌、公司与酒厂的故事。</p>
      <label class="search">${ic('find')}<input id="spQ" placeholder="搜品牌、酒厂、公司、产地，如 麦卡伦 / 帝亚吉欧 / 艾雷"></label>
      <div id="spHits" style="margin-top:10px"></div>
      <div class="sp-grid">${SP.map(s => `<a class="sp-card" href="#/spirits/${s.id}" style="background:${grad(spColor(s))}">
        <b class="serif">${esc(s.zh)}</b><i>${esc(s.en)}</i><span>${esc(s.tagline || '')}</span>
        <em>${(s.brands || []).length} 个品牌 · ${(s.styles || []).length} 种风格</em></a>`).join('')}</div>
      ${TOPICS.length ? `<div class="sec-title"><h2>专题</h2></div><div class="list">${TOPICS.map(t => `<a class="rc" href="#/topic/${t.id}"><div class="sw" style="background:${grad('#8a5a2b')};display:grid;place-items:center;color:#fff">${ic('barrel')}</div><div class="grow"><div class="t"><b>${esc(t.zh)}</b></div><div class="ings">${esc((t.summary || '').slice(0, 40))}…</div></div></a>`).join('')}</div>` : ''}`;
  }, 'spirits');
  const TOPICS = window.PINE_TOPICS || [];
  route(/^\/topic\/(\w+)$/, ([id]) => {
    const t = TOPICS.find(x => x.id === id);
    if (!t) return topbar('专题') + '<div class="empty">没有这个专题</div>';
    return topbar(esc(t.zh)) + (t.summary ? `<div class="card"><p class="story" style="margin:0">${esc(t.summary)}</p></div>` : '') +
      (t.sections || []).map(x => `<div class="card"><h3>${esc(x.h)}</h3><p class="story" style="margin:0">${esc(x.text)}</p>${refLinks(x.refs)}</div>`).join('');
  }, 'spirits');
  route(/^\/spirits\/(\w+)$/, ([id], q) => {
    const s = SPI[id];
    if (!s) return topbar('基酒') + '<div class="empty">没有这类基酒</div>';
    const brands = s.brands || [];
    const styles = uniq(brands.map(b => b.style).filter(Boolean));
    const countries = uniq(brands.map(b => b.country).filter(Boolean));
    const recipes = ALL.filter(r => (s.ingIds || []).some(i => matchIng(M(r), i)));
    after(() => {
      const h = location.hash.split('#')[2]; if (h) { const el = document.getElementById('sp-' + h); if (el) { el.open = true; el.scrollIntoView({ block: 'start' }); } }
      const inp = $('#bQ'); let st = '', co = '';
      const draw = () => {
        const t = inp.value.trim().toLowerCase();
        $$('[data-brand-row]').forEach(el => { const b = brands[+el.dataset.brandRow]; el.classList.toggle('hide', !!((t && !brandKey(b).includes(t)) || (st && b.style !== st) || (co && b.country !== co))); });
        $('#bCount').textContent = $$('[data-brand-row]:not(.hide)').length + ' 个';
      };
      inp.oninput = draw;
      $('#bStyle').onchange = e => { st = e.target.value; draw(); };
      $('#bCountry').onchange = e => { co = e.target.value; draw(); };
    });
    const sec = (key, title, body, open) => body ? `<details class="card sp-sec" id="sp-${key}" ${open ? 'open' : ''}><summary><h3>${title}</h3><span class="faint">›</span></summary><div class="sp-body">${body}</div></details>` : '';
    const list = (arr, f) => (arr || []).length ? arr.map(f).join('') : '';
    return `<div class="detail-hero sp-hero" style="background:${grad(spColor(s))};min-height:210px">
        <div class="bar"><button data-act="back">${ic('back')}</button></div>
        <div class="ttl"><h1 class="serif">${esc(s.zh)}</h1><div class="en">${esc(s.en)}${(s.aka || []).length ? ' · ' + esc(s.aka.join(' / ')) : ''}</div>
        ${s.tagline ? `<div style="margin-top:8px;opacity:.95">${esc(s.tagline)}</div>` : ''}</div></div>
      <div class="gap"></div>
      ${s.summary ? `<div class="card"><p class="story" style="margin:0">${esc(s.summary)}</p>
        <div class="chips" style="margin-top:10px">${(s.ingIds || []).map(i => `<button class="chip sm" data-act="ing" data-id="${i}">${ingName(i)}</button>`).join('')}<a class="chip sm on" href="#/search?base=${encodeURIComponent((ING[(s.ingIds || [])[0]] || {}).base || '')}">用它调的酒 ${recipes.length} 款 ›</a></div></div>` : ''}
      ${window.PINE_SCOTCH && id === 'scotch' ? `<a class="card bar-cta xm-cta" href="#/x/scotch" style="color:inherit"><div class="num">${ic('map')}</div><div class="grow"><b>地图探索</b><div class="faint">法定产区 → 岛 → 酒厂 → 品牌与酒款；陈酿桶与法定类别</div></div><span class="muted">›</span></a>` : ''}
      ${window.PINE_COGNAC && id === 'brandy' ? `<a class="card bar-cta xm-cta" href="#/x/cognac" style="color:inherit"><div class="num">${ic('map')}</div><div class="grow"><b>干邑地图探索</b><div class="faint">六大产区 → 酒庄 → 品牌与酒款；酒龄标识与酿造规定</div></div><span class="muted">›</span></a>` : ''}
      ${window.PINE_ARMAGNAC && id === 'brandy' ? `<a class="card bar-cta xm-cta" href="#/x/armagnac" style="color:inherit"><div class="num">${ic('map')}</div><div class="grow"><b>雅文邑地图探索</b><div class="faint">三个子产区 → 生产者 → 品牌与酒款；酒龄标识与酿造规定</div></div><span class="muted">›</span></a>` : ''}
      ${window.PINE_CALVADOS && id === 'brandy' ? `<a class="card bar-cta xm-cta" href="#/x/calvados" style="color:inherit"><div class="num">${ic('map')}</div><div class="grow"><b>卡尔瓦多斯地图探索</b><div class="faint">Calvados、Pays d'Auge、Domfrontais → 生产者；酒龄标识与酿造规定</div></div><span class="muted">›</span></a>` : ''}
      <div class="chips scroll" style="margin-bottom:12px">${[['definition', '定义'], ['production', '工艺'], ['styles', '种类'], ['labels', '等级'], ['regions', '产区'], ['history', '历史'], ['brands', '品牌'], ['drink', '喝法']].filter(([k]) => k === 'drink' ? (s.howToDrink || []).length : (s[k] || []).length).map(([k, l]) => `<a class="chip sm" href="#/spirits/${id}#${k}">${l}</a>`).join('')}</div>
      ${sec('definition', '法定定义与分类', list(s.definition, d => `<div class="prep"><b>${esc(d.title)}</b><p>${esc(d.text)}</p>${refLinks(d.refs)}</div>`), true)}
      ${sec('production', '原料与工艺', (s.rawMaterials ? `<p class="story">${esc(s.rawMaterials)}</p>` : '') + ((s.production || []).length ? `<ol class="steps">${list(s.production, p => typeof p === 'string' ? `<li>${esc(p)}</li>` : `<li><b>${esc(p.step || '')}</b>${p.step ? '：' : ''}${esc(p.text || '')}</li>`)}</ol>` : ''))}
      ${sec('styles', `种类与风格 <span class="faint">${(s.styles || []).length}</span>`, list(s.styles, x => `<div class="sp-item"><b>${esc(x.zh)}</b> <span class="faint">${esc(x.en || '')}</span>
        <p>${esc(x.def || '')}</p>${x.flavor ? `<p class="faint">风味：${esc(x.flavor)}</p>` : ''}${(x.examples || []).length ? `<p class="faint">代表：${esc(x.examples.join('、'))}</p>` : ''}
        ${x.ingId && ING[x.ingId] ? `<button class="chip sm" data-act="ing" data-id="${x.ingId}">材料：${ingName(x.ingId)}</button>` : ''}</div>`))}
      ${sec('labels', '等级与酒标术语', list(s.labels, l => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none;max-width:40%">${esc(l.term)}</b><span class="muted small" style="text-align:right">${esc(l.meaning)}</span></div>`))}
      ${sec('regions', `产区 <span class="faint">${(s.regions || []).length}</span>`, list(s.regions, r => `<div class="sp-item"><b>${esc(r.zh)}</b> <span class="faint">${esc(r.en || '')}</span><p>${esc(r.text || '')}</p></div>`))}
      ${sec('history', '历史时间线', (s.history || []).length ? `<div class="timeline">${list(s.history, h => `<div class="tl"><b>${esc(h.year)}</b><p>${esc(h.text)}</p></div>`)}</div>` : '')}
      <details class="card sp-sec" id="sp-brands" open><summary><h3>品牌与酒厂 <span class="faint" id="bCount">${brands.length} 个</span></h3><span class="faint">›</span></summary><div class="sp-body">
        <label class="search" style="height:40px">${ic('find')}<input id="bQ" placeholder="搜索品牌 / 公司 / 产地"></label>
        <div class="row" style="margin:8px 0">${styles.length > 1 ? `<select class="txt grow" id="bStyle" style="height:38px"><option value="">全部种类</option>${styles.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : '<span id="bStyle"></span>'}
        ${countries.length > 1 ? `<select class="txt grow" id="bCountry" style="height:38px"><option value="">全部国家</option>${countries.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : '<span id="bCountry"></span>'}</div>
        ${brands.map((b, k) => `<button class="ing-item" data-brand-row="${k}" data-act="brand" data-s="${id}" data-k="${k}"><span style="min-width:0"><b>${esc(b.zh || b.en)}</b> <span class="faint">${esc(b.zh && b.en ? b.en : '')}</span><br>
          <span class="faint">${esc([b.style, [b.country, b.region].filter(Boolean).join(' '), b.owner].filter(Boolean).join(' · '))}</span></span><span class="faint" style="flex:none">${esc(shortYear(b.founded))}</span></button>`).join('')}</div></details>
      ${sec('drink', '怎么喝', list(s.howToDrink, t => `<p class="story" style="margin:0 0 8px">· ${esc(t)}</p>`))}
      ${(s.cocktails || []).length ? `<div class="card"><h3>代表鸡尾酒</h3><div class="chips">${cocktailChips(s.cocktails)}</div></div>` : ''}
      ${sec('facts', '冷知识', list(s.facts, t => `<p class="story" style="margin:0 0 8px">💡 ${esc(t)}</p>`))}
      ${(s.sources || []).length ? `<details class="card sp-sec"><summary><h3>参考资料</h3><span class="faint">›</span></summary><div class="sp-body small">${s.sources.map(u => `<div style="word-break:break-all;padding:3px 0"><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\//, '').slice(0, 70))}</a></div>`).join('')}<p class="faint">资料来自公开网络并经整理，品牌归属等信息可能随收购变化。</p></div></details>` : ''}`;
  }, 'spirits');
  function brandSheet(s, k) {
    const b = s.brands[k]; if (!b) return;
    const row = (l, v) => v ? `<dt>${l}</dt><dd>${esc(v)}</dd>` : '';
    sheet(`<h3>${esc(b.zh || b.en)} <span class="faint">${esc(b.zh && b.en ? b.en : '')}</span></h3>
      <div class="chips" style="margin:-4px 0 12px"><span class="tag gold">${esc(s.zh)}</span>${b.style ? `<span class="tag">${esc(b.style)}</span>` : ''}</div>
      <dl class="kv">${row('国家', b.country)}${row('产地', b.region)}${row('创立', b.founded)}${row('创始人', b.founder)}${row('酒厂', b.distillery)}${row('所属公司', b.owner)}</dl>
      ${b.story ? `<p class="story" style="margin:14px 0">${esc(b.story)}</p>` : ''}
      ${b.profile ? `<p class="small"><b style="color:var(--gold2)">风味</b>　${esc(b.profile)}</p>` : ''}
      ${(b.products || []).length ? `<div class="fgroup"><h4>主要产品</h4><div class="chips">${b.products.map(p => `<span class="chip sm">${esc(p)}</span>`).join('')}</div></div>` : ''}
      ${(b.useIn || []).length ? `<div class="fgroup"><h4>适合调制</h4><div class="chips">${cocktailChips(b.useIn)}</div></div>` : ''}
      ${refLinks(b.refs)}
      ${b.ingId && ING[b.ingId] ? `<div class="sheet-foot"><button class="btn block" data-act="ing" data-id="${b.ingId}">材料：${ingName(b.ingId)}（查看替代与配方）</button></div>` : ''}`,
      el => el.addEventListener('click', e => { if (e.target.closest('a')) closeSheet(); }));
  }

  // ================================================================= 识图（拍照 / 相册 / 条码）
  const V = window.PineVision;
  const XA = {};   // 识图与酒库的动作，在动作表 A 建好后合并进去
  // 基酒探索（js/explore.js）：地图 / 桶型 / 法定类别逐层下钻
  if (window.PINE_EXPLORE) { try { window.PINE_EXPLORE({ route, esc, ic, topbar, after, $, $$, brandSheet, SPI, act: XA, photoCredit }); } catch (e) { console.error(e); } }
  let SCAN_FILE = null;
  // 通用识图弹层：onText(text) 返回结果 HTML；onBarcode(code) 处理条码
  function scanFlow(o) {
    if (!V) return toast('此浏览器不支持图片功能');
    const s = sheet(`<h3>${o.title}</h3>${o.hint ? `<p class="faint" style="margin-top:-6px">${o.hint}</p>` : ''}
      <div class="row wrap"><button class="btn primary" data-sc="cam">${ic('camera')}拍照</button><button class="btn" data-sc="lib">${ic('image')}从相册选</button>${o.onBarcode ? `<button class="btn" data-sc="code">${ic('scan')}扫条码</button>` : ''}</div>
      <div id="scBody" style="margin-top:12px"></div>`);
    s.addEventListener('click', async e => {
      const b = e.target.closest('[data-sc]'); if (!b) return;
      const f = await V.pick({ camera: b.dataset.sc === 'cam' || b.dataset.sc === 'code' }); if (!f) return;
      SCAN_FILE = f;
      const body = $('#scBody', s), prev = URL.createObjectURL(f);
      body.innerHTML = `<img class="sc-prev" src="${prev}" alt=""><div class="meter" style="margin:10px 0 4px"><i id="scBar" style="width:3%"></i></div><p class="faint small" id="scMsg">准备中…</p>`;
      const msg = t => { const m = $('#scMsg', s); m && (m.textContent = t); };
      if (b.dataset.sc === 'code') {
        msg('识别条码中…');
        let code = null; try { code = await V.barcode(f); } catch (err) { }
        if (!code) { msg('没有识别到条码：靠近一点、对准条码、保持光线充足再试'); return; }
        msg('条码：' + code); o.onBarcode(code, f, s); return;
      }
      const recog = async eng => {
        try {
          const r = await V.ocr(f, { engine: eng, onProgress: (p, t) => { const bar = $('#scBar', s); bar && (bar.style.width = Math.max(3, p * 100) + '%'); msg(t + (p ? ` ${Math.round(p * 100)}%` : '')); } });
          const other = r.engine === 'paddle' ? 'tess' : 'paddle';
          const lg = V.langs(r.text), P = V.packs.list, on = V.packs.on();
          // 认得没把握、又没装语言包时，提示可能是别的文字：可以直接在这里下载对应语言包再认一次
          // 猜到可能的语言排在前面，标“可能”
          const gp = V.guessPacks(r.text);
          const miss = Object.keys(P).filter(k => !on.includes(k)).sort((a, b) => gp.likely.includes(b) - gp.likely.includes(a));
          const unsure = r.engine === 'paddle' && miss.length && (r.confidence < 85 || r.text.replace(/\s/g, '').length < 12 || (gp.strong && gp.likely.some(k => miss.includes(k))));
          body.innerHTML = `<img class="sc-prev" src="${prev}" alt=""><label class="small faint" style="display:block;margin-top:10px">识别到的文字（${r.engine === 'paddle' ? '中文增强识别' : '轻量识别'}${(r.packs || []).length ? ' + ' + r.packs.map(k => P[k].name).join('、') + '语言包' : ''}${lg.length ? '；看起来是' + lg.map(l => l.name).join('、') : ''}；不准时可以直接修改，再点“重新匹配”）<textarea class="note" id="scText">${esc(r.text)}</textarea></label>
            <div class="row wrap"><button class="btn sm" id="scRe">重新匹配</button><button class="btn sm" id="scOther">改用${other === 'paddle' ? '中文增强识别' : '轻量识别'}再认一次</button></div>
            ${r.engine === 'paddle' && miss.length ? `<details style="margin-top:10px"${unsure ? ' open' : ''}><summary class="faint small">${unsure ? '认得不太准？' : ''}照片上是韩文、俄文等其他文字？</summary><p class="faint small" style="margin:6px 0 4px">下载对应语言包后会自动再认一次（下载一次，之后离线可用）：</p><div class="chips">${miss.map(k => `<button class="chip sm${gp.likely.includes(k) ? ' on' : ''}" data-pack="${k}">${gp.likely.includes(k) ? '可能是 ' : ''}${esc(P[k].name)} · ${Math.round(P[k].size / 1048576)}MB</button>`).join('')}</div></details>` : ''}
            <div id="scRes" style="margin-top:12px"></div>`;
          body.querySelectorAll('[data-pack]').forEach(pb => pb.onclick = async () => {
            const k = pb.dataset.pack;
            body.innerHTML = `<img class="sc-prev" src="${prev}" alt=""><div class="meter" style="margin:10px 0 4px"><i id="scBar" style="width:3%"></i></div><p class="faint small" id="scMsg">准备中…</p>`;
            try { await V.packs.add(k, (p, t) => { const bar = $('#scBar', s); bar && (bar.style.width = Math.max(3, p * 100) + '%'); msg(`${t} ${Math.round(p * 100)}%`); }); recog('paddle'); }
            catch (err) { console.error(err); msg('语言包下载失败，请联网后重试。'); }
          });
          const run = () => { $('#scRes', s).innerHTML = (r.text ? o.onText($('#scText', s).value, f, s) : '') || `<p class="faint">${r.text ? '没有匹配到。' : '没有认出文字。'}可以修改上面的文字后重试，或靠近一点、让文字横平竖直、光线充足再拍。</p>`; };
          $('#scRe', s).onclick = run; run();
          $('#scOther', s).onclick = () => { body.innerHTML = `<img class="sc-prev" src="${prev}" alt=""><div class="meter" style="margin:10px 0 4px"><i id="scBar" style="width:3%"></i></div><p class="faint small" id="scMsg">准备中…</p>`; recog(other); };
        } catch (err) {
          console.error(err);
          msg('识别引擎加载失败。第一次使用需要联网下载，之后可离线使用。');
        }
      };
      recog();
    });
    return s;
  }
  // 日本、韩国、俄语酒单上常见的经典鸡尾酒写法（按英文名对应；只用于识图匹配，不显示）
  const RECIPE_ALIAS = {
    // 酒单上单写“马天尼”时指的就是干马天尼
    'Dry Martini': ['ドライマティーニ', '드라이 마티니', 'マティーニ', '마티니'], 'Negroni': ['ネグローニ', '네그로니', 'Негрони'],
    'Mojito': ['モヒート', '모히토', 'Мохито'], 'Margarita': ['マルガリータ', '마가리타', 'Маргарита'], 'Daiquiri': ['ダイキリ', '다이키리', 'Дайкири'],
    'Manhattan': ['マンハッタン', '맨해튼', 'Манхэттен'], 'Old Fashioned': ['オールドファッションド', '올드 패션드', 'Олд фэшн'], 'Cosmopolitan': ['コスモポリタン', '코스모폴리탄', 'Космополитен'],
    'Moscow Mule': ['モスコミュール', '모스코 뮬', 'Московский мул'], 'Gin Tonic': ['ジントニック', '진토닉', 'Джин-тоник'], 'Gin Fizz': ['ジンフィズ', '진 피즈'],
    'Tom Collins': ['トムコリンズ', '톰 콜린스'], 'Gimlet': ['ギムレット', '김렛'], 'Sidecar': ['サイドカー', '사이드카'], 'White Lady': ['ホワイトレディ', '화이트 레이디'],
    'Cuba Libre': ['キューバリブレ', '쿠바 리브레', 'Куба либре'], 'Pina Colada': ['ピニャコラーダ', '피냐 콜라다', 'Пина колада'], 'Mai Tai': ['マイタイ', '마이타이', 'Май тай'],
    'Long Island Iced Tea': ['ロングアイランドアイスティー', '롱 아일랜드 아이스티', 'Лонг-Айленд'], 'Bloody Mary': ['ブラッディマリー', '블러디 메리', 'Кровавая Мэри'],
    'Screwdriver': ['スクリュードライバー', '스크루드라이버', 'Отвертка'], 'Salty Dog': ['ソルティドッグ', '솔티 독'], 'Whiskey Sour': ['ウイスキーサワー', '위스키 사워', 'Виски сауэр'],
    'Mint Julep': ['ミントジュレップ', '민트 줄렙'], 'Espresso Martini': ['エスプレッソマティーニ', '에스프레소 마티니', 'Эспрессо мартини'], 'Aperol Spritz': ['アペロールスプリッツ', '아페롤 스프리츠', 'Апероль шприц'],
    'Americano': ['アメリカーノ'], 'Sazerac': ['サゼラック', '사제락'], 'Singapore Sling': ['シンガポールスリング', '싱가포르 슬링'], 'Tequila Sunrise': ['テキーラサンライズ', '데킬라 선라이즈', 'Текила санрайз'],
    'Black Russian': ['ブラックルシアン', '블랙 러시안', 'Черный русский'], 'White Russian': ['ホワイトルシアン', '화이트 러시안', 'Белый русский'], 'Kir Royale': ['キールロワイヤル', '키르 로얄'],
    'Kir': ['キール'], 'Mimosa': ['ミモザ', '미모사', 'Мимоза'], 'Bellini': ['ベリーニ', '벨리니', 'Беллини'], 'Grasshopper': ['グラスホッパー', '그래스호퍼'], 'Alexander': ['アレキサンダー', '알렉산더'],
    'Rob Roy': ['ロブロイ', '롭 로이'], 'Rusty Nail': ['ラスティネイル', '러스티 네일'], 'Godfather': ['ゴッドファーザー', '갓파더'], 'Irish Coffee': ['アイリッシュコーヒー', '아이리시 커피'],
    'Whisky Highball': ['ハイボール', '하이볼'], 'Mizuwari': ['水割り'], 'Caipirinha': ['カイピリーニャ', '카이피리냐', 'Кайпиринья'], 'Paloma': ['パロマ', '팔로마'],
    'Sex on the Beach': ['セックスオンザビーチ', '섹스 온 더 비치', 'Секс на пляже'], 'Sangria': ['サングリア', '상그리아', 'Сангрия'], 'Michelada': ['ミチェラーダ'],
  };
  // 品牌在本国酒标上的写法
  const BRAND_ALIAS = { 'Jinro / Chamisul': ['진로', '참이슬'] };
  // 品牌 / 材料 / 配方候选
  let CAND = null;
  function cocktailCandidates() {
    if (CAND) return CAND;
    const brands = [], ings = [], recs = [];
    SP.forEach(s => (s.brands || []).forEach((b, k) => brands.push({ names: [b.zh, b.en, ...(BRAND_ALIAS[b.en] || []), ...(b.products || []).map(p => String(p).replace(/\d+(\.\d+)?\s*%.*$/, '').trim())].filter(Boolean), item: { s: s.id, k } })));
    D.ingredients.forEach(x => { if (x.id === 'other' || x.id === 'citrus') return; ings.push({ names: [x.zh, x.en, ...(x.aliases || []), ...(x.brands || []).flatMap(b => b.split(/(?<=[一-鿿）)])\s+(?=[A-Za-z])/))].filter(n => n && n.length >= 2), item: x.id }); });
    ALL.forEach(r => recs.push({ names: [r.zh.length >= 2 ? r.zh : '', r.en && r.en.length >= 4 ? r.en : '', ...(RECIPE_ALIAS[r.en] || [])].filter(Boolean), item: r.id }));
    return (CAND = { brands, ings, recs });
  }
  function cocktailScanResult(text) {
    const c = cocktailCandidates(), ex = V.extract(text);
    const rc = V.match(text, c.recs, { min: 6, fuzzy: false }).slice(0, 30);
    // 酒单上的酒名（如 Espresso Martini）先从文字里去掉，避免被误认成品牌或材料
    // 酒单一行一款：含已认出酒名的整行去掉（增强识别常把空格吃掉，如“EspressoMartini意式咖啡马天尼78”，按词替换去不干净）
    const keys = rc.flatMap(m => { const r = BY[m.item]; return [r.zh, r.en, m.hit].filter(Boolean).map(n => /[一-鿿]/.test(n) || !V.normEn(n) ? 'Z' + V.normZh(n) : 'E' + V.normEn(n)); }).filter(k => k.length > 3);
    // 只认出一款时多半是酒标（如 Martini 品牌），只去掉酒名本身，不删整行
    let rest = rc.length >= 2 ? text.split('\n').filter(l => { const z = V.normZh(l), e = V.normEn(l); return !keys.some(k => k[0] === 'Z' ? z.includes(k.slice(1)) : e.includes(k.slice(1))); }).join('\n') : text;
    if (rc.length < 2) rc.forEach(m => { const r = BY[m.item]; [r.zh, r.en, m.hit].filter(Boolean).forEach(n => { rest = rest.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*'), 'ig'), ' '); }); });
    const taken = new Set();
    const br = V.match(rest, c.brands, { min: 6, taken }).slice(0, 6);
    const ig = V.match(rest, c.ings, { min: 6, taken }).filter(m => !br.some(b => (SPI[b.item.s].brands[b.item.k].ingId) === m.item)).slice(0, 6);
    let h = '';
    if (ex.abv || ex.ml) h += `<p class="small" style="margin:0 0 8px">标签信息：${[ex.abv && `酒精度 ${ex.abv}%`, ex.ml && `容量 ${ex.ml}ml`].filter(Boolean).join(' · ')}</p>`;
    if (br.length) h += `<div class="fgroup"><h4>可能是这些品牌</h4>${br.map(m => { const s = SPI[m.item.s], b = s.brands[m.item.k]; return `<div class="ing-item"><button class="grow" style="text-align:left" data-act="brand" data-s="${s.id}" data-k="${m.item.k}"><b>${esc(b.zh || b.en)}</b> <span class="faint">${esc(b.zh && b.en ? b.en : '')}</span><br><span class="faint small">${esc([s.zh, b.style, b.owner].filter(Boolean).join(' · '))} · 匹配“${esc(m.hit)}”</span></button><button class="btn sm" data-act="bottle-new" data-s="${s.id}" data-k="${m.item.k}" data-abv="${ex.abv || ''}" data-ml="${ex.ml || ''}">加入酒库</button></div>`; }).join('')}</div>`;
    if (ig.length) h += `<div class="fgroup"><h4>材料</h4>${ig.map(m => `<div class="ing-item"><button class="grow" style="text-align:left" data-act="ing" data-id="${m.item}"><b>${ingName(m.item)}</b> <span class="faint small">匹配“${esc(m.hit)}”</span></button><button class="btn sm" data-act="bottle-new" data-ing="${m.item}" data-abv="${ex.abv || ''}" data-ml="${ex.ml || ''}">加入酒库</button></div>`).join('')}</div>`;
    if (rc.length) h += `<div class="fgroup"><h4>${rc.length >= 3 ? '这像一份酒单，找到这些鸡尾酒' : '鸡尾酒'}</h4><div class="list">${rc.map(m => card(BY[m.item])).join('')}</div></div>`;
    return h;
  }
  function barcodeHit(code) {
    const b = store.bottles.find(x => x.barcode === code);
    if (b) { closeSheet(); go('#/cellar'); setTimeout(() => bottleSheet(b.id), 200); return true; }
    return false;
  }
  XA['scan-cocktail'] = () => scanFlow({
    title: '识图', hint: '拍酒瓶正标找品牌、加入酒库；拍酒单找配方。识别在手机本地完成，图片不会上传。',
    onText: cocktailScanResult,
    onBarcode: (code, f, s) => { if (barcodeHit(code)) return; $('#scBody', s).insertAdjacentHTML('beforeend', `<p class="small">酒库里还没有这个条码。</p><div class="row"><button class="btn primary sm" data-act="bottle-new" data-code="${esc(code)}">新建酒瓶并绑定</button></div>`); },
  });

  // ================================================================= 我的酒库（具体到每一瓶）
  const bottleIng = b => b.ingId || (b.brand && (SPI[b.brand.s] || {}).brands && (SPI[b.brand.s].brands[b.brand.k] || {}).ingId) || '';
  route(/^\/cellar$/, () => {
    const list = store.bottles;
    after(() => V && V.img.hydrate($('#app')));
    const groups = uniq(list.map(b => (ING[bottleIng(b)] && CAT_L[ING[bottleIng(b)].cat]) || '其他'));
    return topbar('我的酒库', true, `<button class="icon-btn" data-act="scan-cocktail" title="识图">${ic('camera')}</button>`) +
      `<p class="muted" style="margin-top:-6px">具体到每一瓶：照片、余量、开瓶日期、条码。登记一瓶，对应的材料会自动加入吧台。</p>
      <div class="row wrap" style="margin-bottom:12px"><button class="btn primary sm" data-act="scan-cocktail">${ic('camera')}拍酒标添加</button><button class="btn sm" data-act="bottle-new">${ic('plus')}手动添加</button><button class="btn sm" data-act="bottle-scan">${ic('scan')}扫码查找</button></div>
      ${list.length ? groups.map(g => `<div class="sec-title"><h2>${esc(g)}</h2></div><div class="bottle-grid">${list.filter(b => ((ING[bottleIng(b)] && CAT_L[ING[bottleIng(b)].cat]) || '其他') === g).map(b => `<button class="bottle" data-act="bottle-edit" data-id="${b.id}">
          ${b.photo ? `<img data-img="${b.photo}" alt="">` : `<span class="ph">${ic('bottle')}</span>`}
          <b>${esc(b.name)}</b><span>${esc(ingName(bottleIng(b)) || '')}</span>
          ${b.left != null ? `<i class="lvl"><em style="width:${b.left}%"></em></i>` : ''}</button>`).join('')}</div>`).join('')
        : `<div class="empty">${ic('bottle')}<p>还没有登记酒瓶。拍一下酒标，Pine 会尝试认出品牌。</p></div>`}`;
  }, 'bar');
  function bottleSheet(id, preset = {}) {
    const ex = id ? store.bottles.find(b => b.id === id) : null;
    const v = Object.assign({ left: 100 }, preset, ex || {});
    const brand = v.brand && SPI[v.brand.s] ? SPI[v.brand.s].brands[v.brand.k] : null;
    const s = sheet(`<h3>${ex ? '编辑酒瓶' : '添加酒瓶'}</h3>
      <div class="row" style="gap:12px;align-items:flex-start;margin-bottom:10px"><button class="bottle-photo" data-bp>${v.photo ? `<img data-img="${v.photo}" alt="">` : `${ic('camera')}<span>照片</span>`}</button>
        <div class="grow">${brand ? `<p class="small" style="margin:0">品牌：<b>${esc(brand.zh || brand.en)}</b> <span class="faint">${esc(brand.en || '')}</span></p><p class="faint small" style="margin:2px 0 0">${esc([brand.owner, brand.country].filter(Boolean).join(' · '))}</p>` : '<p class="faint small" style="margin:0">没有关联品牌。可以拍酒标识别，或只选材料类别。</p>'}</div></div>
      <div class="lgrid">
        <label class="span2">名称<input class="txt" name="name" value="${esc(v.name || (brand ? (brand.zh || brand.en) : ''))}" placeholder="如 必富达伦敦干金 700ml"></label>
        <label class="span2">材料类别（用于吧台匹配）<select class="txt" name="ingId"><option value="">（选择）</option>${D.cats.filter(([c]) => ['spirit', 'liqueur', 'amaro', 'vermouth', 'wine', 'bitters', 'syrup', 'mixer'].includes(c)).map(([c, l]) => `<optgroup label="${l}">${D.ingredients.filter(x => x.cat === c && x.id !== 'other').map(x => `<option value="${x.id}" ${x.id === (v.ingId || (brand && brand.ingId)) ? 'selected' : ''}>${x.zh}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <label>容量 ml<input class="txt" name="ml" inputmode="decimal" value="${v.ml ?? ''}"></label>
        <label>酒精度 %<input class="txt" name="abv" inputmode="decimal" value="${v.abv ?? ''}"></label>
        <label>开瓶日期<input class="txt" type="date" name="opened" value="${esc(v.opened || '')}"></label>
        <label>价格 元<input class="txt" name="price" inputmode="decimal" value="${v.price ?? ''}"></label>
        <label class="span2">余量 <output id="lv">${v.left}%</output><input type="range" name="left" min="0" max="100" step="5" value="${v.left}" style="accent-color:var(--gold)"></label>
        <label class="span2">条码<input class="txt" name="barcode" value="${esc(v.barcode || '')}" placeholder="可扫码自动填入"></label>
        <label class="span2">笔记<input class="txt" name="notes" value="${esc(v.notes || '')}"></label></div>
      <div class="sheet-foot">${ex ? `<button class="btn" data-del>${ic('trash')}</button>` : ''}<button class="btn" data-code>${ic('scan')}扫码</button><button class="btn primary grow" data-save>保存</button></div>`);
    V && V.img.hydrate(s);
    let photo = v.photo || '', pendingFile = preset._file || null;
    if (pendingFile) { const u = URL.createObjectURL(pendingFile); $('[data-bp]', s).innerHTML = `<img src="${u}" alt="">`; }
    const f = n => s.querySelector(`[name=${n}]`);
    f('left').oninput = () => { $('#lv', s).textContent = f('left').value + '%'; };
    s.addEventListener('click', async e => {
      if (e.target.closest('[data-bp]')) { const file = await V.pick({}); if (file) { pendingFile = file; $('[data-bp]', s).innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`; } }
      if (e.target.closest('[data-code]')) { const file = await V.pick({ camera: true }); if (file) { toast('识别条码中…'); const c = await V.barcode(file).catch(() => null); if (c) { f('barcode').value = c; toast('条码：' + c); } else toast('没有识别到条码'); } }
      if (e.target.closest('[data-del]')) { if (!confirm('删除这瓶酒的记录？')) return; if (ex.photo) V.img.del(ex.photo); store.bottles = store.bottles.filter(b => b !== ex); save(); closeSheet(); render(); }
      if (e.target.closest('[data-save]')) {
        if (!f('name').value.trim()) return toast('请填写名称');
        const o = ex || { id: 'b' + Date.now().toString(36), added: new Date().toISOString().slice(0, 10) };
        if (pendingFile) { const blob = await V.compress(pendingFile, 720); const pid = 'bottle-' + o.id + '-' + Date.now().toString(36); await V.img.put(pid, blob); if (o.photo) V.img.del(o.photo); photo = pid; }
        Object.assign(o, { name: f('name').value.trim(), ingId: f('ingId').value, ml: num(f('ml').value), abv: num(f('abv').value), opened: f('opened').value, price: num(f('price').value), left: +f('left').value, barcode: f('barcode').value.trim(), notes: f('notes').value.trim(), photo, brand: v.brand || o.brand });
        if (!ex) store.bottles.unshift(o);
        if (o.ingId && !BAR.has(o.ingId)) { BAR.add(o.ingId); store.bar = [...BAR]; }
        save(); closeSheet(); toast(o.ingId ? `已保存，${ingName(o.ingId)}已加入吧台` : '已保存'); if (location.hash.startsWith('#/cellar')) render(); else go('#/cellar');
      }
    });
  }
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  XA['bottle-new'] = el => {
    const d = el.dataset, pre = { _file: SCAN_FILE };
    if (d.s) { pre.brand = { s: d.s, k: +d.k }; pre.ingId = (SPI[d.s].brands[+d.k] || {}).ingId || (SPI[d.s].ingIds || [])[0] || ''; }
    if (d.ing) pre.ingId = d.ing;
    if (d.abv) pre.abv = +d.abv; if (d.ml) pre.ml = +d.ml; if (d.code) { pre.barcode = d.code; }
    // 从识图结果进来才带上刚拍的照片；手动添加不带
    if (!d.s && !d.ing && !d.code) pre._file = null;
    SCAN_FILE = null;
    closeSheet(); setTimeout(() => bottleSheet(null, pre), 230);
  };
  XA['bottle-edit'] = el => bottleSheet(el.dataset.id);
  XA['bottle-scan'] = async () => { const f = await V.pick({ camera: true }); if (!f) return; toast('识别条码中…'); const c = await V.barcode(f).catch(() => null); if (!c) return toast('没有识别到条码'); if (!barcodeHit(c)) { toast('酒库里没有这个条码，可以新建'); bottleSheet(null, { barcode: c, _file: f }); } };

  // 配方的“我的照片”
  XA['photo-add'] = async el => {
    const id = el.dataset.id; const f = await V.pick({}); if (!f) return;
    const blob = await V.compress(f, 900); const pid = 'r-' + id + '-' + Date.now().toString(36);
    await V.img.put(pid, blob); (store.photos[id] = store.photos[id] || []).unshift(pid); save(); render();
  };
  XA['photo-view'] = async el => { const u = await V.img.url(el.dataset.img); sheet(`<img src="${u}" style="width:100%;border-radius:14px"><div class="sheet-foot"><button class="btn" data-act="photo-del" data-id="${esc(el.dataset.id)}" data-img="${el.dataset.img}">${ic('trash')}删除照片</button></div>`); };
  XA['photo-del'] = el => { if (!confirm('删除这张照片？')) return; V.img.del(el.dataset.img); store.photos[el.dataset.id] = (store.photos[el.dataset.id] || []).filter(x => x !== el.dataset.img); save(); closeSheet(); render(); };

  // ================================================================= 我的
  route(/^\/me$/, () => {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    after(async () => { if (V && await V.engine.ready('paddle')) { const b = $('#ocrDl'); if (b) { b.textContent = '中文增强识别已下载，可离线使用'; b.disabled = true; } } });
    return topbar('我的', false) + `<div class="card menu">
      <a href="#/cellar">${ic('bottle')}<span class="grow">我的酒库</span><span>${store.bottles.length}</span></a>
      <a href="#/list/favs">${ic('heart')}<span class="grow">我的收藏</span><span>${store.favs.length}</span></a>
      <a href="#/list/want">${ic('star')}<span class="grow">想试清单</span><span>${Object.values(store.tried).filter(v => v === 'want').length}</span></a>
      <a href="#/list/liked">${ic('heartf')}<span class="grow">试过喜欢</span><span>${Object.values(store.tried).filter(v => v === 'liked').length}</span></a>
      <a href="#/list/mine">${ic('flask')}<span class="grow">我的配方</span><span>${store.mine.length}</span></a>
      <a href="#/list/made">${ic('check')}<span class="grow">调过的酒</span><span>${Object.keys(store.made).length}</span></a>
      <a href="#/list/hist">${ic('clock')}<span class="grow">最近看过</span><span>${store.hist.length}</span></a></div>
      <div class="card menu">
      <a href="#/lab?new=1">${ic('plus')}<span class="grow">从零创作一杯</span></a>
      <a href="#/party">${ic('party')}<span class="grow">派对批量计算</span><span>${store.party.length} 款</span></a>
      <a href="#/convert">${ic('calc')}<span class="grow">单位换算 · 酒精度计算</span></a>
      ${ASSISTANT ? `<button data-act="assist">${ic('spark')}<span class="grow">问 Pine（智能助手）</span></button><button data-act="assist-set">${ic('gear')}<span class="grow">Pine 助手设置 · 接入大模型</span></button>` : ''}
      <button data-act="quiz">${ic('quiz')}<span class="grow">口味测试：帮我选一杯</span></button></div>
      <div class="card"><h3>设置</h3>
        <div class="row" style="justify-content:space-between;padding:6px 0"><span>外观</span><div class="seg">${[['auto', '跟随系统'], ['dark', '深色'], ['light', '浅色']].map(([k, v]) => `<button class="${store.set.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}">${v}</button>`).join('')}</div></div>
        <div class="row" style="justify-content:space-between;padding:6px 0"><span>默认单位</span><div class="seg"><button class="${store.set.unit === 'ml' ? 'on' : ''}" data-act="unit" data-u="ml">ml</button><button class="${store.set.unit === 'oz' ? 'on' : ''}" data-act="unit" data-u="oz">oz</button></div></div>
        <label class="row" style="justify-content:space-between;padding:6px 0"><span>显示原配方品牌</span><input type="checkbox" data-set="brands" ${store.set.brands ? 'checked' : ''}></label>
        <div class="row" style="justify-content:space-between;padding:6px 0"><span>吧台替代宽容度</span><div class="seg">${Object.entries(TOL_L).map(([k, v]) => `<button class="${store.set.tol === k ? 'on' : ''}" data-act="tol" data-v="${k}">${v}</button>`).join('')}</div></div>
        ${V ? `<div class="row" style="justify-content:space-between;padding:6px 0"><span>识图引擎</span><div class="seg">${[['paddle', '中文增强'], ['tess', '轻量']].map(([k, v]) => `<button class="${V.engine.get() === k ? 'on' : ''}" data-act="ocreng" data-v="${k}">${v}</button>`).join('')}</div></div>
        <p class="faint small" style="margin:0">中文增强（PaddleOCR）认中文豆袋、酒标准得多，首次需下载约 31MB；轻量（Tesseract）约 9MB，中文小字较弱。都在本机识别，照片不上传。</p>
        <button class="btn sm" data-act="ocrdl" id="ocrDl" style="margin-top:8px">${ic('download')}现在下载中文增强识别，之后离线可用</button>
        <h4 style="margin:14px 0 4px">其他语言</h4>
        <p class="faint small" style="margin:0 0 6px">中文增强识别本身认简体、繁体、英文、日文，法、西、德等语言的大部分字母也能认。下面的语言包按需下载，装上后增强识别会自动用它们再核对一遍没把握的文字。</p>
        ${Object.entries(V.packs.list).map(([k, p]) => `<div class="ing-item"><span class="grow"><b>${esc(p.name)}</b> <span class="faint small">${esc(p.desc)} · 约 ${Math.round(p.size / 1048576)}MB</span></span>${V.packs.on().includes(k) ? `<button class="btn sm" data-act="ocrpackrm" data-k="${k}">移除</button>` : `<button class="btn sm" data-act="ocrpack" data-k="${k}">${ic('download')}下载</button>`}</div>`).join('')}` : ''}</div>
      <div class="card menu">
        <a href="#/c">${ic('swapmode')}<span class="grow">切换到 Coffee 咖啡</span></a>
        <a href="#/">${ic('home')}<span class="grow">回到启动选择页</span></a>
        <button data-act="install">${ic('phone')}<span class="grow">添加到主屏幕</span><span>${standalone ? '已安装' : ''}</span></button>
        <button data-act="export">${ic('download')}<span class="grow">导出备份（收藏/吧台/配方/笔记）</span></button>
        <label style="display:flex;align-items:center;gap:12px;padding:13px 2px;cursor:pointer">${ic('upload')}<span class="grow">导入备份</span><input type="file" accept="application/json,.json" id="importFile" class="hide"></label></div>
      <p class="faint" style="text-align:center">Pine · 数据版本 ${D.version} · ${D.recipes.length} 款配方 · ${D.ingredients.length} 种材料<br>理性饮酒，未成年人请勿饮酒<br>${COPYRIGHT} · <a href="#/legal">版权与声明</a></p>`;
  }, 'me');
  route(/^\/list\/(\w+)$/, ([k]) => {
    const T = { favs: '我的收藏', mine: '我的配方', made: '调过的酒', hist: '最近看过', want: '想试清单', liked: '试过喜欢' };
    let ids = k === 'want' || k === 'liked' ? Object.keys(store.tried).filter(i => store.tried[i] === k) : k === 'favs' ? store.favs : k === 'mine' ? store.mine.map(m => m.id) : k === 'made' ? Object.keys(store.made).sort((a, b) => store.made[b] - store.made[a]) : store.hist;
    const rs = ids.map(i => BY[i]).filter(Boolean);
    return topbar(T[k] || '') + (rs.length ? `<div class="list">${rs.map(r => card(r, k === 'made' ? `<div class="faint">调过 ${store.made[r.id]} 次</div>` : '')).join('')}</div>` : `<div class="empty">${ic('leaf')}<p>这里还空着</p>${k === 'mine' ? '<a class="btn primary" href="#/lab?new=1">去创作一杯</a>' : ''}</div>`);
  }, 'me');

  // ---------------------------------------------------------------- 派对
  route(/^\/party$/, () => {
    const items = store.party.filter(p => BY[p.id]);
    const total = {};
    let cups = 0;
    items.forEach(p => {
      const r = BY[p.id]; cups += p.n;
      const mult = r.batch && r.serve ? p.n * r.serve / Math.max(1, r.ings.reduce((s, x) => s + volOf(x, r), 0)) : p.n;
      r.ings.forEach(x => { if (x.opt) return; const k = x.i + '|' + (x.unit === 'top' ? 'ml' : x.unit || 'some'); const v = x.unit === 'top' ? volOf(x, r) : (x.amt || 0); total[k] = (total[k] || 0) + v * mult; });
    });
    const rows = Object.entries(total).map(([k, v]) => { const [i, u] = k.split('|'); return [i, u, v]; }).sort((a, b) => D.cats.findIndex(c => c[0] === ING[a[0]].cat) - D.cats.findIndex(c => c[0] === ING[b[0]].cat));
    const UNIT = { ml: 'ml', dash: 'dash', drop: '滴', bsp: '吧勺', tsp: '茶匙', g: 'g', pc: '个', some: '' };
    return topbar('派对批量计算') + (items.length ? `<div class="card">${items.map(p => { const r = BY[p.id]; return `<div class="lab-row"><a class="nm" href="#/r/${r.id}"><b>${esc(r.zh)}</b><small>${esc(r.en || '')}</small></a><div class="stepper"><button data-act="party-n" data-id="${r.id}" data-d="-1">−</button><span>${p.n}</span><button data-act="party-n" data-id="${r.id}" data-d="1">+</button></div><span class="unit">杯</span></div>`; }).join('')}
      <div class="row wrap" style="margin-top:10px"><button class="btn sm" data-act="party-all" data-d="1">全部 +1</button><button class="btn sm" data-act="party-all" data-d="5">全部 +5</button><button class="btn sm" data-act="party-clear">清空</button></div></div>
      <div class="card"><h3>${ic('cart')} 采购 / 备料清单 · 共 ${cups} 杯</h3>${rows.map(([i, u, v]) => {
        const g = ING[i]; const ml = u === 'ml';
        const bottle = ml && ['spirit', 'liqueur', 'amaro', 'vermouth', 'wine'].includes(g.cat) ? `约 ${Math.ceil(v / 700 * 10) / 10} 瓶(700ml)` : ml && v >= 1000 ? `约 ${fmt(v / 1000)} L` : '';
        return `<div class="ing-item"><span><b>${g.zh}</b><br><span class="faint">${(g.brands || []).slice(0, 2).join(' / ')}</span></span><span style="text-align:right"><b>${fmt(v)} ${UNIT[u]}</b><br><span class="faint">${bottle}</span></span></div>`;
      }).join('')}
      <div class="ing-item"><span><b>冰块</b></span><span><b>约 ${fmt(cups * 0.25)} kg</b></span></div></div>
      <div class="card small"><b>整场合计</b>：纯酒精约 ${fmt(items.reduce((s, p) => s + M(BY[p.id]).a.alc * 0.789 * (BY[p.id].batch ? (BY[p.id].serve || 0) / Math.max(1, M(BY[p.id]).a.vol) : 1) * p.n, 0))}g，人均请适量；建议准备充足的饮用水与无酒精饮品。</div>` :
      `<div class="empty">${ic('party')}<p>在任意酒款详情页点“加入派对清单”，这里会自动汇总所有材料用量。</p><a class="btn primary" href="#/search">去挑酒</a></div>`);
  }, 'me');

  // ---------------------------------------------------------------- 换算
  route(/^\/convert$/, () => {
    after(() => {
      const ml = $('#cvMl'), oz = $('#cvOz'), sg = $('#cvSugar'), sy = $('#cvSyrup');
      ml.oninput = () => oz.value = ml.value ? fmt(ml.value / 29.57) : '';
      oz.oninput = () => ml.value = oz.value ? fmt(oz.value * 29.57) : '';
      sg.oninput = () => sy.value = sg.value ? fmt(sg.value * 1.5) : '';
      sy.oninput = () => sg.value = sy.value ? fmt(sy.value / 1.5) : '';
    });
    return topbar('单位换算') + `<div class="card"><h3>毫升 ⇄ 盎司</h3><div class="row"><input class="txt" id="cvMl" inputmode="decimal" placeholder="ml"><span>=</span><input class="txt" id="cvOz" inputmode="decimal" placeholder="oz"></div>
      <p class="faint" style="margin:8px 0 0">吧台习惯 1oz ≈ 30ml（精确 29.57ml）。0.75oz=22.5ml，0.5oz=15ml，0.25oz=7.5ml。</p></div>
      <div class="card"><h3>糖粉 ⇄ 单糖浆（甜度相当）</h3><div class="row"><input class="txt" id="cvSugar" inputmode="decimal" placeholder="糖粉 g"><span>≈</span><input class="txt" id="cvSyrup" inputmode="decimal" placeholder="单糖浆 ml"></div>
      <p class="faint" style="margin:8px 0 0">2:1 浓糖浆的甜度约为 1:1 单糖浆的 1.6 倍。</p></div>
      <div class="card"><h3>小用量参考</h3><div class="kv"><dt>1 dash</dt><dd>约 0.6~1ml</dd><dt>1 滴</dt><dd>约 0.05ml</dd><dt>1 吧勺</dt><dd>约 5ml</dd><dt>1 茶匙</dt><dd>约 5ml</dd><dt>1 方糖</dt><dd>约 4g</dd><dt>半个青柠</dt><dd>约 15ml 汁</dd><dt>1 个柠檬</dt><dd>约 30~40ml 汁</dd></div></div>
      <a class="btn block" href="#/lab?new=1">${ic('flask')}酒精度计算：在配方实验室里自由组合</a>`;
  }, 'me');

  // ---------------------------------------------------------------- 口味测试
  function quiz() {
    const Q = [
      ['今晚想要什么酒精度？', [['zero', '不喝酒'], ['low', '轻松一点'], ['medium', '适中'], ['strong', '来点烈的']]],
      ['想要的风味方向？', [['fresh', '清爽气泡'], ['sour', '酸爽开胃'], ['fruity', '果香甜美'], ['bitter', '苦甜复杂'], ['creamy', '奶香甜点'], ['smoky', '烟熏草本']]],
      ['偏爱的基酒？', [['any', '都可以'], ...D.bases.slice(0, 7).map(([k, v]) => [k, v])]],
      ['什么场合？', [['before', '餐前开胃'], ['after', '餐后小酌'], ['party', '朋友派对'], ['alone', '一个人慢慢喝']]],
    ];
    const ans = [];
    const step = () => {
      if (ans.length === Q.length) return result();
      const [t, opts] = Q[ans.length];
      sheet(`<h3>${ans.length + 1}/${Q.length} · ${t}</h3><div class="chips">${opts.map(([k, v]) => `<button class="chip" data-q="${k}">${v}</button>`).join('')}</div>`, s => s.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { ans.push(b.dataset.q); step(); } }));
    };
    const result = () => {
      const [str, fl, base, occ] = ans;
      const scored = ALL.filter(r => r.src !== 'mine').map(r => {
        const m = M(r); let s = Math.random();
        if (m.strength === str) s += 6; else if (str === 'zero' && m.strength !== 'zero') s -= 50;
        if (m.tags.includes(fl)) s += 5; if (fl === 'smoky' && m.tags.includes('herbal')) s += 3;
        if (base !== 'any' && m.bases.includes(base)) s += 4;
        if (occ === 'before' && (m.tags.includes('bitter') || ['spritz', 'martini', 'negroni'].includes(r.family))) s += 3;
        if (occ === 'after' && (['flip', 'duo', 'oldfashioned'].includes(r.family) || m.tags.includes('coffee'))) s += 3;
        if (occ === 'party' && (['highball', 'fizz', 'tiki', 'spritz', 'punch'].includes(r.family))) s += 3;
        if (occ === 'alone' && ['oldfashioned', 'martini', 'negroni'].includes(r.family)) s += 3;
        if (BAR.size && !barCheck(r).miss.length) s += 2;
        return [r, s];
      }).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
      sheet(`<h3>为你挑了这几杯</h3><div class="list">${scored.map(r => card(r)).join('')}</div><div class="sheet-foot"><button class="btn block" data-act="quiz">再测一次</button></div>`, s => s.addEventListener('click', e => { if (e.target.closest('a')) closeSheet(); }));
    };
    step();
  }

  // ---------------------------------------------------------------- 摇一摇
  let motionOn = false, lastShake = 0;
  function onMotion(e) {
    const a = e.accelerationIncludingGravity; if (!a) return;
    const f = Math.abs(a.x) + Math.abs(a.y) + Math.abs(a.z);
    if (f > 38 && Date.now() - lastShake > 1200) { lastShake = Date.now(); if (location.hash === '#/home') { pickId = randomPick().id; try { navigator.vibrate && navigator.vibrate(60); } catch (x) { } render(); } }
  }
  async function enableMotion() {
    if (motionOn) { toast('摇一摇已开启，摇动手机即可换一杯'); return; }
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { const p = await DeviceMotionEvent.requestPermission(); if (p !== 'granted') return toast('未获得动作权限'); }
      if (typeof DeviceMotionEvent === 'undefined') return toast('此设备不支持摇一摇');
      window.addEventListener('devicemotion', onMotion); motionOn = true; toast('已开启，摇动手机换一杯');
    } catch (e) { toast('此设备不支持摇一摇'); }
  }

  // ---------------------------------------------------------------- 安装
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
  function installGuide() {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => deferredPrompt = null); return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), wx = /micromessenger/i.test(navigator.userAgent);
    sheet(`<h3>添加到主屏幕</h3>
      ${wx ? '<div class="card small">当前在微信内打开：请点右上角 “···” → “在浏览器打开”，再按下方步骤操作。</div>' : ''}
      <div class="card"><h3>iPhone / iPad（Safari）</h3><ol class="steps"><li>用 Safari 打开本页面</li><li>点底部的“分享”按钮（方框加向上箭头）</li><li>下滑选择“添加到主屏幕”</li><li>点“添加”，桌面上就会出现 Pine 图标</li></ol></div>
      <div class="card"><h3>安卓（Chrome / Edge / 华为、小米浏览器）</h3><ol class="steps"><li>打开浏览器菜单（右上角 ⋮ 或底部 ≡）</li><li>选择“添加到主屏幕”或“安装应用”</li><li>确认添加</li></ol></div>
      <p class="faint">${ios ? '检测到你在使用苹果设备。' : ''}安装后从桌面打开即为全屏模式；打开过一次后，断网也能正常使用。</p>`);
  }

  // ---------------------------------------------------------------- 备份
  // 备份包含照片：IndexedDB 里的图片转成 dataURL 一起导出
  async function exportData() {
    const images = {};
    if (window.PineVision) {
      try {
        for (const k of await PineVision.img.keys()) {
          const b = await PineVision.img.get(k);
          if (b) images[k] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
        }
      } catch (e) { }
    }
    const blob = new Blob([JSON.stringify({ app: 'pine', v: 2, at: new Date().toISOString(), data: store, images }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pine-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importData(file) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const j = JSON.parse(fr.result); const d = j.data || j;
        if (!d || typeof d !== 'object' || !Array.isArray(d.favs)) throw 0;
        store.favs = uniq([...store.favs, ...d.favs]);
        store.bar = uniq([...store.bar, ...(d.bar || [])]); BAR = new Set(store.bar);
        Object.assign(store.notes, d.notes || {}); Object.assign(store.rate, d.rate || {}); Object.assign(store.made, d.made || {}); Object.assign(store.tried, d.tried || {});
        const ids = new Set(store.mine.map(m => m.id)); (d.mine || []).forEach(m => { if (!ids.has(m.id)) store.mine.push(m); });
        const mergeBy = (a, b) => { const s = new Set(a.map(x => x.id)); return [...a, ...(b || []).filter(x => !s.has(x.id))]; };
        store.bottles = mergeBy(store.bottles, d.bottles);
        Object.entries(d.photos || {}).forEach(([k, v]) => { store.photos[k] = uniq([...(store.photos[k] || []), ...v]); });
        if (d.coffee) {
          const c = store.coffee = store.coffee || {};
          ['beans', 'brews', 'cups', 'suppliers'].forEach(k => { c[k] = mergeBy(c[k] || [], d.coffee[k]); });
          c.favs = uniq([...(c.favs || []), ...(d.coffee.favs || [])]);
          c.profile = Object.assign({}, d.coffee.profile || {}, c.profile || {});
          c.caff = c.caff || d.coffee.caff || [];
        }
        if (j.images && window.PineVision) Object.entries(j.images).forEach(([k, u]) => { fetch(u).then(r => r.blob()).then(b => PineVision.img.put(k, b)).catch(() => { }); });
        save(); reindex(); render(); toast('导入完成');
      } catch (e) { toast('文件格式不正确'); }
    };
    fr.readAsText(file);
  }

  // ---------------------------------------------------------------- 事件
  const A = {
    back: () => history.length > 1 ? history.back() : go(curMode === 'coffee' ? '#/c' : '#/home'),
    open: el => go('#/r/' + el.dataset.id),
    shuffle: (el, e) => { e.stopPropagation(); pickId = randomPick().id; render(); },
    motion: enableMotion,
    quiz: () => quiz(),
    filters: filterSheet,
    more: () => { shown += PAGE; drawResults(); },
    unf: el => {
      const k = el.dataset.k, v = el.dataset.v;
      if (k === 'all') Object.assign(F, newFilter(), { q: F.q, sort: F.sort });
      else if (F[k] instanceof Set) F[k].delete(v);
      else if (Array.isArray(F[k])) F[k].splice(F[k].indexOf(v), 1);
      else if (k === 'abv') { F.abvMin = 0; F.abvMax = 45; }
      else F[k] = k === 'smart' || k === 'tried' ? '' : false;
      drawResults();
    },
    freset: () => { Object.assign(F, newFilter(), { q: F.q }); closeSheet(); drawResults(); },
    fdone: () => { closeSheet(); shown = PAGE; drawResults(); },
    fav: el => { const id = el.dataset.id; store.favs = store.favs.includes(id) ? store.favs.filter(x => x !== id) : [id, ...store.favs]; save(); render(); toast(store.favs.includes(id) ? '已收藏' : '已取消收藏'); },
    made: el => { const id = el.dataset.id; store.made[id] = (store.made[id] || 0) + 1; save(); render(); toast('已记录 +1 🍸'); },
    rate: el => { const id = el.dataset.id, n = +el.dataset.n; store.rate[id] = store.rate[id] === n ? 0 : n; save(); $$('.stars button').forEach((b, k) => b.classList.toggle('on', k < store.rate[id])); },
    serv: el => { serv = Math.max(1, Math.min(50, serv + +el.dataset.d)); render(); },
    unit: el => { store.set.unit = el.dataset.u; save(); render(); },
    theme: el => { store.set.theme = el.dataset.v; save(); applyTheme(); render(); },
    'buy-sel': el => { const id = el.dataset.id; BUYSEL.has(id) ? BUYSEL.delete(id) : BUYSEL.add(id); el.classList.toggle('sel', BUYSEL.has(id)); el.textContent = BUYSEL.has(id) ? '✓' : el.dataset.n || '+'; $('#buyCombo').textContent = comboText(LAST_NEAR); },
    tol: el => { store.set.tol = el.dataset.v; save(); render(); },
    ocreng: el => { V.engine.set(el.dataset.v); render(); },
    ocrdl: async el => {
      if (el.disabled) return; el.disabled = true;
      try { await V.prefetch((p, t) => { el.textContent = `${t.replace(/（.*）/, '')} ${Math.round(p * 100)}%`; }); el.textContent = '中文增强识别已就绪，可离线使用'; toast('下载完成'); }
      catch (e) { console.error(e); el.disabled = false; el.textContent = '下载失败，点此重试（需要联网）'; }
    },
    ocrpack: async el => {
      if (el.disabled) return; el.disabled = true;
      try { await V.packs.add(el.dataset.k, p => { el.textContent = `下载中 ${Math.round(p * 100)}%`; }); toast(V.packs.list[el.dataset.k].name + '语言包已就绪'); render(); }
      catch (e) { console.error(e); el.disabled = false; el.textContent = '下载失败，点此重试'; }
    },
    ocrpackrm: async el => { await V.packs.remove(el.dataset.k); toast('已移除'); render(); },
    try: el => { const id = el.dataset.id, v = el.dataset.v; if (store.tried[id] === v) delete store.tried[id]; else store.tried[id] = v; save(); render(); },
    stepmode: () => { const id = location.hash.split('/r/')[1]; BY[decodeURIComponent(id)] && stepMode(BY[decodeURIComponent(id)]); },
    lab: el => { closeSheet(); go(`#/lab?from=${encodeURIComponent(el.dataset.id)}${el.dataset.edit ? '&edit=1' : ''}`); },
    ing: el => ingSheet(el.dataset.id),
    'ph-view': photoView,
    swaps: el => { const id = decodeURIComponent(location.hash.split('/r/')[1]); swapSheet(BY[id], +el.dataset.k); },
    close: () => closeSheet(),
    share: () => sheet(`<h3>分享</h3><div class="row wrap"><button class="btn primary" data-act="share-card">${ic('image')}生成图片卡片</button><button class="btn" data-act="share-text">${ic('share')}发送文字配方</button></div>
      <p class="faint small" style="margin-top:10px">图片卡片会带上你在“我的照片”里最新的一张。</p>`),
    'share-text': async () => {
      closeSheet();
      const id = decodeURIComponent(location.hash.split('/r/')[1]); const r = BY[id];
      const text = `${r.zh} ${r.en || ''}\n` + r.ings.map(x => `· ${ingName(x.i)} ${amtText(x)}`).join('\n') + `\n${(r.methods || []).map(methodL).join(' → ')} · ${glassL(r.glass)}${r.garnish ? ' · 装饰：' + r.garnish : ''}\n—— 来自 Pine`;
      try { if (navigator.share) await navigator.share({ title: r.zh, text }); else { await navigator.clipboard.writeText(text); toast('配方已复制'); } } catch (e) { }
    },
    'share-card': async () => {
      const id = decodeURIComponent(location.hash.split('/r/')[1]); const r = BY[id], m = M(r);
      toast('正在生成卡片…');
      const photo = (store.photos[id] || [])[0] ? await V.img.get(store.photos[id][0]) : null;
      const blob = await V.card({ title: r.zh, sub: r.en, tag: `${fmt(m.a.abv)}% · ${(r.methods || []).map(x => METHOD_EN[x]).join(' + ')} · ${glassL(r.glass)}`, color: m.color === '#d8cfb6' ? '#3e6b53' : m.color, photo,
        rows: r.ings.map(x => [ingName(x.i), amtText(x)]), lines: [r.garnish ? '装饰：' + r.garnish : ''].filter(Boolean), footer: 'Pine Cocktail · 理性饮酒' });
      closeSheet(); const res = await V.shareImage(blob, `pine-${id}.jpg`, r.zh); if (res === 'saved') toast('卡片已保存');
    },
    'party-add': el => { const id = el.dataset.id; const p = store.party.find(x => x.id === id); if (p) p.n++; else store.party.push({ id, n: 1 }); save(); toast(`已加入派对清单 <u>查看</u>`, () => go('#/party')); },
    'party-n': el => { const p = store.party.find(x => x.id === el.dataset.id); p.n = Math.max(0, p.n + +el.dataset.d); store.party = store.party.filter(x => x.n > 0); save(); render(); },
    'party-all': el => { store.party.forEach(p => p.n += +el.dataset.d); save(); render(); },
    'party-clear': () => { store.party = []; save(); render(); },
    'del-mine': el => { if (!confirm('删除这款自创配方？此操作不可撤销。')) return; store.mine = store.mine.filter(m => m.id !== el.dataset.id); save(); reindex(); go('#/list/mine'); },
    'bar-chip': el => { const id = el.dataset.id; BAR.has(id) ? BAR.delete(id) : BAR.add(id); store.bar = [...BAR]; save(); el.classList.toggle('on'); clearTimeout(A._bt); A._bt = setTimeout(() => { const y = scrollY; const open = $$('.cat-block').map(d => d.open); const q = ($('#barQ') || {}).value; render(); $$('.cat-block').forEach((d, k) => d.open = open[k]); if (q) { $('#barQ').value = q; $('#barQ').oninput(); } scrollTo(0, y); }, 900); },
    'bar-tog': el => { const id = el.dataset.id; BAR.has(id) ? BAR.delete(id) : BAR.add(id); store.bar = [...BAR]; save(); closeSheet(); toast(BAR.has(id) ? `已把 ${ingName(id)} 加入吧台` : `已移除 ${ingName(id)}`); render(); },
    'bar-clear': () => { if (!BAR.size || !confirm('清空吧台库存？')) return; BAR.clear(); store.bar = []; save(); render(); },
    preset: el => { PRESETS[el.dataset.k].forEach(i => BAR.add(i)); store.bar = [...BAR]; save(); render(); toast('已导入，可继续增减'); },
    'lab-add': () => pickIngredient('添加材料', null, id => { const g = ING[id]; LAB.ings.push({ i: id, amt: g.cat === 'bitters' ? 2 : ['fruit', 'herb'].includes(g.cat) ? 1 : g.cat === 'mixer' ? 90 : 15, unit: g.cat === 'bitters' ? 'dash' : ['fruit', 'herb'].includes(g.cat) ? 'pc' : 'ml' }); drawLab(); }),
    'lab-swap': el => { const k = +el.dataset.k; pickIngredient('替换 ' + ingName(LAB.ings[k].i), LAB.ings[k].i, id => { LAB.ings[k].i = id; delete LAB.ings[k].raw; delete LAB.ings[k].brand; drawLab(); }); },
    'lab-amt': el => { const x = LAB.ings[+el.dataset.k]; if (x.unit === 'top') x.unit = 'ml'; x.amt = Math.max(0, Math.round(((x.amt || 0) + +el.dataset.d) * 10) / 10); drawLab(); },
    'lab-del': el => { LAB.ings.splice(+el.dataset.k, 1); drawLab(); },
    'lab-save': () => {
      if (!LAB.ings.length) return toast('先添加一些材料');
      const rec = { id: LAB.editId || 'my-' + Date.now().toString(36), zh: (LAB.name || '我的新酒').trim(), en: LAB.en, family: LAB.family, methods: LAB.methods.length ? LAB.methods : ['build'],
        glass: LAB.glass, ice: LAB.ice, garnish: LAB.garnish, story: LAB.story, ings: LAB.ings.map(x => { const o = { i: x.i, raw: x.raw || ingName(x.i), unit: x.unit }; if (x.amt != null) o.amt = x.amt; if (x.opt) o.opt = 1; return o; }), parent: LAB.parent || undefined };
      const k = store.mine.findIndex(m => m.id === rec.id);
      if (k >= 0) store.mine[k] = rec; else store.mine.unshift(rec);
      save(); reindex(); LAB = null; toast('已保存到“我的配方”'); go('#/r/' + rec.id);
    },
    brand: el => brandSheet(SPI[el.dataset.s], +el.dataset.k),
    install: installGuide,
    export: exportData,
  };
  Object.assign(A, XA);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName !== 'A') e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.set) { store.set[t.dataset.set] = t.checked; save(); if (location.hash.startsWith('#/bar')) render(); }
    if (t.id === 'importFile' && t.files[0]) importData(t.files[0]);
  });
  // ---------- 滑杆微调：每个滑杆两侧自动加 −/+，按一下走一格，按住连续走 ----------
  // 页面重画会换掉滑杆，所以记下能重新找到它的选择器（id 或第一个 data-* 属性）
  function rangeSel(r) {
    if (r.id) return '#' + CSS.escape(r.id);
    const a = [...r.attributes].find(x => x.name.startsWith('data-') && !['data-rs', 'data-step', 'data-min', 'data-max'].includes(x.name));
    if (a) return `input[${a.name}="${CSS.escape(a.value)}"]`;
    if (r.name) return `input[name="${CSS.escape(r.name)}"]`;
    return null;
  }
  function rangeStep(r, dir) {
    // 滑杆用 step/min/max；文字输入框用 data-step/data-min/data-max
    const R = r.type === 'range', st = parseFloat(R ? r.step : r.dataset.step) || 1;
    const lo = parseFloat(R ? r.min : r.dataset.min), hi = parseFloat(R ? r.max : r.dataset.max);
    const dec = (String(st).split('.')[1] || '').length, now = parseFloat(r.value);
    // 空的输入框：从 data-start（没有就最小值，再没有就 0）开始
    let v = isNaN(now) ? (r.dataset.start != null ? +r.dataset.start : isNaN(lo) ? 0 : lo) : +(now + dir * st).toFixed(dec);
    if (!isNaN(lo)) v = Math.max(lo, v); if (!isNaN(hi)) v = Math.min(hi, v);
    if (v === now) return false;
    r.value = v;
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  function syncRangeBtns(w) {
    const r = w.querySelector('input'); if (!r) return;
    const R = r.type === 'range', v = parseFloat(r.value);
    w.firstChild.disabled = isNaN(v) || v <= parseFloat(R ? r.min : r.dataset.min); w.lastChild.disabled = v >= parseFloat(R ? r.max : r.dataset.max);
  }
  function enhanceRange(r) {
    if (r.dataset.rs || r.closest('.rstep')) return;
    r.dataset.rs = 1;
    const w = document.createElement('span'); w.className = r.type === 'range' ? 'rstep' : 'rstep num';
    // 原来写在滑杆上的宽度/伸缩挪到外层，滑杆自己占满剩余空间
    if (r.style.flex) { w.style.flex = r.style.flex; r.style.flex = ''; }
    if (r.style.width) { w.style.width = r.style.width; r.style.width = ''; }
    if (r.style.marginTop) { w.style.marginTop = r.style.marginTop; r.style.marginTop = ''; }
    r.replaceWith(w);
    const mk = (dir, t, lab) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rs-b'; b.dataset.dir = dir; b.textContent = t; b.setAttribute('aria-label', lab); return b; };
    w.append(mk(-1, '−', '减小'), r, mk(1, '+', '增大'));
    syncRangeBtns(w);
  }
  (() => {
    let hold = null;
    const stop = () => { if (hold) { clearTimeout(hold.t); clearInterval(hold.i); hold = null; } };
    const cur = h => (h.r.isConnected ? h.r : h.sel && document.querySelector(h.sel));
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest('.rs-b'); if (!b || b.disabled) return;
      e.preventDefault(); stop(); if (document.activeElement && document.activeElement.blur && b.parentElement.contains(document.activeElement)) document.activeElement.blur();
      const r = b.parentElement.querySelector('input'), dir = +b.dataset.dir;
      hold = { r, sel: rangeSel(r), dir };
      rangeStep(r, dir);
      if (navigator.vibrate) try { navigator.vibrate(5); } catch (_) {}
      // 按住 0.4 秒后开始连续，越按越快
      hold.t = setTimeout(() => {
        let n = 0;
        const tick = () => { const x = hold && cur(hold); if (!x || !rangeStep(x, dir)) return stop(); if (++n === 12 && hold) { clearInterval(hold.i); hold.i = setInterval(tick, 40); } };
        if (hold) hold.i = setInterval(tick, 110);
      }, 400);
    });
    ['pointerup', 'pointercancel', 'blur'].forEach(ev => addEventListener(ev, stop));
    document.addEventListener('visibilitychange', stop);
    // 键盘（Tab 到按钮后回车/空格）：click 的 detail 为 0
    document.addEventListener('click', e => { const b = e.target.closest('.rs-b'); if (!b) return; e.preventDefault(); if (e.detail === 0) rangeStep(b.parentElement.querySelector('input'), +b.dataset.dir); });
    document.addEventListener('input', e => { const w = e.target.closest && e.target.closest('.rstep'); w && syncRangeBtns(w); }, true);
    const Q = 'input[type=range], input[data-step]';
    const scan = n => { if (n.nodeType !== 1) return; if (n.matches(Q)) enhanceRange(n); else n.querySelectorAll(Q).forEach(enhanceRange); };
    new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(scan); }).observe(document.body, { childList: true, subtree: true });
    scan(document.body);
  })();

  document.addEventListener('input', e => {
    if (e.target.id === 'note') { const id = decodeURIComponent(location.hash.split('/r/')[1]); store.notes[id] = e.target.value; if (!e.target.value) delete store.notes[id]; clearTimeout(A._nt); A._nt = setTimeout(save, 400); }
  });

  function applyTheme() {
    const t = store.set.theme;
    if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
    const dark = t === 'dark' || (t === 'auto' && !matchMedia('(prefers-color-scheme: light)').matches);
    const coffee = document.documentElement.dataset.mode === 'coffee';
    $('meta[name=theme-color]').setAttribute('content', coffee ? (dark ? '#16100c' : '#f6efe6') : (dark ? '#0e1311' : '#f5f1e8'));
  }

  // ---------------------------------------------------------------- 启动
  function ageGate() {
    if (store.set.age || $('.age-gate')) return;
    const el = document.createElement('div'); el.className = 'age-gate';
    el.innerHTML = `${LOGO}<h1 class="serif">Pine Cocktail</h1><p class="muted">调酒配方 · 吧台助手 · 离线可用</p><p>调酒板块包含酒精饮品内容，<br>请确认你已年满 18 周岁。</p>
      <button class="btn primary" style="min-width:220px" data-ok>我已年满 18 岁，进入</button><button class="btn" style="min-width:220px" data-no>返回</button><p class="faint">理性饮酒 · 饮酒不开车</p>`;
    el.querySelector('[data-ok]').onclick = () => { store.set.age = true; save(); el.remove(); };
    el.querySelector('[data-no]').onclick = () => { el.remove(); go('#/'); };
    document.body.appendChild(el);
  }
  // ================================================================= Pine 助手：调酒板块的资料、技能、工具与提示（界面与检索在 js/assistant.js）
  const flat = (v, max = 4000) => { const out = []; const walk = x => { if (out.join('').length > max) return; if (typeof x === 'string') out.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; walk(v); return out.join(' ').slice(0, max); };
  function cocktailAssist() {
    const recUrl = r => '#/r/' + encodeURIComponent(r.id);
    const N = s => String(s || '').toLowerCase().replace(/[\s·・\-–—'’]/g, '');
    const NEG = /(不要|不想要|不想|不喜欢|讨厌|避开|别太|别|不太|不含|不加|不带|没有|没|无|少|忌)$/;
    const negAt = (q, i) => NEG.test(q.slice(Math.max(0, i - 4), i));
    // 配方里用到的材料名（中文、英文、别名）→ 材料 id，长的先匹配
    const usedIng = new Set(ALL.flatMap(r => r.ings.map(x => x.i)).flatMap(i => [i, ...anc(i)]));
    const ING_W = [];
    D.ingredients.forEach(x => { if (x.id === 'other' || !usedIng.has(x.id)) return; [x.zh, x.en, ...(x.aliases || [])].filter(n => n && N(n).length >= 2).forEach(n => ING_W.push([N(n), x.id])); });
    ING_W.sort((a, b) => b[0].length - a[0].length);
    // 只说“金酒”“朗姆”这类大类时按基酒筛选
    const BASE_OF = Object.fromEntries(D.ingredients.filter(x => x.base && !x.parent).map(x => [x.id, x.base]));
    const FLAV = [[/酸甜/, ['sour', 'sweet']], [/酸/, ['sour']], [/甜/, ['sweet']], [/苦/, ['bitter']], [/果味|果香|水果味|水果/, ['fruity']], [/草本|药草/, ['herbal']], [/花香|花味/, ['floral']],
      [/烟熏|泥煤味/, ['smoky']], [/奶香|奶油味|奶味|绵密/, ['creamy']], [/咖啡味/, ['coffee']], [/辛辣|辣|香料味/, ['spicy']], [/坚果味|坚果香/, ['nutty']], [/咸鲜|咸味|咸/, ['savory']],
      [/清爽|爽口|解腻|清新|解渴|气泡/, ['fresh']], [/干型|干爽/, ['dry']], [/浓烈|烈一点|劲大|够劲/, ['strong']], [/热饮|热的|暖身|温热/, ['hot']]];
    const STRW = [[/无酒精|不含酒精|零度|0度|不喝酒|不能喝酒|要开车|孕/, 'zero'], [/低度|度数低|不容易醉|微醺|淡一点|轻一点|低酒精|度数不高/, 'low'], [/中度|度数适中/, 'medium'], [/高度|度数高|很烈|烈一点的/, 'strong']];
    const METHW = [[/摇和|雪克|摇出来|摇的/, 'shake'], [/搅拌|搅和/, 'stir'], [/兑和|直接兑/, 'build'], [/捣压|捣/, 'muddle'], [/冰沙|搅打/, 'blend']];
    const OCCW = [[/餐前|开胃/, 'aperitif'], [/餐后|饭后|消食/, 'digestif'], [/睡前|睡觉前/, 'nightcap'], [/早午餐|brunch/i, 'brunch'], [/派对|聚会|party|轰趴/i, 'party'], [/夏天|夏日|解暑|消暑/, 'summer'], [/冬天|冬日|御寒/, 'winter']];
    const ALGW = [[/(不要|不含|不吃|没有|不能吃|过敏).{0,3}(鸡)?蛋|蛋.{0,2}过敏/, 'egg'], [/乳糖不耐|(不要|不含|不喝|不能喝|过敏).{0,3}(奶|乳)|(奶|乳).{0,2}过敏/, 'dairy'], [/坚果过敏|(不要|不含).{0,2}坚果/, 'nuts'], [/(不要|不含|不想|怕).{0,3}咖啡因/, 'caffeine']];
    function ingsIn(q) {
      const n = N(q), out = []; let rest = n;
      for (const [w, id] of ING_W) { const i = rest.indexOf(w); if (i < 0) continue; out.push({ id, neg: negAt(rest, i), w }); rest = rest.slice(0, i) + '□'.repeat(w.length) + rest.slice(i + w.length); }
      return out;
    }
    function recipeIn(q) {
      const n = N(q); let best = null, bl = 0;
      for (const r of ALL) for (const nm of [r.zh, r.en]) { const k = N(nm); if (k.length >= (/[a-z]/.test(k) ? 4 : 2) && n.includes(k) && k.length > bl) { best = r; bl = k.length; } }
      return best;
    }
    function parse(q) {
      const f = { base: [], fin: [], fout: [], str: [], method: [], ingIn: [], ingOut: [], occ: [], noalg: [], easy: false, can: false, have: null };
      const n = N(q);
      FLAV.forEach(([re, tags]) => { const m = n.match(re); if (m && !(tags[0] === 'nutty' && /过敏/.test(n))) (negAt(n, m.index) ? f.fout : f.fin).push(...tags); });
      if (/不太甜|别太甜|少甜|不甜|不要太甜/.test(n)) { f.fin = f.fin.filter(t => t !== 'sweet'); if (!f.fout.includes('sweet')) f.fout.push('sweet'); }
      STRW.forEach(([re, v]) => { if (re.test(n)) f.str.push(v); });
      METHW.forEach(([re, v]) => { if (re.test(n)) f.method.push(v); });
      OCCW.forEach(([re, v]) => { if (re.test(q)) f.occ.push(v); });
      ALGW.forEach(([re, v]) => { if (re.test(n)) f.noalg.push(v); });
      f.easy = /新手|简单|容易|好做|入门|材料少|快手/.test(n);
      const hv = q.match(/(?:我有|只有|家里有|手头有|手上有|用)(.+?)(?:能|可以|可)(?:调|做)/);
      if (hv) { const ids = ingsIn(hv[1]).filter(x => !x.neg).map(x => x.id); if (ids.length) f.have = new Set(ids); }
      else if (/我能调|能调什么|可以调什么|现在能调|吧台(里)?能/.test(n)) f.can = true;
      if (!f.have) ingsIn(q).forEach(x => {
        if (x.neg) f.ingOut.push(x.id);
        else if (BASE_OF[x.id]) f.base.push(BASE_OF[x.id]);
        else if (!['coffee'].includes(x.id) || !f.fin.includes('coffee')) f.ingIn.push(x.id);
      });
      // 已按过敏原排除（不含蛋）时，不再单列“不含蛋清”
      if (f.noalg.includes('egg')) f.ingOut = f.ingOut.filter(i => !['egg_white', 'egg_yolk', 'egg'].includes(i));
      if (f.noalg.includes('dairy')) f.ingOut = f.ingOut.filter(i => !['cream', 'milk', 'yogurt'].includes(i));
      Object.keys(f).forEach(k => { if (Array.isArray(f[k])) f[k] = uniq(f[k]); });
      f.n = ['base', 'fin', 'fout', 'str', 'method', 'ingIn', 'ingOut', 'occ', 'noalg'].reduce((s, k) => s + f[k].length, 0) + (f.easy ? 1 : 0) + (f.can ? 1 : 0) + (f.have ? 1 : 0);
      return f;
    }
    // 用找酒页的筛选逻辑算结果（临时换掉筛选状态，算完恢复）
    function find(f) {
      const keep = Object.assign({}, F);
      Object.assign(F, newFilter());
      f.base.forEach(x => F.base.add(x)); f.fin.forEach(x => F.fin.add(x)); f.fout.forEach(x => F.fout.add(x)); f.str.forEach(x => F.str.add(x)); f.method.forEach(x => F.method.add(x));
      F.ingIn = f.ingIn.slice(); F.ingOut = f.ingOut.slice(); f.occ.forEach(x => F.occ.add(x)); f.noalg.forEach(x => F.noAlg.add(x)); F.can = f.can; if (f.easy) F.smart = 'easy';
      let res = runFilter();
      Object.assign(F, keep);
      if (f.have) res = res.filter(r => !barCheck(r, f.have).miss.length);
      const p = new URLSearchParams();
      [['base', f.base], ['flavor', f.fin], ['noflavor', f.fout], ['str', f.str], ['method', f.method], ['ing', f.ingIn], ['noing', f.ingOut], ['occ', f.occ], ['noalg', f.noalg]].forEach(([k, v]) => v.length && p.set(k, v.join(',')));
      if (f.can) p.set('can', '1'); if (f.easy) p.set('smart', 'easy');
      return { res, url: '#/search?' + p.toString().replace(/%2C/g, ',') };
    }
    const condText = f => [f.base.map(b => BASE_L[b]), f.fin.map(t => FLAVOR_L[t]), f.fout.map(t => '不' + FLAVOR_L[t]), f.str.map(s => STR_L[s]), f.method.map(m => METHOD_ZH[m]), f.ingIn.map(i => '含' + ingName(i)), f.ingOut.map(i => '不含' + ingName(i)), f.occ.map(o => OCC_L[o]), f.noalg.map(a => '不含' + ALLERGEN_L[a]), f.easy ? ['新手易做'] : [], f.can ? ['吧台能调'] : [], f.have ? ['只用' + [...f.have].map(ingName).join('、')] : []].flat().join(' · ');
    function recipeText(r) {
      const m = M(r), st = genSteps(r).list;
      return { m, st, ings: r.ings.map(x => `${ingName(x.i)}${x.raw && x.raw !== ingName(x.i) ? `（${x.raw}）` : ''} ${amtText(x)}${x.opt ? '（可选）' : ''}`) };
    }
    function recipeReply(r) {
      const { m, st, ings } = recipeText(r);
      return { html: `<h4><a href="${recUrl(r)}">${esc(r.zh)}</a> <span class="faint small">${esc(r.en || '')}</span></h4>
        <p class="small faint">约 ${fmt(m.a.abv)}% · ${esc(STR_L[m.strength])} · ${esc((r.methods || []).map(x => METHOD_ZH[x]).join(' + '))}${glassL(r.glass) ? ' · ' + esc(glassL(r.glass)) : ''}</p>
        <p><b>材料</b></p><ul>${ings.map(s => `<li>${esc(s)}</li>`).join('')}</ul><p><b>做法</b></p><ol>${st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        ${BAR.size ? (() => { const c = barCheck(r); return `<p class="small">${c.miss.length ? `吧台还差：${esc(c.miss.map(ingName).join('、'))}` : '你的吧台材料够，现在就能调。'}${c.sub.length ? ' ' + esc(subText(c)) : ''}</p>`; })() : ''}`,
        text: `${r.zh}：${ings.join('；')}。做法：${st.join('；')}`, acts: [{ label: '打开配方', url: recUrl(r) }, { label: '分步调制', act: 'stepmode-of', data: { id: r.id } }] };
    }
    function listReply(f, intro) {
      const { res, url } = find(f);
      if (!res.length) return { html: `<p>按「${esc(condText(f))}」没有找到合适的酒。可以少加一两个条件再试。</p>`, text: '没有找到' };
      // 只有说“随便/随机/盲盒”时才随机挑一杯；“推荐一杯 xx 的”给出列表
      const rnd = /随便|随机|盲盒|今晚来一杯/.test(intro || '');
      const pick = rnd ? [res[Math.floor(Math.random() * res.length)]] : res.slice(0, 5);
      return { html: `<p>${rnd ? '就它了：' : `按「${esc(condText(f))}」找到 <b>${res.length}</b> 款${res.length > 5 ? '，先看这几款' : ''}：`}</p><div class="list">${pick.map(r => card(r)).join('')}</div>`,
        text: pick.map(r => r.zh).join('、'), acts: res.length > pick.length ? [{ label: `在找酒页查看全部 ${res.length} 款`, url }] : [] };
    }
    const pageRecipe = c => c.page && c.page.kind === 'recipe' ? BY[c.page.id] : null;
    const skills = [
      // 配方：做法、故事、能不能调、替代、类似
      (q, c) => {
        let r = recipeIn(q);
        if (!r && /这杯|这款|这个酒|它|这道/.test(q)) r = pageRecipe(c);
        if (!r) return null;
        const n = N(q);
        return {
          score: 3, run: () => {
            if (/故事|历史|由来|起源|来历|典故|为什么叫/.test(n)) return r.story ? { html: `<h4><a href="${recUrl(r)}">${esc(r.zh)}</a> 的故事</h4><p>${esc(r.story)}</p>${refLinks(r.refs)}`, text: r.story } : { html: `应用资料里没有「${esc(r.zh)}」的故事。`, text: '没有故事' };
            if (/代替|替代|替换|换成|没有.+怎么办|用什么/.test(n)) {
              const named = ingsIn(q).map(x => x.id).filter(id => r.ings.some(y => y.i === id || anc(y.i).includes(id)));
              const ids = named.length ? named : uniq(r.ings.filter(x => !x.opt && !(ING[x.i] || {}).staple).map(x => x.i));
              const rows = ids.map(id => { const real = (r.ings.find(y => y.i === id || anc(y.i).includes(id)) || {}).i || id; const s = swaps(real, (r.ings.find(y => y.i === real) || {}).alts).slice(0, 5); return `<li><b>${esc(ingName(real))}</b>：${s.length ? esc(s.map(ingName).join('、')) : '没有收录合适的替代'}</li>`; });
              return { html: `<p><a href="${recUrl(r)}">${esc(r.zh)}</a> 里的材料可以这样替换（按材料分类推算，口味会有变化）：</p><ul>${rows.join('')}</ul>`, text: '替代方案' };
            }
            if (/类似|相似|差不多|变化|改编|同类|同款/.test(n)) {
              const vs = (r.variants || []).map(v => BY[v.id || v] || ALL.find(x => x.zh === (v.zh || v))).filter(Boolean);
              const fam = ALL.filter(x => x.family === r.family && x.id !== r.id && !vs.includes(x)).slice(0, 5 - Math.min(5, vs.length));
              const all = vs.concat(fam).slice(0, 6);
              return all.length ? { html: `<p>和 <a href="${recUrl(r)}">${esc(r.zh)}</a> ${vs.length ? '有关的变化与改编、' : ''}同属「${esc((FAM[r.family] || {}).zh || '')}」骨架的酒：</p><div class="list">${all.map(x => card(x)).join('')}</div>`, text: all.map(x => x.zh).join('、') } : { html: '没有找到类似的酒。', text: '' };
            }
            if (/能调|能做|还差|缺什么|缺啥|够不够|能不能调/.test(n)) {
              if (!BAR.size) return { html: '你还没在吧台登记材料。登记后我就能告诉你每款酒还差什么。', text: '', acts: [{ label: '去登记吧台', url: '#/bar' }] };
              const ck = barCheck(r);
              return { html: `<p><a href="${recUrl(r)}">${esc(r.zh)}</a>：${ck.miss.length ? `还差 <b>${esc(ck.miss.map(ingName).join('、'))}</b>` : '<b>吧台材料够，现在就能调</b>'}${ck.sub.length ? `（${esc(subText(ck))}）` : ''}</p>`, text: ck.miss.length ? '还差' + ck.miss.map(ingName).join('、') : '能调' };
            }
            return recipeReply(r);
          },
        };
      },
      // 吧台：能调什么、买什么
      (q) => {
        const n = N(q);
        if (!/吧台|库存/.test(n) || !/能调|总结|状态|还差|买什么|买哪|采购|划算|建议|有什么/.test(n)) return null;
        return {
          score: 2.8, run: () => {
            if (!BAR.size) return { html: '你的吧台还是空的。先在吧台里勾选你有的酒和材料，我就能算出能调什么、再买哪样最划算。', text: '', acts: [{ label: '去吧台', url: '#/bar' }] };
            const bs = barSummary();
            return { html: `<p>你的吧台有 ${BAR.size} 样材料：现在能调 <b>${bs.can.length}</b> 款，只差 1 样的有 ${bs.one.length} 款。</p>${bs.can.length ? `<div class="list">${bs.can.slice(0, 4).map(r => card(r)).join('')}</div>` : ''}${bs.buy.length ? `<p>再买这些最划算：${bs.buy.slice(0, 4).map(([i, k]) => `<b>${esc(ingName(i))}</b>（多解锁 ${k} 款）`).join('、')}</p>` : ''}`,
              text: `能调${bs.can.length}款`, acts: [{ label: '打开吧台', url: '#/bar' }, bs.can.length ? { label: '看全部能调的', url: '#/search?can=1' } : null].filter(Boolean) };
          },
        };
      },
      // 材料：是什么、用什么代替、有哪些品牌
      (q, c) => {
        const n = N(q);
        if (recipeIn(q)) return null;
        const xs = ingsIn(q); if (!xs.length) return null;
        const id = xs[0].id, g = ING[id];
        const sub = /代替|替代|替换|换成|没有.+怎么办|用什么/.test(n), what = /是什么|什么酒|介绍|品牌|哪些牌子|推荐.{0,2}牌子/.test(n);
        if (!sub && !what) return null;
        return {
          score: 2.6, run: () => {
            const s = swaps(id).slice(0, 6), used = ALL.filter(r => r.ings.some(x => x.i === id || anc(x.i).includes(id) || desc(id).includes(x.i))).length;
            // 问“是什么”时，同名的品牌/基酒百科条目也带上一句
            const enc = what && c.search ? c.search(g.zh, { types: ['brand', 'spirit', 'style'], limit: 3 }).find(h => N(h.d.title) === N(g.zh) || N(h.d.alias).includes(N(g.en))) : null;
            return { html: `<h4>${esc(g.zh)} <span class="faint small">${esc(g.en || '')}</span></h4>${enc ? `<p>${esc(c.snippet(enc.d.text, g.zh, 200))} <a href="${esc(enc.d.url)}">${esc(enc.d.typeL)}</a></p>` : ''}
              <p class="small">${esc(CAT_L[g.cat] || '')}${g.abv ? ' · 约 ' + g.abv + '%' : ''}${g.parent ? ' · 属于' + esc(ingName(g.parent)) : ''} · ${used} 款酒用到</p>
              ${s.length ? `<p>可以用来代替：${esc(s.map(ingName).join('、'))}</p>` : '<p>没有收录合适的替代品。</p>'}${(g.brands || []).length ? `<p class="small">常见品牌：${esc(g.brands.slice(0, 6).join('、'))}</p>` : ''}`,
              text: `${g.zh} 替代：${s.map(ingName).join('、')}`, acts: [{ label: '材料详情', act: 'ing', data: { id } }, { label: `看 ${used} 款用到它的酒`, url: '#/search?ing=' + id }] };
          },
        };
      },
      // 找酒：按基酒、口味、酒精度、材料、场合等条件
      (q) => {
        const f = parse(q), n = N(q);
        const ask = /推荐|想喝|来一杯|来杯|找|有什么|有哪些|哪些|哪款|适合|能调|喝点|一款|一杯|给我|随便|随机|盲盒/.test(n);
        if (!f.n && !/随便|随机|来一杯|推荐一杯|盲盒|喝点什么/.test(n)) return null;
        if (!ask && f.n < 2 && !f.have) return null;
        // “……比……多吗”“为什么”“有什么区别”这类是知识问题，不是找酒
        if (!ask && /吗|为什么|比较|区别|是不是|多少/.test(n)) return null;
        if (/区别|比较|为什么|是什么|不同|差别/.test(n) && !/推荐|想喝|来一杯|来杯|给我/.test(n)) return null;
        // 明确在要酒（推荐/想喝 + 基酒或“鸡尾酒”）时分数高一些，在咖啡板块问也能找到
        const strong = ask && (f.base.length || /鸡尾酒|cocktail/.test(n));
        return { score: (strong ? 2.6 : 2) + Math.min(1, f.n * 0.2), run: () => listReply(f, q) };
      },
    ];
    const tools = [
      { name: 'find_cocktails', description: '按条件在应用的鸡尾酒库里找酒，返回酒名、酒精度、主要材料和链接。条件之间是“且”的关系。',
        parameters: { type: 'object', properties: {
          base: { type: 'array', items: { type: 'string', enum: D.bases.map(b => b[0]) }, description: '基酒大类：' + D.bases.map(b => b[0] + '=' + b[1]).join('，') },
          flavor: { type: 'array', items: { type: 'string', enum: Object.keys(FLAVOR_L) }, description: '想要的口味：' + Object.entries(FLAVOR_L).map(([k, v]) => k + '=' + v).join('，') },
          no_flavor: { type: 'array', items: { type: 'string', enum: Object.keys(FLAVOR_L) }, description: '不要的口味' },
          strength: { type: 'array', items: { type: 'string', enum: Object.keys(STR_L) }, description: '酒精度档：' + Object.entries(STR_L).map(([k, v]) => k + '=' + v).join('，') },
          ingredients: { type: 'array', items: { type: 'string' }, description: '必须包含的材料名（中文或英文）' },
          exclude_ingredients: { type: 'array', items: { type: 'string' }, description: '不能包含的材料名' },
          have_only: { type: 'array', items: { type: 'string' }, description: '用户手头只有这些材料时，列出能调的酒' },
          occasion: { type: 'array', items: { type: 'string', enum: Object.keys(OCC_L) }, description: '场合：' + Object.entries(OCC_L).map(([k, v]) => k + '=' + v).join('，') },
          can_make_with_my_bar: { type: 'boolean', description: '只看用户吧台现在能调的' }, easy: { type: 'boolean', description: '新手易做（材料少、无需自制）' },
          limit: { type: 'integer', description: '最多返回几款，默认 6' } } },
        run: a => {
          const ids = names => uniq((names || []).flatMap(nm => { const x = ingsIn(nm); return x.length ? [x[0].id] : []; }));
          const f = { base: a.base || [], fin: a.flavor || [], fout: a.no_flavor || [], str: a.strength || [], method: [], ingIn: ids(a.ingredients), ingOut: ids(a.exclude_ingredients), occ: a.occasion || [], noalg: [], easy: !!a.easy, can: !!a.can_make_with_my_bar, have: a.have_only && a.have_only.length ? new Set(ids(a.have_only)) : null };
          const { res, url } = find(f), top = res.slice(0, Math.min(10, a.limit || 6));
          return { data: { total: res.length, list_url: url, cocktails: top.map(r => { const m = M(r); return { name: r.zh, en: r.en, abv: fmt(m.a.abv) + '%', ingredients: uniq(r.ings.map(x => ingName(x.i))).join('、'), url: recUrl(r) }; }) }, ui: top.length ? `<div class="list">${top.slice(0, 4).map(r => card(r)).join('')}</div>` : '' };
        } },
      { name: 'get_cocktail_recipe', description: '取一款鸡尾酒的完整配方：材料与用量、做法步骤、载杯、装饰、酒精度、故事。', parameters: { type: 'object', properties: { name: { type: 'string', description: '酒名，中文或英文' } }, required: ['name'] },
        run: a => { const r = recipeIn(a.name || '') || ALL.find(x => N(x.zh).includes(N(a.name)) || N(x.en).includes(N(a.name))); if (!r) return { data: { error: '应用里没有这款酒' } }; const { m, st, ings } = recipeText(r); return { data: { name: r.zh, en: r.en, abv: fmt(m.a.abv) + '%', glass: glassL(r.glass), garnish: r.garnish || '', ingredients: ings, steps: st, story: r.story || '', url: recUrl(r) }, ui: `<div class="list">${card(r)}</div>` }; } },
      { name: 'my_bar', description: '查看用户吧台：有哪些材料、现在能调几款、只差一样的酒、再买什么最划算。', parameters: { type: 'object', properties: {} },
        run: () => { const bs = barSummary(); return { data: { items: [...BAR].map(ingName), can_make: bs.can.slice(0, 15).map(r => r.zh), can_count: bs.can.length, one_missing_count: bs.one.length, best_buys: bs.buy.slice(0, 5).map(([i, k]) => ({ ingredient: ingName(i), unlocks: k })) } }; } },
      { name: 'ingredient_info', description: '查一种材料（基酒、利口酒、糖浆、果汁等）：分类、酒精度、可替代的材料、常见品牌、用到它的酒有几款。', parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
        run: a => { const x = ingsIn(a.name || ''); if (!x.length) return { data: { error: '应用里没有这种材料' } }; const g = ING[x[0].id]; return { data: { name: g.zh, en: g.en, category: CAT_L[g.cat], abv: g.abv || null, parent: g.parent ? ingName(g.parent) : '', substitutes: swaps(g.id).slice(0, 8).map(ingName), brands: (g.brands || []).slice(0, 10), recipes_url: '#/search?ing=' + g.id } }; } },
    ];
    return {
      mode: 'cocktail',
      docs: () => {
        const out = [];
        ALL.forEach(r => { const m = M(r); out.push({ type: 'recipe', typeL: '鸡尾酒', title: r.zh, alias: [r.en, (FAM[r.family] || {}).zh, m.bases.map(b => BASE_L[b]).join(' ')].join(' '), text: [r.ings.map(x => ingName(x.i) + ' ' + amtText(x)).join('，'), r.taste, r.garnish && '装饰：' + r.garnish, r.story].filter(Boolean).join('。'), url: recUrl(r) }); });
        D.ingredients.forEach(x => { if (x.id === 'other' || !usedIng.has(x.id)) return; out.push({ type: 'ing', typeL: '材料', title: x.zh, alias: [x.en, ...(x.aliases || []), ...(x.brands || [])].join(' '), text: `${CAT_L[x.cat] || ''}${x.abv ? '，约 ' + x.abv + '%' : ''}${x.parent ? '，属于' + ingName(x.parent) : ''}。可替代：${swaps(x.id).slice(0, 6).map(ingName).join('、')}`, url: '#/search?ing=' + x.id }); });
        SP.forEach(s => {
          out.push({ type: 'spirit', typeL: '基酒百科', title: s.zh, alias: [s.en, ...(s.aka || [])].join(' '), text: [s.tagline, s.summary, flat(s.definition, 1500), flat(s.production, 1500)].join(' '), url: '#/spirits/' + s.id });
          (s.styles || []).forEach(st => out.push({ type: 'style', typeL: s.zh + '·风格', title: st.zh, alias: st.en, text: [st.def, st.flavor, flat(st.examples)].join(' '), url: '#/spirits/' + s.id }));
          (s.brands || []).forEach(b => out.push({ type: 'brand', typeL: s.zh + '·品牌', title: b.zh, alias: b.en, text: [b.style, b.country, b.region, b.founded && b.founded + ' 年创立', b.owner && '归属：' + b.owner, b.story, flat(b.profile), flat(b.products)].filter(Boolean).join('。'), url: '#/spirits/' + s.id }));
        });
        TOPICS.forEach(t => out.push({ type: 'topic', typeL: '专题', title: t.zh, text: flat(t, 6000), url: '#/topic/' + t.id }));
        W.methods.forEach(m => out.push({ type: 'wiki', typeL: '调制方法', title: m.zh, alias: m.en, text: [m.when, ...(m.how || []), m.tip].join('。'), url: '#/wiki/methods' }));
        W.glasses.forEach(g => out.push({ type: 'wiki', typeL: '载杯', title: g.zh, alias: g.en, text: `${g.ml}，${g.use}`, url: '#/wiki/glass' }));
        W.ice.forEach(i => out.push({ type: 'wiki', typeL: '冰', title: i.zh, alias: i.en, text: i.use, url: '#/wiki/glass' }));
        W.terms.forEach(([en, zh]) => out.push({ type: 'wiki', typeL: '调酒术语', title: en, text: zh, url: '#/wiki/terms' }));
        W.training.forEach(t => out.push({ type: 'wiki', typeL: '技法训练', title: t.title, text: (t.items || []).join('。'), url: '#/wiki/training' }));
        D.families.filter(f => f.slots.length).forEach(f => out.push({ type: 'wiki', typeL: '配方骨架', title: f.zh, text: [f.core, f.ratio, f.desc].join('。'), url: '#/wiki/families#' + f.id }));
        allPreps().forEach(p => out.push({ type: 'prep', typeL: '自制备料', title: p.name, text: p.how, url: '#/wiki/preps' }));
        return out;
      },
      pages: [
        { names: ['发现', '调酒首页', '鸡尾酒首页', 'cocktail'], url: '#/home', title: '发现' }, { names: ['找酒', '搜酒', '筛选', '搜索'], url: '#/search', title: '找酒' },
        { names: ['吧台', '我的吧台', '库存'], url: '#/bar', title: '我的吧台' }, { names: ['基酒', '基酒百科', '烈酒百科'], url: '#/spirits', title: '基酒百科' },
        { names: ['百科', '调酒百科'], url: '#/wiki', title: '调酒百科' }, { names: ['我的', '设置', '个人中心'], url: '#/me', title: '我的' },
        { names: ['酒库', '我的酒库', '酒瓶'], url: '#/cellar', title: '我的酒库' }, { names: ['收藏', '我的收藏'], url: '#/list/favs', title: '我的收藏' },
        { names: ['想试清单', '想试'], url: '#/list/want', title: '想试清单' }, { names: ['我的配方', '自创配方'], url: '#/list/mine', title: '我的配方' },
        { names: ['调过的酒', '调酒记录'], url: '#/list/made', title: '调过的酒' }, { names: ['最近看过', '浏览记录'], url: '#/list/hist', title: '最近看过' },
        { names: ['配方实验室', '实验室', '从零创作', '创作一杯'], url: '#/lab?new=1', title: '配方实验室' }, { names: ['派对', '派对批量', '批量计算'], url: '#/party', title: '派对批量计算' },
        { names: ['单位换算', '换算', '酒精度计算'], url: '#/convert', title: '单位换算 · 酒精度计算' }, { names: ['调制方法', '调法'], url: '#/wiki/methods', title: '调制方法' },
        { names: ['载杯', '酒杯', '杯型', '冰块'], url: '#/wiki/glass', title: '载杯与冰' }, { names: ['术语表', '调酒术语'], url: '#/wiki/terms', title: '术语表' },
        { names: ['配方骨架', '骨架'], url: '#/wiki/families', title: '配方骨架' }, { names: ['自制备料', '糖浆做法'], url: '#/wiki/preps', title: '自制备料' },
        { names: ['技法训练', '训练'], url: '#/wiki/training', title: '技法训练' }, { names: ['材料百科', '基酒与材料'], url: '#/wiki/ingredients', title: '基酒与材料' },
        { names: ['理性饮酒'], url: '#/wiki/responsible', title: '理性饮酒' },
        { names: ['识图', '拍照识别', '扫酒标', '拍酒标', '拍酒单', '识别酒标'], act: 'scan-cocktail', title: '识图' },
        { names: ['口味测试', '帮我选一杯'], act: 'quiz', title: '口味测试' },
        { names: ['启动页', '首页选择', '选择板块'], url: '#/', title: '启动页' },
      ],
      page: (path) => {
        let m = path.match(/^\/r\/(.+)$/);
        if (m) { const r = BY[decodeURIComponent(m[1])]; if (r) return { kind: 'recipe', id: r.id, title: r.zh, info: `${r.en || ''}，材料：${uniq(r.ings.map(x => ingName(x.i))).join('、')}` }; }
        m = path.match(/^\/spirits\/(\w+)$/); if (m && SPI[m[1]]) return { kind: 'spirit', title: SPI[m[1]].zh + '（基酒百科）' };
        const t = { '/home': '发现', '/search': '找酒', '/bar': `我的吧台（${BAR.size} 样材料）`, '/spirits': '基酒百科', '/wiki': '调酒百科', '/me': '我的', '/cellar': '我的酒库', '/lab': '配方实验室', '/party': '派对批量计算', '/convert': '单位换算' }[path];
        return t ? { kind: 'page', title: t } : null;
      },
      skills, tools,
      suggest: c => {
        const r = pageRecipe(c);
        if (r) return [`${r.zh}怎么做`, BAR.size ? '这杯我还差什么' : '这杯的材料能用什么代替', '有类似的酒吗', `${r.zh}的故事`];
        if (c.path === '/bar') return ['我的吧台能调什么', '再买哪样最划算', '我有金酒和汤力水能调什么'];
        return ['推荐一杯清爽的金酒鸡尾酒', '不太甜的威士忌鸡尾酒', '无酒精的有哪些', '莫吉托怎么做', '金巴利可以用什么代替', '打开吧台'];
      },
      tip: c => {
        const r = pageRecipe(c);
        if (r && BAR.size) { const ck = barCheck(r); return ck.miss.length ? (ck.miss.length <= 2 ? { key: 'miss-' + r.id, text: `这杯你还差：${ck.miss.map(ingName).join('、')}`, ask: '这杯的材料能用什么代替', btn: '有替代吗' } : null) : { key: 'can-' + r.id, text: '你的吧台材料够，这杯现在就能调。', ask: `${r.zh}怎么做`, btn: '看做法' }; }
        if (c.path === '/bar' && BAR.size) { const bs = barSummary(); if (bs.buy.length) return { key: 'buy', text: `再买「${ingName(bs.buy[0][0])}」能多解锁 ${bs.buy[0][1]} 款酒。`, ask: '再买哪样最划算', btn: '看建议' }; }
        if (c.path === '/home' && new Date().getHours() >= 22) return { key: 'late', text: '夜深了，想来点低度或无酒精的？', ask: '推荐一杯低度的', btn: '推荐一杯' };
        return null;
      },
    };
  }
  // 供 Coffee 板块（js/coffee-app.js）使用的公共工具
  const ASSIST = [];
  const runAct = (name, data = {}) => { const el = document.createElement('button'); Object.entries(data).forEach(([k, v]) => { el.dataset[k] = v; }); A[name] && A[name](el); };
  if (window.PINE_COFFEE_INIT) {
    try {
      window.PINE_COFFEE_INIT({ route, ic, esc, $, $$, uniq, fmt, sheet, closeSheet, toast, store, save, topbar, after, go, render, refLinks, grad,
        act: (name, fn) => { A[name] = fn; }, stopTimers, P, scanFlow: o => scanFlow(o), scanFile: () => SCAN_FILE, assist: p => ASSIST.push(p) });
    } catch (e) { console.error('Coffee 板块加载失败', e); }
  }
  // Pine 助手（js/assistant.js）：要用到配方索引，在 reindex() 之后初始化
  let ASSISTANT = null;
  function initAssist() {
    if (!window.PINE_ASSIST_INIT || !window.MiniSearch) return;
    try {
      ASSIST.unshift(cocktailAssist());
      ASSISTANT = window.PINE_ASSIST_INIT({ esc, ic, $, $$, go, toast, store, save, sheet, closeSheet, providers: ASSIST, act: runAct });
      A.assist = el => ASSISTANT.open(el && el.dataset.ask);
      A['assist-set'] = () => ASSISTANT.settings();
      window.PineAssist = ASSISTANT;
      A['stepmode-of'] = el => { const r = BY[el.dataset.id]; if (r) { go('#/r/' + encodeURIComponent(r.id)); setTimeout(() => stepMode(r), 300); } };
    } catch (e) { console.error('Pine 助手加载失败', e); }
  }
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('sw.js').then(reg => {
      const ask = w => toast('Pine 有新版本，<u>点此更新</u>', () => w.postMessage('skip'));
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    }).catch(() => { });
    // 只有“更新”时才刷新；首次安装接管页面时不刷新
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) { reloading = true; location.reload(); } });
  }
  reindex();
  initAssist();
  applyTheme();
  matchMedia('(prefers-color-scheme: light)').addEventListener && matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
  // 切页面时关掉所有弹层和全屏层（分步调制、冲煮计时）
  window.addEventListener('hashchange', () => { closeSheet(); $$('.stepmode').forEach(x => x._close ? x._close() : x.remove()); render(); });
  render();
  registerSW();
})();
