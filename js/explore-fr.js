/* 基酒探索 · 法国白兰地（干邑、雅文邑、卡尔瓦多斯）：法定子产区 → 生产者 → 品牌与酒款；酒龄标识；酿造规定。
   数据见 js/cognac-geo.js、js/armagnac-geo.js、js/calvados-geo.js（tools/cognac/ 生成）。
   地图边界都取自 INAO《SIQO 地理区域划定》开放数据。
   路由（K = cognac / armagnac / calvados）：
     #/x/K               产区地图
     #/x/K/r/<子产区>     子产区
     #/x/K/t/<市区>       市区放大（只有干邑用）
     #/x/K/d/<生产者>     生产者 → 品牌 → 酒款
     #/x/K/age           酒龄标识
     #/x/K/law           酿造规定
*/
window.PINE_EXPLORE_FR = ({ api, mountMap, mkPage }) => {
  const { route, esc, brandSheet, SPI, act, photoCredit } = api;
  const s = SPI.brandy;
  if (!s) return;
  const CFG = {
    cognac: {
      data: 'PINE_COGNAC', name: '干邑', root: '干邑产区', style: '干邑', zoneTag: '补充地理名称', who: '酒庄',
      Z: {
        grande: { zh: '大香槟区', en: 'Grande Champagne', color: '#8a4a26' },
        petite: { zh: '小香槟区', en: 'Petite Champagne', color: '#b56f3a' },
        borderies: { zh: '边林区', en: 'Borderies', color: '#8e5ca8' },
        fins: { zh: '优质林区', en: 'Fins Bois', color: '#c9a24a' },
        bons: { zh: '良质林区', en: 'Bons Bois', color: '#93a96e' },
        ordinaires: { zh: '普通林区', en: 'Bois ordinaires / Bois à terroirs', color: '#7d9fb4', reg: 'Bois Ordinaires' },
      },
      hideTowns: ['Jarnac', 'Segonzac', 'Châteauneuf'],
      clusters: [['cognac', 'Cognac', '科涅克'], ['jarnac', 'Jarnac', '雅尔纳克']],
      hint: '点地图上的产区放大。六个产区（cru）的边界取自法国国家原产地与质量管理局（INAO）公布的官方划定。',
      intro: C => `<h3>法定产区总面积</h3><p class="story" style="margin:0">“Cognac / Eau-de-vie de Cognac / Eau-de-vie des Charentes”法定产区共 ${C.km2.aoc.toLocaleString()} km²，横跨夏朗德省、滨海夏朗德省，以及多尔多涅省、德塞夫勒省的少数市镇。六个产区像同心圆一样围着科涅克镇南边的大香槟区。</p>`,
      listNote: '名单取自干邑行业管理局（BNIC）官网“Explore Cognac”中对外开放参观的酒庄，加上本应用品牌库里的干邑品牌；不是全部生产者。',
      chip: 'BNIC 参观介绍', area: '自有葡萄园', ageHead: 'compte：按年份计的“酒龄账户”', lawHint: '摘自干邑法定产区技术规范（cahier des charges）及 BNIC 官方说明。',
    },
    armagnac: {
      data: 'PINE_ARMAGNAC', name: '雅文邑', root: '雅文邑产区', style: '雅文邑', zoneTag: '补充地理名称', who: '生产者',
      Z: {
        bas: { zh: '下雅文邑', en: 'Bas Armagnac', color: '#7b4a2c', reg: 'Bas-Armagnac' },
        tenareze: { zh: '泰纳雷兹', en: 'Armagnac-Ténarèze', color: '#c08a3e', reg: 'Armagnac-Ténarèze' },
        haut: { zh: '上雅文邑', en: 'Haut Armagnac', color: '#93a96e', reg: 'Haut-Armagnac' },
        other: { zh: '仅可标 Armagnac', en: 'Armagnac（不属任何子产区）', color: '#b9ad9c', tag: '无补充地理名称' },
      },
      hideTowns: ['Cazaubon', "Aire-sur-l'Adour", 'Vic-Fezensac'],
      hint: '点地图上的子产区放大。边界取自法国国家原产地与质量管理局（INAO）公布的官方划定；生产者位置取自雅文邑行业管理局（BNIA）官方地图。',
      intro: C => `<h3>法定产区总面积</h3><p class="story" style="margin:0">“Armagnac”法定产区共 ${C.km2.aoc.toLocaleString()} km²，在热尔省、朗德省和洛特-加龙省。其中三个子产区合计 ${(C.km2.bas + C.km2.tenareze + C.km2.haut).toLocaleString()} km²；其余 ${C.km2.other.toLocaleString()} km² 属于法定产区，但不在任何子产区内，只能标 Armagnac。</p>`,
      listNote: '名单取自雅文邑行业管理局（BNIA）官网年鉴的官方地图（对外接待的生产者），加上本应用品牌库里的雅文邑品牌；不是全部生产者。',
      chip: 'BNIA 年鉴页', area: '自有葡萄园', ageHead: '酒龄怎么算', lawHint: '摘自雅文邑法定产区技术规范（cahier des charges）及 BNIA 官方说明。',
    },
    calvados: {
      data: 'PINE_CALVADOS', name: '卡尔瓦多斯', root: '卡尔瓦多斯产区', style: '卡尔瓦多斯', zoneTag: '法定产区', who: '生产者',
      Z: {
        auge: { zh: '奥日地区', en: "Calvados Pays d'Auge", color: '#8a5a2b', reg: "Pays d'Auge", tag: '独立法定产区' },
        domfrontais: { zh: '栋夫龙', en: 'Calvados Domfrontais', color: '#7f9a62', reg: 'Domfrontais', tag: '补充地理名称' },
        calvados: { zh: '卡尔瓦多斯其余地区', en: 'Calvados', color: '#c9a24a', tag: '法定产区' },
      },
      hideTowns: ['Honfleur', 'Cambremer', 'Le Havre', "Pont-l'Évêque"],
      hint: '点地图上的区域放大。边界取自法国国家原产地与质量管理局（INAO）公布的官方划定。',
      intro: C => `<h3>三个名称，一张地图</h3><p class="story" style="margin:0">“Calvados”法定产区共 ${C.km2.aoc.toLocaleString()} km²，覆盖诺曼底大部分及邻近省份的部分市镇。“Calvados Pays d'Auge”是另一个独立的法定产区（${C.km2.auge.toLocaleString()} km²），“Calvados Domfrontais”是 Calvados 的补充地理名称（${C.km2.domfrontais.toLocaleString()} km²），两块都在 Calvados 的范围之内。</p>`,
      listNote: '名单取自苹果酒与卡尔瓦多斯行业管理局（IDAC）官网 drinkcalvados.com 的生产者名录，加上本应用品牌库里的卡尔瓦多斯品牌；不是全部生产者。',
      chip: 'IDAC 名录页', area: '自有果园', ageHead: '酒龄怎么算', lawHint: '摘自卡尔瓦多斯各法定产区技术规范（cahier des charges）及 IDAC 官方说明。',
    },
  };
  Object.entries(CFG).forEach(([K, cfg]) => { const C = window[cfg.data]; if (C) one(K, cfg, C); });
  act['xc-brand'] = b => brandSheet(s, +b.dataset.k);

  function one(K, cfg, C) {
  const CRU = cfg.Z, ORDER = Object.keys(CRU);
  const H = C.houses, HI = Object.fromEntries(H.map(h => [h.id, h]));
  const BR = s.brands;
  // 市区聚合：距市政厅 2.5 km 内的酒庄
  const TW = {};
  (cfg.clusters || []).forEach(([k, n, zh]) => {
    const t = C.towns.find(x => x[0] === n); if (!t) return;
    TW[k] = { zh, en: n, x: t[1], y: t[2], ids: H.filter(h => h.x != null && Math.hypot(h.x - t[1], h.y - t[2]) < 25).map(h => h.id) };
  });
  const brandIdx = en => BR.findIndex(b => b.en === en);
  const R = C.rules || {};
  const KIND = { house: '酒商 / 品牌酒庄', grower: '自产自酿酒农', farm: '自有果园的农庄', distillery: '蒸馏厂', distiller: '蒸馏师', cooperative: '合作社' };
  const TABS = [['map', '产区地图', '#/x/' + K], ['age', '酒龄标识', `#/x/${K}/age`], ['law', '酿造规定', `#/x/${K}/law`]];
  const page = mkPage(TABS, K);
  const byName = (a, b) => a.name.localeCompare(b.name);
  const ref = u => u ? ` <a class="xd-ref" href="${esc(u)}" target="_blank" rel="noopener noreferrer">[原文]</a>` : '';

  // ---------------------------------------------------------------- 地图
  function mapSvg(f = {}) {
    const detail = !!(f.cru || f.house || f.town);
    const P = detail ? C.dt : C.ov;
    const regs = ORDER.map(k => {
      const on = !f.cru || f.cru === k || f.house;
      const go = !f.house && f.cru !== k;
      return `<path d="${P[k]}" fill="${CRU[k].color}" class="xm-reg${on ? '' : ' dim'}${f.cru === k ? ' on' : ''}" ${go ? `data-go="#/x/${K}/r/${k}"` : ''}><title>${CRU[k].zh} ${CRU[k].en}</title></path>`;
    }).join('');
    const towns = C.towns.filter(([n]) => !f.town && (detail || !(cfg.hideTowns || []).includes(n))).map(([n, x, y]) => `<g class="xm-town" transform="translate(${x} ${y})"><g class="sc"><rect x="-2.5" y="-2.5" width="5" height="5"/><text x="6" y="4">${esc(n)}</text></g></g>`).join('');
    let pts = H.filter(h => h.x != null && (f.town ? TW[f.town].ids.includes(h.id) : (!f.cru || f.house || h.cru === f.cru)));
    // 科涅克、雅尔纳克市区的酒庄挤在一两公里内：全图和产区图上合成一个点，点进去再放大
    let clusters = '';
    if (!f.town && !f.house) {
      Object.entries(TW).forEach(([k, t]) => {
        const inHere = pts.filter(h => t.ids.includes(h.id));
        if (inHere.length < 3) return;
        pts = pts.filter(h => !t.ids.includes(h.id));
        clusters += `<g class="xm-pt xm-cl${detail ? '' : ' mini'}" data-go="#/x/${K}/t/${k}" transform="translate(${t.x} ${t.y})"><g class="sc">${detail ? '<circle r="14" class="hit"/>' : ''}<circle r="${detail ? 9 : 5}" class="dot"/><text class="cn" y="${detail ? 3.5 : 2.5}">${inHere.length}</text>${detail ? `<text class="lb" x="12" y="4">${esc(t.zh)}市区 ${inHere.length} 家</text>` : ''}</g><title>${esc(t.zh)}市区</title></g>`;
      });
    }
    const labelAll = !!f.town || (!!f.cru && pts.length <= 14);
    const dots = pts.map(h => {
      const on = f.house === h.id;
      const lab = on || (detail && !f.house && (labelAll || h.brands.length));
      return `<g class="xm-pt${detail ? '' : ' mini'}${on ? ' on' : ''}${h.brands.length ? ' br' : ''}" ${on ? '' : `data-go="#/x/${K}/d/${h.id}"`} transform="translate(${h.x} ${h.y})">
        <g class="sc">${detail ? '<circle r="11" class="hit"/>' : ''}<circle r="${on ? 6 : detail ? 4 : 2.6}" class="dot"/>${lab ? `<text class="lb" x="7" y="4">${esc(h.name)}</text>` : ''}</g><title>${esc(h.name)}</title></g>`;
    }).join('') + clusters;
    return `<div class="xm-wrap"><svg id="xmap" class="xm${detail ? ' detail' : ''}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${cfg.name}法定产区地图">
      <rect class="xm-out" x="-2000" y="-2000" width="6000" height="6000"/>${regs}${towns}<g class="xm-pts">${dots}</g></svg>
      <div class="xm-legend"><span><i class="lg-out"></i>法定产区外</span><span><i class="lg-town"></i>城镇</span><span><i class="lg-dot"></i>${cfg.who}</span><span><i class="lg-dot br"></i>有品牌资料</span></div></div>`;
  }
  const attrib = () => `<details class="card sp-sec xm-src"><summary><h3>地图与数据来源</h3><span class="faint">›</span></summary><div class="sp-body small">
    ${C.sources.attrib.map(t => `<p class="faint" style="margin:0 0 6px">${esc(t)}</p>`).join('')}</div></details>`;
  const houseRow = h => {
    const pf = h.pf || {};
    const sub = [CRU[h.cru] ? CRU[h.cru].zh : '', pf.kind ? KIND[pf.kind] : '', pf.founded ? pf.founded[0] + ' 年' : '', pf.owner ? pf.owner[0] : '', h.brands.length ? '品牌：' + h.brands.join('、') : ''].filter(Boolean).join(' · ');
    return `<a class="ing-item xd-row" href="#/x/${K}/d/${h.id}">${h.ph ? `<img class="xd-t" src="${esc(h.ph.t)}" alt="" loading="lazy" decoding="async">` : '<i class="xd-t"></i>'}<span class="grow"><b>${esc(h.name)}</b><br><span class="faint">${esc(sub)}</span></span><span class="faint" style="flex:none">›</span></a>`;
  };

  // ---------------------------------------------------------------- 全图
  route(new RegExp(`^/x/${K}$`), () => {
    mountMap(C.bb, .02);
    const cnt = k => H.filter(h => h.cru === k).length;
    const fine = (R.crus || {}).fine;
    const nopos = H.filter(h => h.x == null);
    return page(cfg.name + '地图', 'map', [[cfg.root, '']], mapSvg() + `
      <p class="faint xm-hint">${cfg.hint}</p>
      <div class="card" style="padding:4px 14px">${ORDER.map(k => `<a class="ing-item" href="#/x/${K}/r/${k}"><span><i class="xm-sw" style="background:${CRU[k].color}"></i><b>${CRU[k].zh}</b> <span class="faint">${CRU[k].en}</span><br><span class="faint">${C.km2[k].toLocaleString()} km² · 本页收录${cfg.who} ${cnt(k)} 家</span></span><span class="faint">›</span></a>`).join('')}</div>
      <div class="card">${cfg.intro(C)}
      ${fine ? `<p class="faint small" style="margin:8px 0 0"><b>Fine Champagne</b>　${esc(fine.zh)}${ref(fine.ref)}</p>` : ''}</div>
      <div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">收录的${cfg.who} <span class="faint">${H.length}</span></h3>${H.slice().sort(byName).map(houseRow).join('')}
        <p class="faint small">${cfg.listNote}</p></div>
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 产区
  route(new RegExp(`^/x/${K}/r/(\\w+)$`), ([k]) => {
    const c = CRU[k]; if (!c) return page('产区', 'map', [[cfg.root, '#/x/' + K], ['未找到', '']], '<div class="empty">没有这个产区</div>');
    const here = H.filter(h => h.cru === k).sort(byName);
    const rule = (R.crus || {})[k];
    const regText = (s.regions || []).find(r => (r.name || r.en) === (c.reg || c.en));
    mountMap(C.bbs[k], C.km2[k] < 800 ? .35 : .08, 300);
    return page(c.zh + ' ' + c.en, 'map', [[cfg.root, '#/x/' + K], [c.zh, '']], mapSvg({ cru: k }) + `
      <div class="card"><div class="chips" style="margin:-2px 0 8px"><span class="tag gold">${c.tag || cfg.zoneTag}</span><span class="tag">${C.km2[k].toLocaleString()} km²</span><span class="tag">占法定产区 ${(C.km2[k] / C.km2.aoc * 100).toFixed(1)}%</span></div>
      ${regText ? `<p class="story" style="margin:0 0 8px">${esc(regText.text || '')}</p>` : ''}
      ${rule ? `<p class="faint" style="margin:0">${esc(rule.zh)}${ref(rule.ref)}</p>` : ''}</div>
      ${here.length ? `<div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">位于这一区域的${cfg.who} <span class="faint">${here.length}</span></h3>${here.map(houseRow).join('')}
        <p class="faint small">按地址所在位置归属；用的原料或原酒可以来自别的区域，见各${cfg.who}页。</p></div>` : `<div class="card"><p class="faint" style="margin:0">本页收录的${cfg.who}中，没有地址在这一区域的。</p></div>`}
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 市区
  route(new RegExp(`^/x/${K}/t/(\\w+)$`), ([k]) => {
    const t = TW[k]; if (!t) return page('市区', 'map', [[cfg.root, '#/x/' + K], ['未找到', '']], '<div class="empty">没有这个市区</div>');
    const hs = t.ids.map(id => HI[id]);
    const xs = hs.map(h => h.x), ys = hs.map(h => h.y);
    mountMap([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], .12, 16);
    const crus = [...new Set(hs.map(h => h.cru))].filter(Boolean);
    return page(t.zh + ' ' + t.en, 'map', [[cfg.root, '#/x/' + K], ...crus.slice(0, 1).map(c => [CRU[c].zh, `#/x/${K}/r/` + c]), [t.zh + '市区', '']], mapSvg({ town: k }) + `
      <div class="card"><p class="faint" style="margin:0">${esc(t.zh)}（${esc(t.en)}）市政厅 2.5 km 内收录的酒庄与酒商，地址都在${crus.map(c => CRU[c].zh).join('、')}。</p></div>
      <div class="card" style="padding:4px 14px">${hs.sort(byName).map(houseRow).join('')}</div>
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 酒庄
  route(new RegExp(`^/x/${K}/d/([\\w-]+)$`), ([id]) => {
    const h = HI[id]; if (!h) return page(cfg.who, 'map', [[cfg.root, '#/x/' + K], ['未找到', '']], '<div class="empty">没有这一家</div>');
    const c = CRU[h.cru];
    const cr = [[cfg.root, '#/x/' + K]];
    if (c) cr.push([c.zh, `#/x/${K}/r/` + h.cru]);
    const tw = Object.keys(TW).find(k => TW[k].ids.includes(h.id) && TW[k].ids.length >= 3);
    if (tw) cr.push([TW[tw].zh + '市区', `#/x/${K}/t/` + tw]);
    cr.push([h.name, '']);
    if (h.x != null) mountMap([h.x - 90, h.y - 110, h.x + 90, h.y + 110], 0, 0);
    const pf = h.pf || {};
    const sup = i => i == null || !pf.src ? '' : `<a class="xd-ref" href="${esc(pf.src[i])}" target="_blank" rel="noopener noreferrer">[${i + 1}]</a>`;
    const brs = h.brands.map(en => [brandIdx(en), BR[brandIdx(en)]]).filter(([i, b]) => b);
    const rows = (c ? `<dt>地址所在区域</dt><dd>${esc(c.zh)} ${esc(c.en)}</dd>` : '') +
      (pf.kind ? `<dt>类型</dt><dd>${esc(KIND[pf.kind] || pf.kind)}</dd>` : '') +
      (pf.founded ? `<dt>创立</dt><dd>${pf.founded[0]} 年${sup(pf.founded[1])}</dd>` : '') +
      (pf.owner ? `<dt>所属</dt><dd>${esc(pf.owner[0])}${sup(pf.owner[1])}</dd>` : '') +
      (pf.status && pf.status[0] !== 'operating' ? `<dt>状态</dt><dd>${pf.status[0] === 'closed' ? '已停业' : esc(pf.status[0])}${sup(pf.status[1])}</dd>` : '') +
      (pf.vha ? `<dt>${cfg.area}</dt><dd>${pf.vha[0].toLocaleString()} 公顷${sup(pf.vha[1])}</dd>` : '') +
      (pf.aocs ? `<dt>生产的法定产区</dt><dd>${esc(pf.aocs[0])}${sup(pf.aocs[1])}</dd>` : '') +
      (pf.crus ? `<dt>葡萄 / 原酒产区</dt><dd>${pf.crus[0].map(k => CRU[k] ? `<a href="#/x/${K}/r/${k}">${CRU[k].zh}</a>` : esc(k)).join('、')}${sup(pf.crus[1])}</dd>` : '') +
      (pf.stills ? `<dt>蒸馏器</dt><dd>夏朗德壶式蒸馏器 ${pf.stills[0]} 台${sup(pf.stills[1])}</dd>` : '') +
      (pf.still ? `<dt>蒸馏方式</dt><dd>${esc(pf.still[0])}${sup(pf.still[1])}</dd>` : '') +
      (pf.visitor ? `<dt>参观</dt><dd>${pf.visitor[0] ? '可参观' : '不对外开放'}${sup(pf.visitor[1])}</dd>` : '') +
      (h.addr ? `<dt>地址</dt><dd class="small">${esc(h.addr)}</dd>` : '') +
      (h.x != null ? `<dt>位置</dt><dd class="small faint">${h.prec === 'bnia' ? 'BNIA 官方地图坐标' : `按地址经法国国家地址库换算，精确到${{ housenumber: '门牌', street: '街道 / 地块', locality: '地块', municipality: '市镇（地图点为市镇中心）' }[h.prec] || '门牌'}`}</dd>` : '<dt>位置</dt><dd class="small faint">暂未找到官方公布的地址</dd>');
    return page(h.name, 'map', cr, (h.x != null ? mapSvg({ house: id }) : '') + `
      ${h.ph ? `<figure class="xd-ph"><img src="${esc(h.ph.f)}" alt="${esc(h.name)}" width="${h.ph.w}" height="${h.ph.h}" decoding="async"><figcaption class="ph-credit">${photoCredit ? photoCredit(h.ph, 0, 1) : ''}</figcaption></figure>` : ''}
      <div class="card"><h3>${esc(h.name)}</h3>
        <dl class="kv">${rows}</dl>
        ${pf.zh ? `<p class="story" style="margin:10px 0 0">${esc(pf.zh)} ${(pf.zs || []).map(sup).join('')}</p>` : ''}
        ${pf.range && !brs.length ? `<div class="fgroup"><h4>酒款${sup(pf.range[1])}</h4><div class="chips">${pf.range[0].map(p => `<span class="chip sm">${esc(p)}</span>`).join('')}</div></div>` : ''}
        ${pf.src ? `<details class="xd-srcs"><summary class="faint small">资料来源 ${pf.src.length}</summary>${pf.src.map((u, i) => `<div class="small" style="word-break:break-all">[${i + 1}] <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\//, '').slice(0, 80))}</a></div>`).join('')}</details>` : ''}
        <div class="chips" style="margin-top:10px">${pf.web ? `<a class="chip sm" href="${esc(pf.web)}" target="_blank" rel="noopener noreferrer">官网 ›</a>` : ''}${(h.bnic || []).slice(0, 1).map(u => `<a class="chip sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${cfg.chip} ›</a>`).join('')}</div></div>
      ${brs.map(([i, b]) => `<div class="card"><h3>${esc(b.zh || b.en)} <span class="faint">${esc(b.en)}</span></h3>
        <p class="faint small" style="margin:-4px 0 8px">${esc([b.style, b.owner, b.founded && b.founded + ' 年创立'].filter(Boolean).join(' · '))}</p>
        ${(b.products || []).length ? `<div class="fgroup"><h4>酒款</h4><div class="chips">${b.products.map(p => `<span class="chip sm">${esc(p)}</span>`).join('')}</div></div>` : ''}
        ${b.profile ? `<p class="small" style="margin:8px 0 0"><b style="color:var(--gold2)">风味</b>　${esc(b.profile)}</p>` : ''}
        <button class="btn sm" style="margin-top:10px" data-act="xc-brand" data-k="${i}">品牌故事与参考资料 ›</button></div>`).join('')}
      ${attrib()}`);
  }, 'spirits');
  // ---------------------------------------------------------------- 酒龄标识
  route(new RegExp(`^/x/${K}/age$`), () => {
    const ages = R.ages || [];
    const max = Math.max(...ages.map(a => a.compte || 0), 6);
    // 按酒款名里的标识归类（只认名称里写明的）
    const prods = ages.map(a => {
      const out = [];
      BR.forEach((b, i) => { if (b.style !== cfg.style) return; (b.products || []).forEach(p => { if (a.kw && a.kw.some(k => new RegExp(k, 'i').test(p))) out.push([i, b, p]); }); });
      return out;
    });
    return page('酒龄标识', 'age', [['酒龄标识', '']], `
      <div class="card"><h3>${cfg.ageHead}</h3><p class="story" style="margin:0">${esc((R.comptes || {}).zh || '')}${ref((R.comptes || {}).ref)}</p></div>
      <div class="card"><h3>各标识的最低酒龄</h3><p class="faint small" style="margin:0 0 10px">条长 = 调配中最年轻那批原酒至少在橡木桶里陈酿的年数。</p>
        <div class="xa-bars">${ages.map((a, j) => `<div class="xa-row"><div class="xa-l"><b>${esc(a.m)}</b>${a.alt ? `<span class="faint small"> ${esc(a.alt)}</span>` : ''}</div><div class="xa-bar"><i style="width:${(a.compte / max * 100).toFixed(1)}%"></i><span>${a.compte} 年</span></div>${a.note ? `<p class="faint small xa-n">${esc(a.note)}${ref(a.ref)}</p>` : ''}${prods[j].length ? `<div class="chips xa-p">${prods[j].map(([i, b, p]) => `<button class="chip sm" data-act="xc-brand" data-k="${i}">${esc(p)}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>
        <p class="faint small" style="margin:10px 0 0">下方酒款按名称里写明的标识归类，来自本应用的${cfg.name}品牌资料。</p></div>`);
  }, 'spirits');

  // ---------------------------------------------------------------- 酿造规定
  route(new RegExp(`^/x/${K}/law$`), () => page('酿造规定', 'law', [['酿造规定', '']], `
      <p class="faint xm-hint">${cfg.lawHint}</p>
      ${(R.items || []).map(it => `<div class="card"><h3>${esc(it.h)}</h3><p class="story" style="margin:0">${esc(it.zh)}${ref(it.ref)}</p></div>`).join('')}
      ${(R.src || []).length ? `<div class="card"><h3>原文</h3>${R.src.map(u => `<div class="small" style="word-break:break-all"><a href="${esc(u[0])}" target="_blank" rel="noopener noreferrer">${esc(u[1] || u[0])}</a></div>`).join('')}</div>` : ''}`), 'spirits');
  }
};
