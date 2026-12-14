/* 基酒探索：以地图 / 桶型 / 法定类别为入口，逐层下钻到酒厂与酒款。
   苏格兰威士忌为第一个试点，数据见 js/scotch-geo.js（tools/scotch/ 生成）。
   路由：
     #/x/scotch                产区地图（苏格兰全图）
     #/x/scotch/r/<产区>        法定产区 / 地点
     #/x/scotch/i/<岛>          有酒厂的岛（“岛屿区”不是法定产区，这里按真实岛屿展示）
     #/x/scotch/d/<酒厂>        酒厂 → 品牌 → 酒款
     #/x/scotch/cask[/<桶型>]   陈酿桶：容量按比例 → 前装酒 → 酒款
     #/x/scotch/cat[/<类别>]    五个法定类别 → 品牌 → 酒款
*/
window.PINE_EXPLORE = api => {
  const { route, esc, ic, topbar, after, $, $$, brandSheet, SPI, act, photoCredit } = api;

  // ================================================================ 共用：视图框动画、面包屑、页框
  let VB = null;   // 当前视图框 [x, y, w, h]（单位 100 m）
  const pad = (bb, p, minW) => {
    let [x0, y0, x1, y1] = bb;
    let w = Math.max(x1 - x0, minW || 0), h = y1 - y0;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    w *= 1 + p; h *= 1 + p;
    // 地图框固定 4:5（竖版），按比例补齐
    const r = 4 / 5;
    if (w / h > r) h = w / r; else w = h * r;
    return [cx - w / 2, cy - h / 2, w, h];
  };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  // 每屏幕像素对应多少地图单位：让点和字随缩放保持屏幕大小
  const setVB = (svg, v) => {
    svg.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' '));
    svg.style.setProperty('--k', (Math.max(v[2] / (svg.clientWidth || 360), v[3] / (svg.clientHeight || 450))).toFixed(4));
  };
  let anim = 0;
  function animate(svg, to, dur = 520) {
    const from = VB || to;
    VB = to;
    cancelAnimationFrame(anim);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || from === to) return setVB(svg, to);
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      setVB(svg, from.map((a, i) => a + (to[i] - a) * e));
      if (t < 1 && svg.isConnected) anim = requestAnimationFrame(step);
    };
    setVB(svg, from);
    anim = requestAnimationFrame(step);
  }
  // 自由缩放与拖动：双指捏合 / 滚轮 / 双击放大，拖动平移，右上角 + − ⟲ 按钮
  function zoomable(svg, home) {
    // 可缩放范围：整张底图（各产区外框的并集）稍放宽；最小看到约 600 m 宽
    let world = null;
    svg.querySelectorAll('.xm-reg, .xm-land').forEach(p => {
      try { const b = p.getBBox(); world = world ? [Math.min(world[0], b.x), Math.min(world[1], b.y), Math.max(world[2], b.x + b.width), Math.max(world[3], b.y + b.height)] : [b.x, b.y, b.x + b.width, b.y + b.height]; } catch (e) { }
    });
    const W = world ? pad(world, .15) : home;
    const maxW = Math.max(W[2], home[2]), minW = 6;
    const r = home[3] / home[2];
    const clamp = v => {
      let w = Math.min(maxW, Math.max(minW, v[2])), h = w * r;
      let cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2;
      const x0 = Math.min(W[0], home[0]), y0 = Math.min(W[1], home[1]);
      const x1 = Math.max(W[0] + W[2], home[0] + home[2]), y1 = Math.max(W[1] + W[3], home[1] + home[3]);
      cx = Math.min(x1, Math.max(x0, cx)); cy = Math.min(y1, Math.max(y0, cy));
      return [cx - w / 2, cy - h / 2, w, h];
    };
    const zoomed = () => VB && Math.abs(VB[2] - home[2]) / home[2] > .02 || VB && (Math.abs(VB[0] - home[0]) > home[2] * .02 || Math.abs(VB[1] - home[1]) > home[3] * .02);
    const sync = () => { svg.style.touchAction = zoomed() ? 'none' : 'pan-y'; wrap.classList.toggle('zoomed', !!zoomed()); };
    const toMap = (cx, cy) => { const R = svg.getBoundingClientRect(), v = VB; const s = Math.max(v[2] / R.width, v[3] / R.height); const ox = (R.width - v[2] / s) / 2, oy = (R.height - v[3] / s) / 2; return [v[0] + (cx - R.left - ox) * s, v[1] + (cy - R.top - oy) * s, s]; };
    // 以屏幕点 (cx, cy) 为中心缩放 f 倍（f > 1 放大）
    const zoomAt = (cx, cy, f, smooth) => {
      const [mx, my] = toMap(cx, cy), v = VB;
      const w = v[2] / f, h = v[3] / f;
      const nv = clamp([mx - (mx - v[0]) / f, my - (my - v[1]) / f, w, h]);
      if (smooth) animate(svg, nv, 260); else { VB = nv; setVB(svg, nv); }
      sync();
    };
    const wrap = svg.closest('.xm-wrap');
    wrap.insertAdjacentHTML('beforeend', '<div class="xm-zoom"><button type="button" data-z="in" aria-label="放大">+</button><button type="button" data-z="out" aria-label="缩小">−</button><button type="button" data-z="home" aria-label="复位">⟲</button></div>');
    wrap.querySelector('.xm-zoom').addEventListener('click', e => {
      const z = e.target.closest('[data-z]'); if (!z) return;
      const R = svg.getBoundingClientRect(), cx = R.left + R.width / 2, cy = R.top + R.height / 2;
      if (z.dataset.z === 'home') { animate(svg, home, 360); VB = home; sync(); }
      else zoomAt(cx, cy, z.dataset.z === 'in' ? 2 : .5, true);
    });
    svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0018))); }, { passive: false });
    svg.addEventListener('dblclick', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, 2, true); });
    const P = new Map(); let moved = 0, last = null;
    const two = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    svg.addEventListener('pointerdown', e => {
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size === 1) moved = 0;
      last = P.size === 2 ? two() : { x: e.clientX, y: e.clientY };
    });
    svg.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size >= 2) {
        const t = two();
        if (last && last.d) {
          cancelAnimationFrame(anim);
          const [, , s] = toMap(t.x, t.y);
          VB = clamp([VB[0] - (t.x - last.x) * s, VB[1] - (t.y - last.y) * s, VB[2], VB[3]]); setVB(svg, VB);
          zoomAt(t.x, t.y, t.d / last.d);
        }
        moved += 10; last = t;
      } else if (last && (zoomed() || e.pointerType === 'mouse')) {
        const dx = e.clientX - last.x, dy = e.clientY - last.y;
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 4) {
          if (e.pointerType === 'mouse' && !svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
          cancelAnimationFrame(anim);
          const [, , s] = toMap(e.clientX, e.clientY);
          VB = clamp([VB[0] - dx * s, VB[1] - dy * s, VB[2], VB[3]]); setVB(svg, VB); sync();
        }
        last = { x: e.clientX, y: e.clientY };
      }
    });
    const up = e => { P.delete(e.pointerId); last = P.size === 1 ? { ...[...P.values()][0] } : null; };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    // 拖动 / 捏合之后松手不算点击
    svg.addEventListener('click', e => { if (moved > 6) { e.stopImmediatePropagation(); e.preventDefault(); } moved = 0; }, true);
    sync();
  }
  function mountMap(bb, padding, minW) {
    after(() => {
      const svg = $('#xmap'); if (!svg) return;
      const home = pad(bb, padding, minW);
      animate(svg, home);
      zoomable(svg, home);
      svg.addEventListener('click', e => {
        const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go;
      });
    });
  }
  // 换了一种基酒就从头开始（不同底图的坐标系不同）
  let lastSpirit = '';
  const enter = k => { if (k !== lastSpirit) { VB = null; lastSpirit = k; } };
  const crumbs = list => `<nav class="xm-crumbs">${list.map(([l, h], i) => i === list.length - 1 ? `<b>${esc(l)}</b>` : `<a href="${h}">${esc(l)}</a><span>›</span>`).join('')}</nav>`;
  const mkPage = (TABS, key) => (title, tab, crumbList, body) => { enter(key); return topbar(esc(title)) + `<div class="seg xm-tabs">${TABS.map(([k, l, h]) => `<a class="${k === tab ? 'on' : ''}" href="${h}">${l}</a>`).join('')}</div>` + crumbs(crumbList) + body; };

  if (window.PINE_SCOTCH && SPI.scotch) scotch();
  if (SPI.brandy && window.PINE_EXPLORE_FR) window.PINE_EXPLORE_FR({ api, mountMap, mkPage, crumbs });

  // ================================================================ 苏格兰威士忌
  function scotch() {
  const G = window.PINE_SCOTCH;
  const s = SPI.scotch;

  // ---------------------------------------------------------------- 基础数据
  const REG = {
    highland: { zh: '高地', en: 'Highland', kind: '法定产区', color: '#6f9a78' },
    speyside: { zh: '斯佩塞', en: 'Speyside', kind: '法定产区', color: '#c7793c' },
    lowland: { zh: '低地', en: 'Lowland', kind: '法定产区', color: '#cfae62' },
    islay: { zh: '艾雷岛', en: 'Islay', kind: '法定地点', color: '#8e5ca8' },
    campbeltown: { zh: '坎贝尔镇', en: 'Campbeltown', kind: '法定地点', color: '#4d7fc4' },
    clyde_islands: { zh: '克莱德湾诸岛', en: 'Firth of Clyde islands', kind: '法规未写明', color: '#9a9a9a' },
  };
  const REG_ORDER = ['speyside', 'highland', 'lowland', 'islay', 'campbeltown', 'clyde_islands'];
  const LAW = {
    highland: '《2009 年苏格兰威士忌法规》第 10(6)、(7) 条：分界线以北为 Highland。分界线自北海峡起，沿克莱德湾南岸到格里诺克，再到 Cardross 车站，直线到 Campsie Fells 的 Earl\'s Seat 山顶，直线到华莱士纪念塔，沿 B998、A91 公路到 Milnathort 与 M90 相接，沿 M90 向北到 Bridge of Earn，沿 Earn 河到与泰河汇合，再沿泰河与泰湾南岸到北海。',
    lowland: '同一条分界线以南为 Lowland（第 10(6)、(7) 条）。',
    speyside: '第 10(6) 条：Speyside 指 Moray 议会的 Buckie、Elgin City North、Elgin City South、Fochabers Lhanbryde、Forres、Heldon and Laich、Keith and Cullen、Speyside Glenlivet 八个选区，以及 Highland 议会的 Badenoch and Strathspey 选区（均按 2006 年选区安排令划定）。它整体位于分界线以北。',
    islay: '第 10(5) 条：Islay 为受保护的地点，即 Argyll 的艾雷岛。',
    campbeltown: '第 10(5) 条：Campbeltown 为受保护的地点，指 Argyll and Bute 议会的 South Kintyre 选区（按 2006 年选区安排令划定）。',
    clyde_islands: '分界线沿克莱德湾“南岸”走，法规没有写明湾内阿兰、比特、坎布雷等岛属于哪一边。苏格兰威士忌协会（SWA）的酒厂地图把阿兰岛上的两家酒厂列在 Highland。',
  };
  const D = G.dist;
  const DI = Object.fromEntries(D.map(d => [d.id, d]));
  const BR = s.brands;
  const brandIdx = en => BR.findIndex(b => b.en === en);
  const ISL = G.islands;

  const SWA_REG = { Islay: 'islay', Campbeltown: 'campbeltown', Highland: 'highland', Speyside: 'speyside', Lowland: 'lowland' };
  const swaZh = r => r === 'Grain' ? '谷物酒厂' : (REG[SWA_REG[r]] || {}).zh || r;
  const regOf = d => d.geo || SWA_REG[d.swa];
  const islandOf = d => Object.keys(ISL).find(k => ISL[k].dist.includes(d.id));

  // ---------------------------------------------------------------- 地图
  // focus: { region, island, dist } —— 决定高亮、显示哪些酒厂点与标注
  function mapSvg(focus) {
    const f = focus || {};
    const detail = !!(f.region || f.island || f.dist);
    const P = detail ? G.dt : G.ov;
    const regs = REG_ORDER.map(k => {
      const on = !f.region || f.region === k || f.island || f.dist;
      const clickable = !f.dist && !f.island && (!f.region || f.region !== k);
      return `<path d="${P[k]}" fill="${REG[k].color}" class="xm-reg${on ? '' : ' dim'}${f.region === k ? ' on' : ''}" ${clickable ? `data-go="#/x/scotch/r/${k}"` : ''}><title>${REG[k].zh} ${REG[k].en}</title></path>`;
    }).join('');
    let isl = '';
    if (f.region === 'highland' || f.region === 'clyde_islands' || f.island) {
      isl = Object.entries(ISL).filter(([k, it]) => it.dist.length && k !== 'islay' && (f.island ? f.island === k : it.region === f.region))
        .map(([k, it]) => `<path d="${it.d}" class="xm-isl${f.island === k ? ' on' : ''}" ${f.island ? '' : `data-go="#/x/scotch/i/${k}"`}><title>${it.zh}</title></path>`).join('');
    }
    const line = `<path d="${G.line}" class="xm-line"/>`;
    // 酒厂点
    let pts = [];
    if (f.dist) pts = D.filter(d => d.x != null);
    else if (f.island) pts = ISL[f.island].dist.map(id => DI[id]);
    else if (f.region) pts = D.filter(d => d.x != null && (regOf(d) === f.region || SWA_REG[d.swa] === f.region));
    else pts = D.filter(d => d.x != null);
    // 点多时只标有品牌资料的酒厂，避免文字挤成一团（其余点仍可点）
    const labelAll = !!f.island || !!f.dist || ((f.region) && pts.length <= 16);
    const labelled = !!(f.region || f.island || f.dist);
    const dots = pts.map(d => {
      const on = f.dist === d.id;
      const grain = d.swa === 'Grain';
      return `<g class="xm-pt${detail ? '' : ' mini'}${on ? ' on' : ''}${d.brands.length ? ' br' : ''}${grain ? ' gr' : ''}" ${on ? '' : `data-go="#/x/scotch/d/${d.id}"`} transform="translate(${d.x} ${d.y})">
        <g class="sc">${detail ? '<circle r="11" class="hit"/>' : ''}<circle r="${on ? 6 : detail ? 4 : 2.2}" class="dot"/>${(labelled && (labelAll || d.brands.length)) || on ? `<text class="lb" x="7" y="4">${esc(d.name)}</text>` : ''}</g><title>${esc(d.name)}</title></g>`;
    }).join('');
    const names = !detail ? REG_ORDER.filter(k => k !== 'clyde_islands').map(k => {
      const bb = G.bbs[k];
      const at = { highland: [2250, 4250], speyside: [3700, 3650], lowland: [2900, 6000], islay: [1000, 5450], campbeltown: [1200, 6350] }[k] || [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2];
      return `<g transform="translate(${at[0]} ${at[1]})"><text class="xm-name sc">${REG[k].zh}</text></g>`;
    }).join('') : '';
    return `<div class="xm-wrap"><svg id="xmap" class="xm${detail ? ' detail' : ''}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="苏格兰威士忌法定产区地图">
      <rect class="xm-sea" x="-2000" y="-2000" width="12000" height="20000"/>${regs}${isl}${line}${names}<g class="xm-pts">${dots}</g></svg>
      <div class="xm-legend"><span><i class="lg-line"></i>高地 / 低地分界线</span><span><i class="lg-dot"></i>酒厂</span><span><i class="lg-dot br"></i>有品牌资料</span></div></div>`;
  }
  // ---------------------------------------------------------------- 页面框架
  const TABS = [['map', '产区地图', '#/x/scotch'], ['cask', '陈酿桶', '#/x/scotch/cask'], ['cat', '法定类别', '#/x/scotch/cat']];
  const page = mkPage(TABS, 'scotch');
  const distRow = d => {
    const isl = islandOf(d);
    const sub = [swaZh(d.swa), isl && ISL[isl].region !== 'islay' ? ISL[isl].zh : '', d.founded ? d.founded + ' 年' : '', d.pf && d.pf.owner ? d.pf.owner[0] : '', d.pf && d.pf.status && d.pf.status[0] !== 'operating' ? ({ mothballed: '封存停产', 'under construction': '在建', closed: '已关闭' }[d.pf.status[0]] || '') : '', d.brands.length ? '品牌：' + d.brands.join('、') : ''].filter(Boolean).join(' · ');
    return `<a class="ing-item xd-row" href="#/x/scotch/d/${d.id}">${d.ph ? `<img class="xd-t" src="${esc(d.ph.t)}" alt="" loading="lazy" decoding="async">` : '<i class="xd-t"></i>'}<span class="grow"><b>${esc(d.name)}</b>${d.zh && d.zh !== d.name ? ` <span class="faint">${esc(d.zh)}</span>` : ''}<br><span class="faint">${esc(sub)}</span></span><span class="faint" style="flex:none">›</span></a>`;
  };
  const byName = (a, b) => a.name.localeCompare(b.name);
  const attrib = () => `<details class="card sp-sec xm-src"><summary><h3>地图与数据来源</h3><span class="faint">›</span></summary><div class="sp-body small">
    ${G.sources.attrib.map(t => `<p class="faint" style="margin:0 0 6px">${esc(t)}</p>`).join('')}
    <p style="margin:0"><a href="${G.sources.law}" target="_blank" rel="noopener noreferrer">法规原文 legislation.gov.uk</a></p></div></details>`;

  // ---------------------------------------------------------------- 全图
  route(/^\/x\/scotch$/, () => {
    mountMap(G.bb, .02);
    const cnt = k => D.filter(d => regOf(d) === k).length;
    return page('苏格兰威士忌地图', 'map', [['苏格兰', '']], mapSvg() + `
      <p class="faint xm-hint">点地图上的产区放大；产区边界按法规条文用英国官方测绘数据绘制。</p>
      <div class="card" style="padding:4px 14px">${REG_ORDER.map(k => `<a class="ing-item" href="#/x/scotch/r/${k}"><span><i class="xm-sw" style="background:${REG[k].color}"></i><b>${REG[k].zh}</b> <span class="faint">${REG[k].en}</span><br><span class="faint">${REG[k].kind} · ${G.km2[k].toLocaleString()} km² · 坐标在此的酒厂 ${cnt(k)} 家</span></span><span class="faint">›</span></a>`).join('')}</div>
      <div class="card"><h3>“岛屿区”在哪里？</h3><p class="story" style="margin:0">常听说的 Islands 岛屿区并不是法定产区。按法规，艾雷岛单独受保护；其余岛屿在分界线以北，属于 Highland。进入“高地”可以逐个查看有酒厂的岛。</p>
      <div class="chips" style="margin-top:10px">${Object.entries(ISL).filter(([k, it]) => it.dist.length && k !== 'islay').map(([k, it]) => `<a class="chip sm" href="#/x/scotch/i/${k}">${esc(it.zh)} ${it.dist.length}</a>`).join('')}</div></div>
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 产区
  route(/^\/x\/scotch\/r\/(\w+)$/, ([k]) => {
    const R = REG[k]; if (!R) return topbar('产区') + '<div class="empty">没有这个产区</div>';
    const here = D.filter(d => regOf(d) === k).sort(byName);
    const listedElsewhere = here.filter(d => SWA_REG[d.swa] && SWA_REG[d.swa] !== k);
    const listedHere = D.filter(d => SWA_REG[d.swa] === k && d.geo && d.geo !== k);
    const nopos = D.filter(d => d.x == null && SWA_REG[d.swa] === k);
    const isl = Object.entries(ISL).filter(([i, it]) => it.region === k && it.dist.length && i !== 'islay');
    const minW = { islay: 600, campbeltown: 500 }[k] || 0;
    mountMap(G.bbs[k], k === 'highland' ? .02 : .25, minW);
    const malt = here.filter(d => d.swa !== 'Grain'), grain = here.filter(d => d.swa === 'Grain');
    const regText = (s.regions || []).find(r => r.en && R.en.toLowerCase().includes(r.en.toLowerCase().split(/[ （(]/)[0]));
    return page(R.zh + ' ' + R.en, 'map', [['苏格兰', '#/x/scotch'], [R.zh, '']], mapSvg({ region: k }) + `
      <div class="card"><div class="chips" style="margin:-2px 0 8px"><span class="tag gold">${R.kind}</span><span class="tag">${G.km2[k].toLocaleString()} km²</span><span class="tag">酒厂 ${here.length}</span></div>
      ${regText ? `<p class="story" style="margin:0 0 8px">${esc(regText.text || '')}</p>` : ''}
      <p class="faint" style="margin:0">${esc(LAW[k])}</p></div>
      ${isl.length ? `<div class="card"><h3>有酒厂的岛 <span class="faint">非法定分组</span></h3><div class="chips">${isl.map(([i, it]) => `<a class="chip sm" href="#/x/scotch/i/${i}">${esc(it.zh)} <span class="faint">${esc(it.en)}</span> ${it.dist.length}</a>`).join('')}</div></div>` : ''}
      ${malt.length ? `<div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">酒厂 <span class="faint">${malt.length}</span></h3>${malt.map(distRow).join('')}</div>` : ''}
      ${grain.length ? `<div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">谷物酒厂 <span class="faint">${grain.length}</span></h3>${grain.map(distRow).join('')}</div>` : ''}
      ${listedElsewhere.length || listedHere.length ? `<div class="card"><h3>与 SWA 名录归属不同</h3>
        ${listedElsewhere.map(d => `<p class="small" style="margin:0 0 6px"><a href="#/x/scotch/d/${d.id}">${esc(d.name)}</a>：坐标在${R.zh}的法定范围内，SWA 名录把它列在${esc(swaZh(d.swa))}。</p>`).join('')}
        ${listedHere.map(d => `<p class="small" style="margin:0 0 6px"><a href="#/x/scotch/d/${d.id}">${esc(d.name)}</a>：SWA 名录列在${R.zh}，坐标在${esc(REG[d.geo].zh)}的法定范围内。</p>`).join('')}</div>` : ''}
      ${nopos.length ? `<div class="card"><h3>位置未核实</h3>${nopos.map(d => `<p class="small" style="margin:0">${esc(d.name)} <span class="faint">（SWA 名录列在${esc(swaZh(d.swa))}，暂未找到官方公布的厂址）</span></p>`).join('')}</div>` : ''}
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 岛
  route(/^\/x\/scotch\/i\/(\w+)$/, ([k]) => {
    const it = ISL[k]; if (!it) return topbar('岛屿') + '<div class="empty">没有这座岛</div>';
    if (k === 'islay') { location.replace('#/x/scotch/r/islay'); return ''; }
    const R = REG[it.region];
    mountMap(it.bb, .3, 350);
    const ds = it.dist.map(id => DI[id]).sort(byName);
    return page(it.zh, 'map', [['苏格兰', '#/x/scotch'], [R.zh, '#/x/scotch/r/' + it.region], [it.zh, '']], mapSvg({ island: k }) + `
      <div class="card"><div class="chips" style="margin:-2px 0 8px"><span class="tag gold">${esc(R.zh)}</span><span class="tag">${it.km2.toLocaleString()} km²</span></div>
      <p class="faint" style="margin:0">${esc(it.en)}（OS 地名：${esc(it.os)}）。${it.region === 'clyde_islands' ? esc(LAW.clyde_islands) : '位于分界线以北，按法规属于 Highland；“岛屿区”只是业内的习惯分组。'}</p></div>
      <div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">岛上酒厂 <span class="faint">${ds.length}</span></h3>${ds.map(distRow).join('')}</div>
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 酒厂
  route(/^\/x\/scotch\/d\/([\w-]+)$/, ([id]) => {
    const d = DI[id]; if (!d) return topbar('酒厂') + '<div class="empty">没有这家酒厂</div>';
    const k = regOf(d), R = REG[k] || { zh: '' };
    const isl = islandOf(d);
    const cr = [['苏格兰', '#/x/scotch']];
    if (k) cr.push([R.zh, '#/x/scotch/r/' + k]);
    if (isl && isl !== 'islay') cr.push([ISL[isl].zh, '#/x/scotch/i/' + isl]);
    cr.push([d.name, '']);
    if (d.x != null) mountMap([d.x - 120, d.y - 150, d.x + 120, d.y + 150], 0, 0);
    const brs = d.brands.map(en => [brandIdx(en), BR[brandIdx(en)]]).filter(([i, b]) => b);
    const swaNote = d.geo && SWA_REG[d.swa] && SWA_REG[d.swa] !== d.geo ? `<p class="faint small" style="margin:8px 0 0">SWA 名录列在${esc(swaZh(d.swa))}；按坐标，它在${esc(REG[d.geo].zh)}的法定范围内。</p>` : '';
    const pf = d.pf || {};
    const sup = i => i == null || !pf.src ? '' : `<a class="xd-ref" href="${esc(pf.src[i])}" target="_blank" rel="noopener noreferrer">[${i + 1}]</a>`;
    const ST = { operating: '在产', mothballed: '封存停产', 'under construction': '在建', closed: '已关闭' };
    const stillTxt = st => [st[0] ? `初馏器 ${st[0]} 台` : '', st[1] ? `再馏器 ${st[1]} 台` : '', st[2] ? esc(st[2]) : ''].filter(Boolean).join('，');
    const pfRows = (pf.owner ? `<dt>所属公司</dt><dd>${esc(pf.owner[0])}${sup(pf.owner[1])}</dd>` : '') +
      (pf.status ? `<dt>状态</dt><dd>${esc(ST[pf.status[0]] || pf.status[0])}${sup(pf.status[1])}</dd>` : '') +
      (pf.stills ? `<dt>蒸馏器</dt><dd>${stillTxt(pf.stills)}${sup(pf.stills[3])}</dd>` : '') +
      (pf.cap ? `<dt>年产能</dt><dd>${(pf.cap[0] / 10000).toLocaleString(undefined, { maximumFractionDigits: 1 })} 万升纯酒精${sup(pf.cap[1])}</dd>` : '') +
      (pf.water ? `<dt>水源</dt><dd>${esc(pf.water[0])}${sup(pf.water[1])}</dd>` : '') +
      (pf.malting ? `<dt>发麦</dt><dd>${esc(pf.malting[0])}${sup(pf.malting[1])}</dd>` : '') +
      (pf.visitor ? `<dt>参观</dt><dd>${pf.visitor[0] ? '设有游客中心 / 可参观' : '不对外开放'}${sup(pf.visitor[1])}</dd>` : '');
    const pos = d.src === 'postcode' ? `厂址邮编 ${esc(d.pc)}（酒厂官网或官方记录），经 OS Code-Point Open 换算` : d.wd ? `Wikidata ${esc(d.wd)} 坐标` : '';
    return page(d.name, 'map', cr, (d.x != null ? mapSvg({ dist: id }) : '') + `
      ${d.ph ? `<figure class="xd-ph"><img src="${esc(d.ph.f)}" alt="${esc(d.name)} 酒厂" width="${d.ph.w}" height="${d.ph.h}" decoding="async"><figcaption class="ph-credit">${photoCredit ? photoCredit(d.ph, 0, 1) : ''}</figcaption></figure>` : ''}
      <div class="card"><h3>${esc(d.name)} ${d.zh && d.zh !== d.name ? `<span class="faint">${esc(d.zh)}</span>` : ''}</h3>
        <div class="chips" style="margin:-2px 0 10px"><span class="tag gold">SWA：${esc(swaZh(d.swa))}</span>${d.swa === 'Grain' ? '<span class="tag">谷物威士忌</span>' : '<span class="tag">麦芽威士忌</span>'}${d.founded ? `<span class="tag">${d.founded} 年</span>` : ''}</div>
        <dl class="kv">${k ? `<dt>法定区域</dt><dd>${esc(R.zh)} ${esc(R.en || '')}${R.kind ? `（${R.kind}）` : ''}</dd>` : ''}${isl && isl !== 'islay' ? `<dt>所在岛</dt><dd>${esc(ISL[isl].zh)} ${esc(ISL[isl].en)}</dd>` : ''}${d.founded ? `<dt>建厂</dt><dd>${d.founded} 年 ${pf.founded ? sup(pf.founded[1]) : '<span class="faint">（Wikidata）</span>'}</dd>` : ''}${pfRows}${pos ? `<dt>位置</dt><dd class="small">${pos}</dd>` : '<dt>位置</dt><dd class="small">暂未找到官方公布的厂址</dd>'}</dl>
        ${swaNote}
        ${pf.zh ? `<p class="story" style="margin:10px 0 0">${esc(pf.zh)} ${(pf.zs || []).map(sup).join('')}</p>` : ''}
        ${pf.src ? `<details class="xd-srcs"><summary class="faint small">资料来源 ${pf.src.length}</summary>${pf.src.map((u, i) => `<div class="small" style="word-break:break-all">[${i + 1}] <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\//, '').slice(0, 80))}</a></div>`).join('')}</details>` : ''}
        <div class="chips" style="margin-top:10px">${pf.web ? `<a class="chip sm" href="${esc(pf.web)}" target="_blank" rel="noopener noreferrer">官网 ›</a>` : ''}${d.wiki ? `<a class="chip sm" href="${esc(d.wiki)}" target="_blank" rel="noopener noreferrer">维基百科 ›</a>` : ''}${d.commons ? `<a class="chip sm" href="https://commons.wikimedia.org/wiki/Category:${encodeURIComponent(d.commons)}" target="_blank" rel="noopener noreferrer">Commons 图片 ›</a>` : ''}</div></div>
      ${brs.length ? brs.map(([i, b]) => `<div class="card"><h3>${esc(b.zh || b.en)} <span class="faint">${esc(b.en)}</span></h3>
        <p class="faint small" style="margin:-4px 0 8px">${esc([b.style, b.owner, b.founded && b.founded + ' 年创立'].filter(Boolean).join(' · '))}</p>
        ${b.distillery ? `<p class="small" style="margin:0 0 8px">${esc(b.distillery)}</p>` : ''}
        ${(b.products || []).length ? `<div class="fgroup"><h4>酒款</h4><div class="chips">${b.products.map(p => `<span class="chip sm">${esc(p)}</span>`).join('')}</div></div>` : ''}
        ${b.profile ? `<p class="small" style="margin:8px 0 0"><b style="color:var(--gold2)">风味</b>　${esc(b.profile)}</p>` : ''}
        <button class="btn sm" style="margin-top:10px" data-act="x-brand" data-k="${i}">品牌故事与参考资料 ›</button></div>`).join('')
        : `<div class="card"><p class="faint" style="margin:0">这家酒厂的品牌与酒款资料还在整理中。</p></div>`}
      ${attrib()}`);
  }, 'spirits');
  act['x-brand'] = b => brandSheet(s, +b.dataset.k);

  // ---------------------------------------------------------------- 陈酿桶
  // 容量取自《橡木桶与熟成》专题（Difford's Guide 整理，各制桶厂略有差异）；700 L 上限见法规第 3 条
  const CASKS = [
    { id: 'quarter', zh: '四分之一桶', en: 'Quarter Cask', l: 50, wood: '多为美国橡木', note: '约 50 升，标准桶的四分之一。木材接触面积与酒液之比大，熟成快、桶味重。', kw: ['quarter'] },
    { id: 'asb', zh: '美国标准桶', en: 'American Standard Barrel', l: 200, lmin: 180, wood: '美国白橡木', note: '约 180~200 升。先装波本（美国法规要求波本用全新烧焦桶），用过后大量卖给苏格兰酒厂，是最常见的旧桶。', kw: ['bourbon', '波本', 'american oak', '美国橡木'] },
    { id: 'hogshead', zh: '猪头桶', en: 'Hogshead', l: 250, lmin: 225, wood: '多为美国橡木', note: '约 225~250 升。苏格兰常把五个波本桶拆开、换上新桶头重组成四个 Hogshead，更省仓库空间。', kw: ['hogshead'] },
    { id: 'barrique', zh: '葡萄酒桶', en: 'Barrique', l: 300, lmin: 225, wood: '多为法国橡木', note: '波尔多型 225 升、干邑型 300 升。苏格兰常用来过桶。', kw: ['wine', '葡萄酒', 'sauternes', '苏玳', 'bordeaux', '波尔多', 'barrique', 'cognac', '干邑'] },
    { id: 'butt', zh: '雪莉大桶', en: 'Butt', l: 500, lmin: 478, wood: '厚壁欧洲橡木', note: '约 478~500 升。威士忌用的雪莉桶大多是专门新做、先灌年轻雪莉（常见 Oloroso）调桶后再出售的。', kw: ['sherry', '雪莉', 'oloroso', 'px', 'pedro', 'butt'] },
    { id: 'puncheon', zh: '朗姆 / 雪莉 Puncheon', en: 'Puncheon', l: 500, wood: '美国或西班牙橡木', note: '约 500 升，分为装朗姆常用的美国橡木款与雪莉用的较薄西班牙橡木款。', kw: ['puncheon', 'rum', '朗姆'] },
    { id: 'port', zh: '波特桶', en: 'Port Pipe', l: 650, wood: '厚壁欧洲橡木', note: '约 650 升，常用于苏格兰威士忌过桶。', kw: ['port', '波特'] },
    { id: 'madeira', zh: '马德拉桶', en: 'Madeira Drum', l: 650, wood: '欧洲橡木', note: '约 650 升。', kw: ['madeira', '马德拉'] },
    { id: 'gorda', zh: 'Gorda', en: 'Gorda', l: 700, wood: '美国橡木', note: '约 700 升，正好是苏格兰法规允许的最大容量。', kw: ['gorda'] },
  ];
  const CI = Object.fromEntries(CASKS.map(c => [c.id, c]));
  // 酒款名称里写明桶型的才算（不靠推测）
  const productsFor = c => {
    const out = [];
    BR.forEach((b, i) => (b.products || []).forEach(p => { const t = p.toLowerCase(); if (c.kw.some(k => t.includes(k))) out.push([i, b, p]); }));
    return out;
  };
  function caskSvg(sel) {
    // 同形桶：高度与直径都按容量的立方根缩放
    const W = 340, base = 150, scale = l => Math.cbrt(l / 700);
    let x = 6;
    const items = CASKS.map(c => {
      const k = scale(c.l), h = 120 * k, w = 86 * k;
      const g = `<g class="xc${sel === c.id ? ' on' : ''}" data-go="#/x/scotch/cask/${c.id}" transform="translate(${x} ${base - h})">
        <path d="M${w * .12} 0 Q${w / 2} ${-h * .04} ${w * .88} 0 Q${w * 1.04} ${h / 2} ${w * .88} ${h} Q${w / 2} ${h * 1.04} ${w * .12} ${h} Q${-w * .04} ${h / 2} ${w * .12} 0Z"/>
        <line x1="${w * .02}" y1="${h * .3}" x2="${w * .98}" y2="${h * .3}"/><line x1="${w * .02}" y1="${h * .7}" x2="${w * .98}" y2="${h * .7}"/>
        <text x="${w / 2}" y="${h + 14}">${c.l}L</text></g>`;
      x += w + 6;
      return g;
    }).join('');
    return `<svg class="xc-svg" viewBox="0 0 ${x} 172" role="img" aria-label="常见桶型容量对比"><line class="xc-max" x1="0" x2="${x}" y1="${base - 120}" y2="${base - 120}"/><text class="xc-maxt" x="${x - 2}" y="${base - 124}">700 L 法定上限</text>${items}</svg>`;
  }
  route(/^\/x\/scotch\/cask(?:\/(\w+))?$/, ([id]) => {
    const c = id && CI[id];
    after(() => { const svg = $('.xc-svg'); svg && svg.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go; }); });
    const prev = [['bourbon', '波本', ['bourbon', '波本', 'american oak', '美国橡木']], ['sherry', '雪莉', ['sherry', '雪莉', 'oloroso', 'px', 'pedro']], ['port', '波特', ['port', '波特']], ['wine', '葡萄酒', ['wine', '葡萄酒', 'sauternes', '苏玳', 'bordeaux', '波尔多', 'madeira', '马德拉']], ['rum', '朗姆', ['rum', '朗姆']]];
    const list = c ? productsFor(c) : [];
    return page(c ? c.zh : '陈酿桶', 'cask', c ? [['陈酿桶', '#/x/scotch/cask'], [c.zh, '']] : [['陈酿桶', '']], `
      <div class="card"><p class="faint" style="margin:0 0 6px">按容量画（同形桶高度与直径都按容量的立方根缩放），点桶查看。</p>${caskSvg(id)}</div>
      ${c ? `<div class="card"><h3>${esc(c.zh)} <span class="faint">${esc(c.en)}</span></h3><div class="chips" style="margin:-2px 0 8px"><span class="tag gold">${c.lmin ? c.lmin + '~' : '约 '}${c.l} 升</span><span class="tag">${esc(c.wood)}</span></div>
        <p class="story" style="margin:0">${esc(c.note)}</p>
        <div class="fgroup"><h4>酒款名称里写明这种桶的 <span class="faint">${list.length}</span></h4>${list.length ? `<div class="chips">${list.map(([i, b, p]) => `<button class="chip sm" data-act="x-brand" data-k="${i}">${esc(b.zh || b.en)} · ${esc(p)}</button>`).join('')}</div>` : '<p class="faint small" style="margin:0">现有品牌资料中没有名称直接写明这种桶的酒款。</p>'}</div></div>` : ''}
      <div class="card"><h3>桶里之前装过什么</h3><p class="faint small" style="margin:0 0 8px">苏格兰威士忌技术文件允许用全新橡木桶，或只装过葡萄酒（含加强型）、啤酒、烈酒的旧桶（核果类酒及加了水果、香料、甜味的酒除外）。</p>
        ${prev.map(([k, l, kw]) => { const ps = []; BR.forEach((b, i) => (b.products || []).forEach(p => { const t = p.toLowerCase(); if (kw.some(w => t.includes(w))) ps.push([i, b, p]); })); return ps.length ? `<div class="fgroup"><h4>${l} <span class="faint">${ps.length}</span></h4><div class="chips">${ps.map(([i, b, p]) => `<button class="chip sm" data-act="x-brand" data-k="${i}">${esc(b.zh || b.en)} · ${esc(p)}</button>`).join('')}</div></div>` : ''; }).join('')}
        <p class="faint small" style="margin:8px 0 0">只列酒款名称中写明桶型的；更多细节见专题。</p>
        <a class="btn sm" href="#/topic/${(window.PINE_TOPICS || [])[0] ? window.PINE_TOPICS[0].id : ''}" style="margin-top:8px">橡木桶与熟成专题 ›</a></div>`);
  }, 'spirits');

  // ---------------------------------------------------------------- 法定类别
  const CATS = [
    { id: 'single-malt', zh: '单一麦芽', en: 'Single Malt Scotch Whisky', styles: ['单一麦芽苏格兰威士忌', '泥煤型单一麦芽'], dist: d => d.swa !== 'Grain' },
    { id: 'single-grain', zh: '单一谷物', en: 'Single Grain Scotch Whisky', styles: ['单一谷物苏格兰威士忌'], dist: d => d.swa === 'Grain' },
    { id: 'blended-malt', zh: '调和麦芽', en: 'Blended Malt Scotch Whisky', styles: ['调和麦芽苏格兰威士忌'] },
    { id: 'blended-grain', zh: '调和谷物', en: 'Blended Grain Scotch Whisky', styles: ['调和谷物苏格兰威士忌'] },
    { id: 'blended', zh: '调和', en: 'Blended Scotch Whisky', styles: ['调和苏格兰威士忌'] },
  ];
  route(/^\/x\/scotch\/cat(?:\/([\w-]+))?$/, ([id]) => {
    const c = CATS.find(x => x.id === id);
    const st = en => (s.styles || []).find(x => x.en === en);
    const brandsOf = c => BR.map((b, i) => [i, b]).filter(([i, b]) => c.styles.includes(b.style));
    if (!c) return page('法定类别', 'cat', [['法定类别', '']], `
      <p class="faint xm-hint">《2009 年苏格兰威士忌法规》第 3(2) 条规定的五个类别，酒标必须写明其一。</p>
      <div class="xk-tree card">
        <div class="xk-root">苏格兰威士忌</div>
        <div class="xk-cols"><div><div class="xk-h">麦芽</div>${['single-malt', 'blended-malt'].map(k => { const x = CATS.find(y => y.id === k); return `<a class="xk-node" href="#/x/scotch/cat/${k}"><b>${x.zh}</b><span>${brandsOf(x).length} 个品牌</span></a>`; }).join('')}</div>
        <div><div class="xk-h">麦芽 + 谷物</div><a class="xk-node" href="#/x/scotch/cat/blended"><b>调和</b><span>${brandsOf(CATS[4]).length} 个品牌</span></a></div>
        <div><div class="xk-h">谷物</div>${['single-grain', 'blended-grain'].map(k => { const x = CATS.find(y => y.id === k); return `<a class="xk-node" href="#/x/scotch/cat/${k}"><b>${x.zh}</b><span>${brandsOf(x).length} 个品牌</span></a>`; }).join('')}</div></div>
      </div>`);
    const x = st(c.en), bs = brandsOf(c), ds = c.dist ? D.filter(c.dist) : [];
    return page(c.zh, 'cat', [['法定类别', '#/x/scotch/cat'], [c.zh, '']], `
      <div class="card"><h3>${esc(c.zh)} <span class="faint">${esc(c.en)}</span></h3>${x ? `<p class="story" style="margin:0">${esc(x.def)}</p>` : ''}</div>
      <div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">品牌 <span class="faint">${bs.length}</span></h3>${bs.length ? bs.map(([i, b]) => `<button class="ing-item" data-act="x-brand" data-k="${i}"><span><b>${esc(b.zh || b.en)}</b> <span class="faint">${esc(b.en)}</span><br><span class="faint">${esc((b.products || []).join(' · '))}</span></span><span class="faint" style="flex:none">›</span></button>`).join('') : '<p class="faint">现有品牌资料中暂无此类别。</p>'}</div>
      ${ds.length ? `<div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">${c.id === 'single-grain' ? 'SWA 名录中的谷物酒厂' : 'SWA 名录中的麦芽酒厂'} <span class="faint">${ds.length}</span></h3>${(c.id === 'single-grain' ? ds : ds.filter(d => d.brands.length)).sort(byName).map(distRow).join('')}${c.id === 'single-malt' ? `<p class="faint small">只列有品牌资料的 ${ds.filter(d => d.brands.length).length} 家；全部酒厂见产区地图。</p>` : ''}</div>` : ''}`);
  }, 'spirits');
  }
};
