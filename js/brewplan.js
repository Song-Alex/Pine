/* 手冲方案（Pine Coffee）：选豆 → 喝法 → 器具 → 粉量与粉水比 → 冰 → 研磨 → 水温 → 分段注水，
   每一步给推荐和说明，底部实时估算成品浓度、萃取方向和风味走向；可一键进入分段计时，冲完记录反馈，
   积累成自己的“磨豆机刻度 × 豆子 × 风味”数据库。
   数据：器具、磨豆机、分段方案等在 js/brewdata.js（每项带来源）；萃取规律来自咖啡知识库（coffee.js）。
   风味部分是“方向性估计”：按萃取规律推算哪些风味会更突出或被压住，不是保证的结果。 */
window.PINE_BREWPLAN = api => {
  'use strict';
  const { route, act, esc, ic, $, $$, sheet, closeSheet, toast, save, go, render, after, topbar, S, METHODS, beanStatus, startTimer, logSheet, fmt, fmtSec, num, uid, KB } = api;
  const DATA = window.PINE_BREWDATA || { grinders: [], drippers: [], presets: [], serves: [], ice: {}, sources: {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r1 = v => Math.round(v * 10) / 10;
  S.brewplan = Object.assign({ grinder: '', last: null, saved: [] }, S.brewplan || {});
  const BP = S.brewplan;

  // ---------------------------------------------------------------- 烘焙度：从豆子“烘焙度”文字推断
  const ROASTS = [['light', '浅烘'], ['mlight', '中浅烘'], ['medium', '中烘'], ['mdark', '中深烘'], ['dark', '深烘']];
  const ROAST_I = Object.fromEntries(ROASTS.map(([k], i) => [k, i]));   // 0 浅 … 4 深
  function roastOf(t) {
    t = String(t || '');
    if (/极浅|浅中|中浅|light[- ]medium|medium[- ]light|肉桂|シナモン/i.test(t)) return /极浅/.test(t) ? 'light' : 'mlight';
    if (/中深|medium[- ]dark|full city|城市\+|フルシティ/i.test(t)) return 'mdark';
    if (/深|dark|法式|意式烘|french|italian/i.test(t)) return 'dark';
    if (/浅|light|nordic|北欧/i.test(t)) return 'light';
    if (/中|medium|city/i.test(t)) return 'medium';
    return '';
  }
  // 水温推荐：知识库“烘焙度 × 水温”（浅 92–96、中 90–93、中深 88–91、深 85–90）
  const TEMP_BY_ROAST = { light: [92, 96], mlight: [91, 94], medium: [90, 93], mdark: [88, 91], dark: [85, 90] };

  // ---------------------------------------------------------------- 冰：质量、融化与稀释（物理常数见 brewdata.js 的 ice）
  const ICE = Object.assign({ rho: 0.917, L: 334, cw: 4.18, ci: 2.1, freezer: -18 }, DATA.ice.constants || {});
  const ICE_TYPES = DATA.ice.types || [
    { id: 'cube30', name: '3 cm 方冰', shape: 'cube', a: 3 }, { id: 'cube25', name: '2.5 cm 方冰', shape: 'cube', a: 2.5 },
    { id: 'sphere', name: '冰球', shape: 'sphere', d: 5.5 }, { id: 'crushed', name: '碎冰', shape: 'bulk', bulk: 0.55 },
  ];
  // 单块冰的质量（g）：体积 × 冰的密度 0.917 g/cm³（不是 1：冰比水轻）
  function pieceMass(t, dims) {
    const d = Object.assign({}, t, dims || {});
    if (d.shape === 'cube') return (d.a || 3) ** 3 * ICE.rho;
    if (d.shape === 'box') return (d.l || 3) * (d.w || 3) * (d.h || 3) * ICE.rho;
    if (d.shape === 'sphere') return Math.PI / 6 * (d.d || 5.5) ** 3 * ICE.rho;
    return 0;
  }
  function iceMass(p) {
    const t = ICE_TYPES.find(x => x.id === p.ice.type) || ICE_TYPES[0];
    if (p.ice.mode === 'grams') return Math.max(0, num(p.ice.grams) || 0);
    if (p.ice.mode === 'dims') { const shape = p.ice.shape || 'box'; return pieceMass({ shape }, p.ice.dims) * (num(p.ice.count) || 0); }
    if (t.shape === 'bulk') return (num(p.ice.cups) || 0) * 240 * t.bulk;   // 碎冰按“杯”（240 ml）× 堆积密度（已是每 cm³ 杯容积的冰重）
    return pieceMass(t) * (num(p.ice.count) || 0);
  }
  // 热咖啡 mc g、T1 ℃ 倒在 mi g、-18℃ 的冰上，达到热平衡时融化多少冰、最终温度多少
  // 能量守恒：咖啡放出的热 = 冰升到 0℃ 的热 + 融化潜热 +（全化完时）融水升温的热；咖啡比热按水算
  function iceBalance(mc, T1, mi, Ti = ICE.freezer) {
    if (!mi || !mc) return { melt: 0, Tf: T1, left: 0 };
    const warmIce = mi * ICE.ci * (0 - Ti), heat0 = mc * ICE.cw * (T1 - 0);
    if (heat0 <= warmIce) return { melt: 0, Tf: (mc * ICE.cw * T1 + mi * ICE.ci * Ti) / (mc * ICE.cw + mi * ICE.ci), left: mi };   // 冰都没升到 0℃（极少见）
    const melt = (heat0 - warmIce) / ICE.L;
    if (melt < mi) return { melt, Tf: 0, left: mi - melt };   // 冰化不完：平衡在 0℃
    const Tf = (mc * ICE.cw * T1 - warmIce - mi * ICE.L) / ((mc + mi) * ICE.cw);   // 全部化完，再一起升温
    return { melt: mi, Tf, left: 0 };
  }

  // ---------------------------------------------------------------- 研磨：磨豆机刻度（一律存“从零点起算的格数”，数字越大越粗）
  const grinder = id => DATA.grinders.find(g => g.id === id) || null;
  // 参考区间：官方按器具给的单值 > 按烘焙度给的区间 > 手冲区间
  function gRange(g, p) {
    if (!g) return null;
    if (g.byDripper && g.byDripper[p.dripper] != null) { const v = g.byDripper[p.dripper]; return [v, v]; }
    if (g.byRoast && g.byRoast[p.roast]) return g.byRoast[p.roast];
    return g.ranges && g.ranges.pourover || null;
  }
  // 显示成机器上的读数：rnc = 圈.数字.格（泰摩 C5 ESP Pro）；rn = 圈.数字（1Zpresso Q）；dec10 = 数字.格（1Zpresso K 系列）；rot = 圈数
  function fmtSetting(g, v) {
    if (v == null) return '—';
    if (!g) return String(r1(v));
    const R = g.perRot, N = g.perNum;
    if (g.fmt === 'rnc') return `${Math.floor(v / R)}.${Math.floor((v % R) / N)}.${Math.round(v % N)}`;
    if (g.fmt === 'rn') return `${Math.floor(v / R)}.${Math.floor((v % R) / N)}${v % N ? ` +${Math.round(v % N)}格` : ''}`;
    if (g.fmt === 'dec10') return (v / 10).toFixed(1);
    if (g.fmt === 'rot') return `${r1(v / R)} 圈（${Math.round(v)} 格）`;
    return `${Math.round(v * 100) / 100}${g.step && g.step < 1 ? '' : ' 格'}`;
  }

  // ---------------------------------------------------------------- 方案默认值与推荐
  const dripper = id => DATA.drippers.find(d => d.id === id) || DATA.drippers[0] || { id: 'v60', name: 'V60', type: 'cone', flow: 'fast', microns: [500, 700] };
  const serve = id => DATA.serves.find(s => s.id === id) || DATA.serves[0] || { id: 'hot', name: '热饮', iced: false };
  function newPlan(bean) {
    const roast = roastOf(bean && bean.roastLevel) || 'medium';
    const p = {
      beanId: bean ? bean.id : '', roast, serve: 'hot', dripper: 'v60', dose: 15, ratio: 16, hotRatio: 10, temp: 0,
      ice: { type: 'cube30', mode: 'count', count: 6, grams: 120, cups: 1, shape: 'box', dims: { l: 3, w: 3, h: 3, d: 5 } },
      grinder: BP.grinder || '', setting: null, bloomX: 2.5, bloomSec: 40, n: 3, preset: 'even', pours: null, gap: 0,
    };
    p.temp = mid(TEMP_BY_ROAST[roast]);
    return p;
  }
  const mid = a => Math.round((a[0] + a[1]) / 2);
  const iced = p => !!serve(p.serve).iced;
  // 热水总量：热饮 = 粉 × 粉水比；冰饮 = 粉 × 热萃粉水比（冰另算）
  const hotWater = p => Math.round(p.dose * (iced(p) ? p.hotRatio : p.ratio));
  // 研磨推荐：先看自己的记录（同磨豆机、同器具、同类喝法里流速正常且评分高的），再看官方/资料区间。
  // “浅烘磨细、深烘磨粗”“冰手冲磨细多少”都没有找到权威的具体幅度，所以不按它们自动调整（只有 DF64 官方按烘焙度给了区间）
  function gRecommend(p) {
    const g = grinder(p.grinder); if (!g) return null;
    const rng = gRange(g, p), why = [], step = g.step || 1;
    let center = null;
    if (rng) {
      center = g.rec != null && rng[0] !== rng[1] ? g.rec : (rng[0] + rng[1]) / 2;
      why.push(rng[0] === rng[1] ? `${g.name} 用于 ${dripper(p.dripper).name}：官方给 ${fmtSetting(g, rng[0])}（${g.lvl}）` : `${g.name} 手冲参考 ${fmtSetting(g, rng[0])} – ${fmtSetting(g, rng[1])}${g.byRoast ? `（按${ROASTS[ROAST_I[p.roast]][1]}）` : ''}（${g.lvl}）`);
      if (p.dose >= 25 && rng[0] !== rng[1]) { center = Math.min(rng[1], center + (rng[1] - rng[0]) / 4); why.push('粉量大、粉层厚，流速会变慢，取区间偏粗的一侧'); }
    }
    if (iced(p) && DATA.icedGrindNote) why.push(DATA.icedGrindNote);
    const mine = myCalib(p, g);
    if (mine) { center = mine.v; why.unshift(mine.why); }
    if (center == null) return { v: null, why, range: null, mine };
    return { v: Math.round(center / step) * step, why: why.filter(Boolean), range: rng, mine };
  }
  // 自己的校准：同一台磨豆机 + 同器具 + 同类喝法（热/冰）的记录
  function myCalib(p, g) {
    const rec = S.brews.filter(b => b.plan && b.plan.grinder === g.id && b.plan.dripper === p.dripper && !!b.plan.iced === iced(p) && b.plan.setting != null);
    if (!rec.length) return null;
    const good = rec.filter(b => b.flow === 'ok' && (b.rating || 0) >= 4);
    if (good.length) { const v = median(good.map(b => b.plan.setting)); return { v, why: `你有 ${good.length} 杯流速正常、4 星以上的记录，用的刻度中位数是 ${fmtSetting(g, v)}` }; }
    const last = rec[0], step = g.step || 1, dir = g.finerIsLower === false ? -1 : 1;
    if (last.flow === 'fast') return { v: last.plan.setting - dir * step, why: `上次用 ${fmtSetting(g, last.plan.setting)} 流速偏快，调细一格` };
    if (last.flow === 'slow') return { v: last.plan.setting + dir * step, why: `上次用 ${fmtSetting(g, last.plan.setting)} 流速偏慢，调粗一格` };
    return { v: last.plan.setting, why: `上次用的刻度 ${fmtSetting(g, last.plan.setting)}` };
  }
  const median = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

  // ---------------------------------------------------------------- 分段注水
  // 预设来自 brewdata.js：weights = 各段占主注水（去掉闷蒸后）的比例；kasuya 类按总水量 40/60 切分
  function pourPlan(p) {
    const W = hotWater(p), d = dripper(p.dripper);
    const pr = DATA.presets.find(x => x.id === p.preset) || DATA.presets[0] || { id: 'even' };
    // 闷蒸水量：一般 = 粉 × 倍数；4:6 = 总水量 40% × 第一注占比；按比例分配的方案（Origami、冰手冲）= 总水量 × 第一份
    let bloom = Math.round(p.dose * p.bloomX);
    if (pr.firstShare) bloom = Math.round(W * 0.4 * pr.firstShare);
    else if (pr.shares) bloom = Math.round(W * pr.shares[0]);
    else if (pr.equalFirst) bloom = Math.round(W / (p.n + 1));
    if (pr.immersion) bloom = 0;
    let pours;
    if (p.pours && p.pours.length === p.n && Math.round(p.pours.reduce((a, b) => a + b, 0)) === W - bloom) pours = p.pours.slice();
    else if (pr.shares) pours = pr.shares.slice(1).map(x => W * x);
    else if (pr.build) pours = pr.build(W, bloom, p.n);
    else pours = Array(p.n).fill((W - bloom) / p.n);
    pours = pours.map(Math.round);
    // 四舍五入的零头补到最后一段
    pours[pours.length - 1] += W - bloom - pours.reduce((a, b) => a + b, 0);
    const target = (d.time && d.time[1]) || 180;
    const gap = p.gap || pr.gap || Math.max(20, Math.round((target - p.bloomSec - 30) / Math.max(1, pours.length)));
    let acc = bloom, steps = [];
    if (pr.immersion) {
      steps = [{ t: 0, do: `关阀，一次注入全部热水 ${W} g，轻搅让粉全部湿透`, pourTo: W, kind: 'pour', g: W }, { t: pr.immersion, do: '浸泡结束：开阀（聪明杯放到杯子上）放液', kind: 'release' }];
      return { W, bloom: 0, pours: [W], steps, gap: 0, preset: pr, estEnd: pr.immersion + 45 };
    }
    steps.push({ t: 0, do: `闷蒸：注水 ${bloom} g，让粉层全部湿透`, pourTo: bloom, kind: 'bloom' });
    pours.forEach((g, i) => { acc += g; steps.push({ t: p.bloomSec + i * gap, do: `第 ${i + 1} 段：注水 ${g} g`, pourTo: acc, kind: 'pour', g }); });
    return { W, bloom, pours, steps, gap, preset: pr, estEnd: p.bloomSec + (pours.length - 1) * gap + 45 };
  }
  // 当前器具、喝法可用的方案
  const presetsFor = p => DATA.presets.filter(x => (!x.only || x.only.includes(p.dripper)) && (!x.serves || x.serves.includes(p.serve)));

  // ---------------------------------------------------------------- 估算：萃取、浓度、风味方向
  // 萃取指数 E：0 = 按器具推荐参数冲的“居中”萃取。每一项的方向来自知识库“变量如何影响萃取”，幅度是经验估计
  function estimate(p) {
    const d = dripper(p.dripper), g = grinder(p.grinder), pp = pourPlan(p), why = [];
    let E = 0; const add = (v, t) => { if (Math.abs(v) >= 0.05) { E += v; why.push([v, t]); } };
    // 研磨：相对器具推荐粒径中心，每细 100μm 约 +1
    // 研磨：相对参考区间中心，偏离半个区间宽度约 ±0.7（没有区间时用自己的推荐值）
    const rc0 = g ? gRecommend(p) : null, ref = rc0 && rc0.v != null ? rc0.v : null;
    if (g && p.setting != null && ref != null) {
      const half = rc0.range && rc0.range[1] > rc0.range[0] ? (rc0.range[1] - rc0.range[0]) / 2 : (g.step || 1) * 3;
      const dv = (p.setting - ref) / half;
      if (Math.abs(dv) >= 0.1) add(clamp(-0.7 * dv, -2.5, 2.5), dv < 0 ? '研磨比推荐细 → 表面积大、萃取升、流速变慢' : '研磨比推荐粗 → 萃取降、流速变快');
    }
    const tr = TEMP_BY_ROAST[p.roast] || [90, 93];
    // 水温只通过萃取速度起作用：UC Davis（Batali 2020）在浓度、萃取率固定时，87–93℃ 对风味几乎没有影响
    if (p.temp > tr[1]) add((p.temp - tr[1]) / 3, '水温高于这个烘焙度的推荐 → 萃取更快、萃取率升');
    if (p.temp < tr[0]) add((p.temp - tr[0]) / 3, '水温低于推荐 → 萃取更慢、萃取率降');
    const R = pp.W / p.dose;
    if (R > 16.5) add(Math.min(0.6, (R - 16.5) * 0.15), '水多 → 萃取率略升，但后段多为苦涩物');
    if (R < 13) add((R - 13) * 0.15, '热水少（冰饮常见）→ 萃取率偏低，需要研磨细一点补偿');
    if (!pp.preset.immersion) add((p.n - 3) * 0.2, p.n > 3 ? '分段多 → 扰动和接触时间增加，萃取升（4:6 法：后段注数越多越浓）' : '分段少 → 接触时间短，萃取降');
    if (pp.bloom && pp.bloom < p.dose * 2 && !pp.preset.firstShare && !pp.preset.shares) add(-0.2, '闷蒸水不到粉重 2 倍，粉层可能湿不透（主流做法 2–3 倍）');
    if (p.dose >= 25) add(0.3, '粉层厚 → 流速慢、接触时间长');
    add(({ fast: 0, medium: 0.2, slow: 0.25, immersion: 0.35 })[d.flow] || 0, d.flowWhy || '');
    add([-0.6, -0.3, 0, 0.3, 0.6][ROAST_I[p.roast]], ROAST_I[p.roast] < 2 ? '浅烘豆体致密、难萃（知识库）' : ROAST_I[p.roast] > 2 ? '深烘豆结构疏松、易萃（知识库）' : '');
    E = clamp(E, -3, 3);
    // 萃取率：居中按 20%（知识库金杯 18–22% 的中点），每单位 E 约 ±1.2%
    const EY = clamp(20 + E * 1.2, 15, 25);
    const bev = Math.max(1, pp.W - p.dose * 2);   // 知识库：1 g 粉约吸 2 g 水
    let final = bev, ice = null, T = null;
    const sv = serve(p.serve);
    if (sv.iced) {
      const mi = iceMass(p), Tin = p.tin != null ? p.tin : sv.temp != null ? sv.temp : 80;
      const b = iceBalance(bev, Tin, mi);
      // 实际喝的时候冰不会到完全平衡：按“平衡时的融化量”给出上限，再按喝法给出常见情况
      const frac = sv.meltFrac != null ? sv.meltFrac : 1;
      const melt = b.melt * frac;
      final = bev + melt; ice = { mi, melt, left: mi - melt, eqMelt: b.melt, Tf: b.Tf, Tin };
    }
    const TDS = EY * p.dose / final;
    const band = sv.iced ? (DATA.tdsIced || [1.15, 1.45]) : [1.15, 1.45];   // 知识库：手冲 1.15–1.45%
    const strength = TDS < band[0] - 0.1 ? -2 : TDS < band[0] ? -1 : TDS > band[1] + 0.15 ? 2 : TDS > band[1] ? 1 : 0;
    // 风味方向（−2…+2，0 = 居中），按 UC Davis 咖啡中心的研究（Frost 2020、Batali 2020、Guinard 2023）：
    // 浓度 TDS 升高 → 苦、涩、醇厚、酸都升，“甜感”下降；萃取率 PE 偏低 → 酸、柑橘、莓果；PE 偏高 → 焙烤、灰烬、红茶感
    const rI = ROAST_I[p.roast] - 2, cold = sv.iced || sv.id === 'fridge' || sv.id === 'cool';
    // 中心取 1.30%（知识库手冲常见 1.15–1.45% 的中点），每 0.25% 为一级
    const tN = (TDS - 1.3) / 0.25, eN = (EY - 20) / 3;
    const f = {
      acid: clamp(0.6 * tN - 0.7 * eN - 0.3 * rI + (pp.preset.bright || 0) + (cold ? 0.3 : 0), -2, 2),
      sweet: clamp(0.6 - 0.8 * tN - 0.5 * Math.abs(EY - 18) / 3 + (pp.preset.sweet || 0) - (cold ? 0.2 : 0), -2, 2),
      bitter: clamp(0.8 * tN + 0.3 * Math.max(0, eN) + 0.3 * rI - (cold ? 0.4 : 0), -2, 2),
      roast: clamp(0.7 * eN + 0.5 * rI, -2, 2),
      body: clamp(0.7 * tN + (d.bodyAdj || 0) + (d.flow === 'immersion' ? 0.3 : 0), -2, 2),
      aroma: clamp(sv.aroma || 0, -2, 2),
      strength,
    };
    return { E, EY, TDS, final, bev, ice, f, why: why.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])), band, pp };
  }
  // 研究里没有“过萃/欠萃”这种感官属性，用萃取率高低和对应风味来说（recipes.research.md 3.7）
  const E_L = E => E < -1.2 ? ['萃取率偏低很多', 'warn'] : E < -0.5 ? ['萃取率偏低', 'warn'] : E <= 0.6 ? ['萃取率居中', 'ok'] : E <= 1.2 ? ['萃取率偏高', 'warn'] : ['萃取率偏高很多', 'red'];
  const LV = v => v <= -1.5 ? '明显弱' : v <= -0.5 ? '偏弱' : v < 0.5 ? '适中' : v < 1.5 ? '偏强' : '明显强';
  const F_L = { acid: '酸·果香', sweet: '甜感', bitter: '苦涩', roast: '焙烤·茶感', body: '醇厚', aroma: '香气', strength: '浓度' };
  // 豆袋风味词分两类：明亮型（花、柑橘、莓果、茶）在萃取居中偏低、冷饮时更突出；醇甜型（巧克力、坚果、焦糖）在萃取充分、热饮时更突出
  function noteHints(bean, est) {
    const t = String((bean && bean.notes) || '').replace(/^风味：/, '');
    if (!t) return '';
    const bright = (t.match(/茉莉|花|柑橘|柠檬|青柠|橙|葡萄柚|佛手柑|莓|樱桃|桃|杏|热带|百香果|荔枝|葡萄|苹果|梨|红茶|绿茶|乌龙|bergamot|jasmine|citrus|berry/gi) || []);
    const deep = (t.match(/巧克力|可可|坚果|榛子|杏仁|焦糖|红糖|太妃|糖蜜|枫糖|蜂蜜|香草|肉桂|烟草|木质|奶油|chocolate|nutty|caramel/gi) || []);
    const out = [];
    if (bright.length) out.push(est.f.acid >= 0 && est.E <= 0.6 ? `豆袋上的「${[...new Set(bright)].slice(0, 3).join('、')}」这类明亮风味会比较突出` : `「${[...new Set(bright)].slice(0, 3).join('、')}」这类明亮风味可能被压住（萃取偏高或烘焙偏深）`);
    if (deep.length) out.push(est.E >= 0 && est.f.body >= 0 ? `「${[...new Set(deep)].slice(0, 3).join('、')}」这类醇甜风味会比较饱满` : `「${[...new Set(deep)].slice(0, 3).join('、')}」这类醇甜风味可能偏单薄（萃取偏低或稀释较多）`);
    return out.join('；');
  }

  // ---------------------------------------------------------------- 页面
  let P = null;   // 当前方案
  route(/^\/c\/plan$/, (_, q) => {
    const bean = q.bean ? S.beans.find(b => b.id === q.bean) : null;
    if (!P || q.new || (q.bean && P.beanId !== q.bean)) P = Object.assign(newPlan(bean), q.method && DATA.drippers.some(d => d.id === q.method) ? { dripper: q.method } : {}, q.serve ? { serve: q.serve } : {});
    if (P.grinder && P.setting == null) { const rc = gRecommend(P); if (rc) P.setting = rc.v; }
    // 带参数的链接只用一次：去掉参数，之后重画（如记录完一杯）不会把方案重置
    if (Object.keys(q).length) after(() => history.replaceState(null, '', '#/c/plan'));
    after(bindPlan);
    return topbar('手冲方案', true, `<button class="icon-btn" data-act="bp-data" title="我的冲煮数据">${ic('book')}</button>`) + `<p class="muted" style="margin-top:-6px">一步步选，每一步都有推荐和说明；底部实时估算成品的浓度和风味走向。</p><div id="bpBody"></div><div id="bpSum" class="bp-sum"></div>`;
  }, 'c-brew');

  // 每一步：标题、当前选择、推荐、说明。改动后只重画本页内容
  function draw() {
    const body = $('#bpBody'); if (!body) return;
    const p = P, sv = serve(p.serve), d = dripper(p.dripper), g = grinder(p.grinder), est = estimate(p), pp = est.pp, bean = S.beans.find(b => b.id === p.beanId);
    const tr = TEMP_BY_ROAST[p.roast] || [90, 93], rc = gRecommend(p);
    const chip = (attr, v, l, on, extra = '') => `<button class="chip sm ${on ? 'on' : ''}" data-${attr}="${esc(v)}" ${extra}>${l}</button>`;
    const sec = (n, t, inner, note = '') => `<div class="card bp-step"><div class="bp-h"><span class="bp-n">${n}</span><h3>${t}</h3></div>${inner}${note ? `<p class="small faint bp-note">${note}</p>` : ''}</div>`;
    const beans = S.beans.filter(b => !b.done);
    let n = 0;
    body.innerHTML = [
      sec(++n, '豆子', `<div class="chips">${chip('bean', '', '不指定', !p.beanId)}${beans.map(b => chip('bean', b.id, esc(b.name), p.beanId === b.id)).join('')}</div>
        ${bean ? `<p class="small" style="margin:8px 0 0">${esc([bean.origin, bean.process, bean.roastLevel].filter(Boolean).join(' · '))}${bean.roast ? ` · ${esc(beanStatus(bean).t)}` : ''}${bean.notes ? `<br><span class="faint">${esc(bean.notes)}</span>` : ''}</p>` : `<p class="small faint" style="margin:8px 0 0">${beans.length ? '' : '还没有登记豆子，可以在“我的豆子”里添加，或直接按烘焙度往下选。'}</p>`}
        <div class="chips" style="margin-top:8px">${ROASTS.map(([k, l]) => chip('roast', k, l, p.roast === k)).join('')}</div>`,
        `烘焙度决定推荐水温和研磨：浅烘豆致密难萃，用高温、偏细；深烘易萃，降温、偏粗（知识库：浅 92–96℃、中 90–93℃、中深 88–91℃、深 85–90℃）。`),
      sec(++n, '喝法', `<div class="chips">${DATA.serves.map(s => chip('serve', s.id, esc(s.name), p.serve === s.id)).join('')}</div><p class="small" style="margin:8px 0 0">${esc(sv.desc || '')}</p>`, sv.note || ''),
      sec(++n, '器具', `<div class="chips">${DATA.drippers.map(x => chip('dripper', x.id, esc(x.name), p.dripper === x.id)).join('')}</div><p class="small" style="margin:8px 0 0">${esc(d.desc || '')}</p>`, d.src ? '来源：' + d.src : ''),
      sec(++n, '粉量', `<div class="row" style="gap:10px;align-items:center"><input type="range" min="10" max="40" step="1" value="${p.dose}" data-num="dose" style="flex:1"><b style="min-width:52px;text-align:right">${p.dose} g</b></div>
        <div class="chips" style="margin-top:6px">${[12, 15, 18, 20, 25, 30].map(v => chip('setnum', 'dose:' + v, v + ' g', p.dose === v)).join('')}</div>`,
        `一人份常见 12–20 g；粉量越大，粉层越厚、流速越慢，研磨要相应调粗一点。`),
      iced(p) ? sec(++n, '热水与冰', iceSection(p, est, chip), iceNote(p, est)) :
        sec(++n, '粉水比', `<div class="row" style="gap:10px;align-items:center"><span>1 :</span><input type="range" min="12" max="18" step="0.5" value="${p.ratio}" data-num="ratio" style="flex:1"><b style="min-width:52px;text-align:right">${p.ratio}</b></div>
          <p class="small" style="margin:6px 0 0">热水 <b>${hotWater(p)} g</b> · 成品液约 ${Math.round(est.bev)} g</p>
          <div class="chips" style="margin-top:6px">${(KB.ratioTable || []).map(x => chip('setnum', 'ratio:' + x.ratio.split(':')[1], `${x.ratio} ${esc(x.style)}`, +x.ratio.split(':')[1] === p.ratio)).join('')}</div>`,
          `知识库：1:15 标准偏浓、1:16 平衡（手冲推荐起点）、1:17 清爽茶感（浅烘花果豆）。`),
      sec(++n, '研磨', grindSection(p, g, rc, est, chip), g && g.note ? esc(g.note) : '每台磨豆机都有个体差异，刻度只是起点：冲完记下流速快慢，下次会按你的记录推荐。'),
      sec(++n, '水温', `<div class="row" style="gap:10px;align-items:center"><input type="range" min="80" max="98" step="1" value="${p.temp}" data-num="temp" style="flex:1"><b style="min-width:52px;text-align:right">${p.temp}℃</b></div>
        <p class="small" style="margin:6px 0 0">${ROASTS[ROAST_I[p.roast]][1]}：知识库推荐 ${tr[0]}–${tr[1]}℃；Kasuya 4:6（Philocoffea）用 ${(DATA.kasuyaTemp || {})[p.roast] || '—'}℃${p.temp > tr[1] ? '。现在偏高：萃取更快' : p.temp < tr[0] ? '。现在偏低：萃取更慢' : ''}</p>`,
        'UC Davis 的研究（Batali 2020）：在浓度和萃取率相同时，87–93℃ 的水温对风味几乎没有影响；水温主要通过“萃取快慢”起作用。'),
      sec(++n, '分段注水', pourSection(p, pp, chip), pp.preset.note ? esc(pp.preset.note) + (pp.preset.src ? `（来源：${esc(pp.preset.src)}）` : '') : ''),
    ].join('');
    drawSum(est, bean);
  }
  function iceSection(p, est, chip) {
    const t = ICE_TYPES.find(x => x.id === p.ice.type) || ICE_TYPES[0], sv = serve(p.serve), ice = est.ice;
    const total = hotWater(p) + (ice ? ice.mi : 0), rec = DATA.icedRec || { share: [0.3, 0.4], final: [14, 17] };
    const mode = p.ice.mode;
    return `<div class="row" style="gap:10px;align-items:center"><span class="small">热萃 1 :</span><input type="range" min="7" max="16" step="0.5" value="${p.hotRatio}" data-num="hotRatio" style="flex:1"><b style="min-width:52px;text-align:right">${p.hotRatio}</b></div>
      <p class="small" style="margin:6px 0 4px">热水 <b>${hotWater(p)} g</b>（滤出原液约 ${Math.round(est.bev)} g）</p>
      <div class="row" style="gap:10px;align-items:center;margin-bottom:10px"><span class="small">原液温度</span><input type="range" min="2" max="92" step="1" value="${ice ? ice.Tin : 80}" data-num="tin" style="flex:1"><b style="min-width:52px;text-align:right">${ice ? ice.Tin : 80}℃</b></div>
      <div class="chips">${ICE_TYPES.map(x => chip('icetype', x.id, esc(x.name), mode !== 'dims' && mode !== 'grams' && p.ice.type === x.id)).join('')}${chip('icemode', 'dims', '自定义尺寸', mode === 'dims')}${chip('icemode', 'grams', '直接称重', mode === 'grams')}</div>
      <div style="margin-top:8px">${mode === 'grams' ? `<label class="small">冰的重量 g<input class="txt" data-ice="grams" inputmode="decimal" data-step="10" data-min="0" value="${esc(p.ice.grams)}"></label>`
        : mode === 'dims' ? `<div class="chips" style="margin-bottom:6px">${chip('iceshape', 'box', '方块/长方体', p.ice.shape !== 'sphere')}${chip('iceshape', 'sphere', '球', p.ice.shape === 'sphere')}</div>
          <div class="lgrid">${p.ice.shape === 'sphere' ? `<label>直径 cm<input class="txt" data-dim="d" inputmode="decimal" data-step="0.5" data-min="1" value="${esc(p.ice.dims.d)}"></label>` : ['l', 'w', 'h'].map((k, i) => `<label>${['长', '宽', '高'][i]} cm<input class="txt" data-dim="${k}" inputmode="decimal" data-step="0.5" data-min="0.5" value="${esc(p.ice.dims[k])}"></label>`).join('')}
          <label>块数<input class="txt" data-ice="count" inputmode="numeric" data-step="1" data-min="0" value="${esc(p.ice.count)}"></label></div>`
        : t.shape === 'bulk' ? `<div class="row" style="gap:10px;align-items:center"><span class="small">杯数</span><input type="range" min="0.25" max="2" step="0.25" value="${p.ice.cups}" data-icenum="cups" style="flex:1"><b>${p.ice.cups} 杯</b></div>`
        : `<div class="row" style="gap:10px;align-items:center"><span class="small">块数</span><input type="range" min="0" max="14" step="1" value="${p.ice.count}" data-icenum="count" style="flex:1"><b>${p.ice.count} 块</b></div>`}</div>
      <p class="small" style="margin:8px 0 0">冰约 <b>${Math.round(ice ? ice.mi : 0)} g</b>${mode === 'count' && t.shape !== 'bulk' ? `（单块约 ${r1(pieceMass(t))} g，按冰的密度 0.917 g/cm³）` : ''} · 总水量（热水 + 冰）${Math.round(total)} g，相当于 1 : ${r1(total / p.dose)} · 冰占 ${Math.round((ice ? ice.mi : 0) / Math.max(1, total) * 100)}%</p>
      <button class="btn sm" data-act="bp-autoice" style="margin-top:8px">按推荐配冰（冰约占三分之一）</button><p class="small faint" style="margin:6px 0 0">${esc(rec.why || '')}</p>`;
  }
  function iceNote(p, est) {
    const ice = est.ice, sv = serve(p.serve); if (!ice) return '';
    const leftTxt = ice.left > 1 ? `杯里还剩约 ${Math.round(ice.left)} g 冰` : '冰会全部化完';
    const t = ICE_TYPES.find(x => x.id === p.ice.type);
    // 冰全化完后温度还高：喝起来不够冰。算出降到约 5℃ 需要多少冰（同一个能量守恒式反解）
    const need5 = Math.round(est.bev * ICE.cw * (ice.Tin - 5) / (ICE.ci * (0 - ICE.freezer) + ICE.L + ICE.cw * 5));
    const warm = ice.left <= 1 && ice.Tf > 8 ? `<b>冰全化完后约 ${r1(ice.Tf)}℃，喝起来不够冰。</b>要降到约 5℃ 需要冰约 ${need5} g（会更稀）；或者照日式做法，冲完把咖啡再倒到一杯新冰上（Kurasu Kyoto 配方）。` : '';
    return warm + `原液温度没有找到可靠的测量数据，按喝法给了默认值（热冲直落约 80℃），可以自己改。按能量守恒估算：约 ${Math.round(est.bev)} g、${ice.Tin}℃ 的原液${sv.id === 'flash' ? '边滴边' : ''}遇到 ${Math.round(ice.mi)} g、-18℃ 的冰，完全平衡时会化掉约 ${Math.round(ice.eqMelt)} g（${ice.left > 1 ? '降到 0℃，' : `最终约 ${r1(ice.Tf)}℃，`}${leftTxt}）。${sv.meltFrac != null && sv.meltFrac < 1 ? `实际刚做好时通常还没到平衡，这里按${Math.round(sv.meltFrac * 100)}%估算稀释。` : ''}冰的形状不改变“完全平衡时”化多少，只改变化得多快：碎冰最快，${t && t.speed === '慢' ? '冰球最慢，刚做好时稀释少、之后慢慢变淡' : '冰球最慢'}。`;
  }
  function grindSection(p, g, rc, est, chip) {
    const opts = DATA.grinders.map(x => `<option value="${esc(x.id)}" ${p.grinder === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const d = dripper(p.dripper);
    let h = `<label class="small">磨豆机<select class="txt" data-grinder>${p.grinder ? '' : '<option value="">选择你的磨豆机</option>'}${opts}</select></label>`;
    if (g) {
      const lo = g.min != null ? g.min : 0, hi = g.max != null ? g.max : 100, cur = p.setting != null ? p.setting : rc && rc.v != null ? rc.v : Math.round((lo + hi) / 2);
      h += `<div class="row" style="gap:10px;align-items:center;margin-top:8px"><span class="small faint">细</span><input type="range" min="${lo}" max="${hi}" step="${g.step || 1}" value="${cur}" data-num="setting" style="flex:1"><span class="small faint">粗</span><b style="min-width:84px;text-align:right">${p.setting != null ? esc(fmtSetting(g, p.setting)) : '未设定'}</b></div>`;
      if (rc && rc.v != null) h += `<p class="small" style="margin:6px 0 0">推荐 <b>${esc(fmtSetting(g, rc.v))}</b>${p.setting !== rc.v ? ` <button class="chip sm" data-setnum="setting:${rc.v}">用推荐</button>` : ''}<br><span class="faint">${rc.why.map(esc).join('；')}</span></p>`;
      else h += `<p class="small faint" style="margin:6px 0 0">这台磨豆机没有可靠的手冲刻度资料：先拖到你平时用的读数，冲完在记录里填“流速”，之后按你的记录推荐（偏快就调细，偏慢就调粗）。${rc && rc.why.length ? '<br>' + rc.why.map(esc).join('；') : ''}</p>`;
      h += `<p class="small faint" style="margin:4px 0 0">数据等级：${esc(g.lvl || '—')}。${esc(d.name)}常用研磨：${esc(d.grind || '中细')}。</p>`;
    } else h += `<p class="small faint" style="margin:6px 0 0">${esc(d.name)} 常用研磨：${esc(d.grind || '中细（白砂糖）')}。选了磨豆机后会给出刻度。</p>`;
    return h;
  }
  function pourSection(p, pp, chip) {
    return `<div class="chips">${presetsFor(p).map(x => chip('preset', x.id, esc(x.name), p.preset === x.id && !p.pours)).join('')}</div>
      ${pp.preset.immersion ? '' : `<div class="row wrap" style="gap:6px;align-items:center;margin-top:10px"><span class="small">段数（闷蒸之后）</span>${[1, 2, 3, 4, 5].map(k => chip('setnum', 'n:' + k, k + ' 段', p.n === k, (pp.preset.fixedN && pp.preset.fixedN !== k) || (pp.preset.fixedNs && !pp.preset.fixedNs.includes(k)) || (pp.preset.shares && k !== pp.preset.shares.length - 1) ? 'disabled' : '')).join('')}</div>`}
      ${pp.preset.immersion ? '' : pp.preset.firstShare || pp.preset.shares || pp.preset.equalFirst ? `<p class="small" style="margin:8px 0 0">闷蒸 ${pp.bloom} g（${pp.preset.firstShare ? '4:6 法：总水量 40% 的第一注' : '按方案比例分配的第一注'}）</p>` : `<div class="row" style="gap:10px;align-items:center;margin-top:8px"><span class="small">闷蒸</span><input type="range" min="1" max="3.5" step="0.5" value="${p.bloomX}" data-num="bloomX" style="flex:1"><b>${p.bloomX} 倍粉重 · ${pp.bloom} g</b></div>
      <p class="small faint" style="margin:2px 0 0">主流闷蒸水量是粉重的 1–3 倍（Melitta 1 倍、Hoffmann 2 倍、Rao 3 倍），20–45 秒。</p>`}
      ${pp.preset.immersion ? '' : `<div class="row" style="gap:10px;align-items:center;margin-top:4px"><span class="small">闷蒸时间</span><input type="range" min="20" max="60" step="5" value="${p.bloomSec}" data-num="bloomSec" style="flex:1"><b>${p.bloomSec} 秒</b></div>`}
      <ol class="steps bp-pours" style="margin-top:10px">${pp.steps.map((s, i) => `<li><b class="faint">${fmtSec(s.t)}</b> ${s.kind === 'pour' && !pp.preset.immersion ? `第 ${i} 段 <input class="txt bp-pin" data-pour="${i - 1}" inputmode="numeric" data-step="5" data-min="5" value="${s.g}"> g` : esc(s.do)}${s.pourTo != null ? ` <span class="tag gold">累计 ${s.pourTo} g</span>` : ''}</li>`).join('')}</ol>
      <p class="small faint" style="margin:4px 0 0">每段间隔约 ${pp.gap} 秒，预计 ${fmtSec(pp.estEnd)} 左右滴完（器具推荐 ${(dripper(p.dripper).time || []).map(fmtSec).join('–') || '2:00–3:00'}）。改了某一段，其余段会自动补齐总水量。</p>`;
  }
  let sumOpen = false;
  function drawSum(est, bean) {
    const el = $('#bpSum'); if (!el) return;
    const [el1, cls] = E_L(est.E);
    const bars = Object.entries(est.f).map(([k, v]) => `<div class="bp-bar"><span>${F_L[k]}</span><i><em style="left:${50 + v * 22}%"></em></i><b>${LV(v)}</b></div>`).join('');
    // 收起时只显示最突出的两项风味走向
    const top2 = Object.entries(est.f).filter(([k]) => k !== 'strength').sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).filter(([, v]) => Math.abs(v) >= 0.5).map(([k, v]) => F_L[k].split(' ')[0] + LV(v)).join(' · ');
    const hints = noteHints(bean, est);
    el.innerHTML = `<div class="bp-sum-in"><button class="bp-sum-h" data-act="bp-sumtog" aria-expanded="${sumOpen}"><span class="tag ${cls === 'ok' ? 'pine' : cls === 'red' ? 'red' : 'gold'}">${el1}</span><b>TDS ≈ ${r1(est.TDS)}%</b><span class="faint small grow">${esc(top2 || '风味均衡')}</span><span class="faint">${sumOpen ? '收起 ▾' : '详情 ▴'}</span></button>
      ${sumOpen ? `<div class="bp-bars">${bars}</div>${hints ? `<p class="small" style="margin:6px 0 0">${esc(hints)}</p>` : ''}<p class="small" style="margin:6px 0 0"><button class="chip sm" data-act="bp-why">这些估算从哪来</button></p>` : ''}
      <div class="row bp-act" style="gap:8px;margin-top:8px"><button class="btn primary grow" data-act="bp-go">${ic('play')}开始冲煮计时</button><button class="btn" data-act="bp-save" title="保存方案">保存</button></div></div>`;
  }
  act('bp-sumtog', () => { sumOpen = !sumOpen; drawSum(estimate(P), S.beans.find(b => b.id === P.beanId)); });
  // 改动：数据属性驱动，改完重画
  function bindPlan() {
    if (!$('#bpBody')) return;
    draw();
    const root = $('#app');
    root.oninput = e => {
      const t = e.target;
      if (t.dataset.num) { const k = t.dataset.num; P[k] = +t.value; if (['dose', 'ratio', 'hotRatio', 'n', 'bloomX'].includes(k)) P.pours = null; schedule(); }
      else if (t.dataset.icenum) { P.ice[t.dataset.icenum] = +t.value; schedule(); }
      else if (t.dataset.ice) { P.ice[t.dataset.ice] = t.value; schedule(true); }
      else if (t.dataset.dim) { P.ice.dims[t.dataset.dim] = t.value; schedule(true); }
    };
    root.onchange = e => {
      const t = e.target;
      if (t.dataset.grinder != null && 'grinder' in t.dataset) { P.grinder = t.value; BP.grinder = t.value; save(); const rc = gRecommend(P); P.setting = rc ? rc.v : null; draw(); }
      if (t.dataset.pour != null) {
        // 改某一段：其余段按原比例分摊剩下的水，总水量不变
        const pp = pourPlan(P), i = +t.dataset.pour, v = Math.max(5, num(t.value) || 0), rest = pp.W - pp.bloom - v;
        const others = pp.pours.map((g, j) => j === i ? 0 : g), sum = others.reduce((a, b) => a + b, 0) || 1;
        P.pours = pp.pours.map((g, j) => j === i ? v : Math.max(5, Math.round(rest * g / sum)));
        draw();
      }
    };
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const ds = b.dataset;
      if ('bean' in ds) { const bean = S.beans.find(x => x.id === ds.bean); P.beanId = ds.bean; if (bean) { const r = roastOf(bean.roastLevel); if (r) { P.roast = r; P.temp = mid(TEMP_BY_ROAST[r]); } } }
      else if (ds.roast) { P.roast = ds.roast; P.temp = mid(TEMP_BY_ROAST[ds.roast]); }
      else if (ds.serve) { const was = iced(P); P.serve = ds.serve; const sv = serve(ds.serve); if (sv.hotRatio) P.hotRatio = sv.hotRatio; P.tin = sv.temp; P.pours = null; if (!presetsFor(P).some(x => x.id === P.preset)) P.preset = 'even'; if (sv.iced && !was) autoIce(); }
      else if (ds.dripper) { P.dripper = ds.dripper; if (!presetsFor(P).some(x => x.id === P.preset)) P.preset = 'even'; P.pours = null; }
      else if (ds.setnum) { const [k, v] = ds.setnum.split(':'); P[k] = +v; if (k !== 'setting') P.pours = null; }
      else if (ds.preset) { const pr = DATA.presets.find(x => x.id === ds.preset); P.preset = ds.preset; P.pours = null; if (pr && pr.fixedN) P.n = pr.fixedN; if (pr && pr.fixedNs && !pr.fixedNs.includes(P.n)) P.n = pr.fixedNs[pr.fixedNs.length - 1]; if (pr && pr.shares) P.n = pr.shares.length - 1; if (pr && pr.bloomX) P.bloomX = pr.bloomX; if (pr && pr.bloomSec != null) P.bloomSec = pr.bloomSec; P.gap = 0; }
      else if (ds.icetype) { P.ice.type = ds.icetype; P.ice.mode = 'count'; }
      else if (ds.icemode) P.ice.mode = ds.icemode;
      else if (ds.iceshape) P.ice.shape = ds.iceshape;
      else return;
      e.preventDefault(); draw();
    };
  }
  let schT = 0;
  // 滑块拖动时只重算，不整页重画（避免滑块被替换、手指断开）；松手后重画
  function schedule(soft) {
    clearTimeout(schT);
    const est = estimate(P); drawSum(est, S.beans.find(b => b.id === P.beanId));
    schT = setTimeout(() => { const a = document.activeElement; const keep = a && a.matches && a.matches('input.txt') ? a.dataset : null; draw(); if (keep) { const k = Object.keys(keep)[0]; const el = $(`input[data-${k}="${keep[k]}"]`); el && (el.focus(), el.setSelectionRange && el.setSelectionRange(99, 99)); } }, soft ? 700 : 350);
  }
  act('bp-autoice', () => { const g = autoIce(); draw(); toast(`冰约 ${Math.round(g)} g`); });
  // 按推荐配冰：冰 = 热水 × 冰占比 / (1 − 冰占比)，再按冰的种类换算成块数/杯数/克数
  function autoIce() {
    const rec = DATA.icedRec || { share: [0.3, 0.4], final: [14, 17] }, sh = (rec.share[0] + rec.share[1]) / 2;
    // 冰 = 热水 × 冰占比 / (1 − 冰占比)，再换算成块数
    const iceG = hotWater(P) * sh / (1 - sh), t = ICE_TYPES.find(x => x.id === P.ice.type) || ICE_TYPES[0];
    if (P.ice.mode === 'grams') P.ice.grams = Math.round(iceG);
    else if (P.ice.mode === 'dims') { const pm = pieceMass({ shape: P.ice.shape || 'box' }, P.ice.dims); if (pm) P.ice.count = Math.max(1, Math.round(iceG / pm)); }
    else if (t.shape === 'bulk') P.ice.cups = Math.max(0.25, Math.round(iceG / (240 * t.bulk) * 4) / 4);
    else P.ice.count = Math.max(1, Math.round(iceG / pieceMass(t)));
    return iceG;
  }
  act('bp-why', () => {
    const est = estimate(P), sv = serve(P.serve);
    sheet(`<h3>这些估算从哪来</h3>
      <p class="small">萃取率约 <b>${r1(est.EY)}%</b>（居中按金杯 18–22% 的中点 20% 起算）、成品约 ${Math.round(est.final)} g、TDS 约 ${r1(est.TDS)}%（目标 ${est.band.join('–')}%）。</p>
      <h4>影响萃取的几项（按影响大小）</h4><ul class="small">${est.why.map(([v, t]) => `<li>${v > 0 ? '↑' : '↓'} ${esc(t)}</li>`).join('') || '<li>各项都在推荐范围内</li>'}</ul>
      <h4>风味方向的依据</h4><ul class="small">
        <li>UC Davis 咖啡中心（Frost 2020、Batali 2020、Guinard 2023）：浓度（TDS）越高，苦、涩、醇厚、酸都越强，“甜感”越弱；萃取率（PE）偏低时酸、柑橘、莓果更明显，偏高时焙烤、灰烬、红茶感更明显；多数人最喜欢的萃取率在 18% 左右。</li>
        <li>浓度和萃取率相同时，水温对风味几乎没有影响，所以水温只计入“萃取快慢”。</li>
        <li>烘焙度：浅烘偏花果、酸质明亮，深烘偏巧克力、烟熏、醇厚（知识库）。</li>
        ${sv.iced || sv.id === 'cool' || sv.id === 'fridge' ? `<li>${esc(DATA.coldNote)}</li>` : ''}
        ${est.pp.preset.note ? `<li>${esc(est.pp.preset.note)}${est.pp.preset.src ? `（${esc(est.pp.preset.src)}）` : ''}</li>` : ''}</ul>
      <p class="small faint">这是按萃取规律做的方向性估计，幅度是经验值，不是保证的结果；豆子、水质、手法都会让结果不同。冲完记录反馈，推荐会越来越贴近你自己的口味。</p>`);
  });
  // 开始计时：用方案里的分段；完成后打开带方案的记录表
  act('bp-go', () => {
    const p = P, est = estimate(p), g = grinder(p.grinder), sv = serve(p.serve), d = dripper(p.dripper);
    const summary = planSummary(p, est);
    BP.last = JSON.parse(JSON.stringify(p)); save();
    startTimer({ title: `${d.name} · ${sv.name}`, steps: est.pp.steps.map(s => Object.assign({}, s)), timeSec: d.time || [],
      onDone: secs => logSheet({ method: d.method || 'v60', dose: p.dose, water: est.pp.W, ratio: r1(est.pp.W / p.dose), temp: p.temp, time: secs, beanId: p.beanId,
        grind: g && p.setting != null ? `${g.name} ${fmtSetting(g, p.setting)}` : '',
        plan: { grinder: p.grinder, setting: p.setting, dripper: p.dripper, serve: p.serve, iced: !!sv.iced, ice: sv.iced ? Math.round(est.ice.mi) : 0, pours: est.pp.pours, bloom: est.pp.bloom, preset: p.preset, roast: p.roast, summary } }) });
  });
  const planSummary = (p, est) => { const g = grinder(p.grinder), sv = serve(p.serve), d = dripper(p.dripper); return [d.name, sv.name, `${p.dose} g 粉`, `热水 ${est.pp.W} g`, sv.iced ? `冰 ${Math.round(est.ice.mi)} g` : '', `${p.temp}℃`, g && p.setting != null ? `${g.name} ${fmtSetting(g, p.setting)}` : '', `闷蒸 ${est.pp.bloom} g + ${est.pp.pours.join('/')} g`].filter(Boolean).join(' · '); };
  act('bp-save', () => {
    const name = prompt('给这个方案起个名字', [S.beans.find(b => b.id === P.beanId)?.name, serve(P.serve).name].filter(Boolean).join(' · ') || '我的方案'); if (!name) return;
    BP.saved.unshift({ id: uid(), name, plan: JSON.parse(JSON.stringify(P)), at: Date.now() }); BP.saved = BP.saved.slice(0, 30); save(); toast('已保存，在“我的冲煮数据”里可以再打开');
  });
  act('bp-open', el => { const s = BP.saved.find(x => x.id === el.dataset.id); if (s) { P = JSON.parse(JSON.stringify(s.plan)); closeSheet(); go('#/c/plan'); render(); } });

  // ---------------------------------------------------------------- 我的冲煮数据：按豆子、磨豆机汇总自己的记录
  act('bp-data', () => go('#/c/mydata'));
  route(/^\/c\/mydata$/, () => {
    const rec = S.brews.filter(b => b.plan || b.taste || b.flow);
    const byG = {};
    rec.filter(b => b.plan && b.plan.grinder).forEach(b => { const k = b.plan.grinder + '|' + b.plan.dripper + '|' + (b.plan.iced ? 'i' : 'h'); (byG[k] = byG[k] || []).push(b); });
    const tasteTxt = t => t ? Object.entries(t).map(([k, v]) => `${({ acid: '酸', sweet: '甜', bitter: '苦', body: '醇', strength: '浓' })[k]}${v}`).join(' ') : '';
    return topbar('我的冲煮数据') + `<p class="muted" style="margin-top:-6px">冲完在记录里填“流速”和五项口感，这里会按磨豆机、器具、豆子汇总，手冲方案的研磨推荐也会参考它。</p>
      ${BP.saved.length ? `<div class="sec-title"><h2>保存的方案</h2></div><div class="list">${BP.saved.map(s => `<button class="ing-item" data-act="bp-open" data-id="${s.id}"><span class="grow" style="text-align:left"><b>${esc(s.name)}</b><br><span class="faint small">${esc(planSummary(s.plan, estimate(s.plan)))}</span></span><span>›</span></button>`).join('')}</div>` : ''}
      <div class="sec-title"><h2>磨豆机刻度校准</h2></div>
      ${Object.keys(byG).length ? Object.entries(byG).map(([k, arr]) => { const [gid, did, ic2] = k.split('|'), g = grinder(gid), ok = arr.filter(b => b.flow === 'ok'); return `<div class="card"><h3>${esc(g ? g.name : gid)} · ${esc(dripper(did).name)} · ${ic2 === 'i' ? '冰手冲' : '热冲'}</h3>
        <table class="bp-tbl small"><tr><th>刻度</th><th>流速</th><th>口感</th><th>评分</th></tr>${arr.slice(0, 12).map(b => `<tr><td>${esc(g ? fmtSetting(g, b.plan.setting) : b.plan.setting)}</td><td>${({ fast: '偏快', ok: '正常', slow: '偏慢' })[b.flow] || '—'}</td><td>${esc(tasteTxt(b.taste))}</td><td>${'★'.repeat(b.rating || 0) || '—'}</td></tr>`).join('')}</table>
        ${ok.length ? `<p class="small" style="margin:6px 0 0">流速正常的刻度：${esc([...new Set(ok.map(b => g ? fmtSetting(g, b.plan.setting) : b.plan.setting))].join('、'))}</p>` : ''}</div>`; }).join('') : '<div class="empty"><p>还没有带磨豆机刻度的记录。用“手冲方案”冲一杯，计时器里点“完成”就会记下来。</p></div>'}
      <div class="sec-title"><h2>按豆子</h2></div>
      ${S.beans.filter(b => rec.some(x => x.beanId === b.id)).map(b => { const arr = rec.filter(x => x.beanId === b.id); return `<div class="card"><h3>${esc(b.name)}</h3>${arr.slice(0, 8).map(x => `<div class="ing-item" style="align-items:flex-start"><span class="grow"><b>${esc(x.date || '')}</b> <span class="faint small">${esc((x.plan && x.plan.summary) || [x.dose && x.water && `${x.dose}g:${x.water}g`, x.grind].filter(Boolean).join(' · '))}</span><br><span class="small">${esc([tasteTxt(x.taste), x.flavor].filter(Boolean).join(' · '))}</span></span><span>${'★'.repeat(x.rating || 0)}</span></div>`).join('')}</div>`; }).join('') || '<p class="faint">记录里还没有关联豆子。</p>'}`;
  }, 'c-me');

  return { estimate, iceBalance, pieceMass, roastOf, newPlan };
};
