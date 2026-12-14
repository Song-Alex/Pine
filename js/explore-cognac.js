/* 基酒探索 · 干邑：六个法定产区（cru）→ 酒庄 / 酒商 → 品牌与酒款；酒龄标识；酿造规定。
   数据见 js/cognac-geo.js（tools/cognac/ 生成）。地图边界取自 INAO《SIQO 地理区域划定》开放数据。
   路由：
     #/x/cognac               产区地图
     #/x/cognac/r/<产区>       单个 cru
     #/x/cognac/d/<酒庄>       酒庄 / 酒商 → 品牌 → 酒款
     #/x/cognac/age           酒龄标识（compte）
     #/x/cognac/law           酿造规定
*/
window.PINE_EXPLORE_COGNAC = ({ api, mountMap, mkPage }) => {
  const { route, esc, after, $, brandSheet, SPI, act, photoCredit } = api;
  const C = window.PINE_COGNAC, s = SPI.brandy;
  if (!C || !s) return;

  const CRU = {
    grande: { zh: '大香槟区', en: 'Grande Champagne', color: '#8a4a26' },
    petite: { zh: '小香槟区', en: 'Petite Champagne', color: '#b56f3a' },
    borderies: { zh: '边林区', en: 'Borderies', color: '#8e5ca8' },
    fins: { zh: '优质林区', en: 'Fins Bois', color: '#c9a24a' },
    bons: { zh: '良质林区', en: 'Bons Bois', color: '#93a96e' },
    ordinaires: { zh: '普通林区', en: 'Bois ordinaires / Bois à terroirs', color: '#7d9fb4' },
  };
  const ORDER = ['grande', 'petite', 'borderies', 'fins', 'bons', 'ordinaires'];
  const H = C.houses, HI = Object.fromEntries(H.map(h => [h.id, h]));
  const BR = s.brands;
  // 市区聚合：距市政厅 2.5 km 内的酒庄
  const TW = {};
  [['cognac', 'Cognac', '科涅克'], ['jarnac', 'Jarnac', '雅尔纳克']].forEach(([k, n, zh]) => {
    const t = C.towns.find(x => x[0] === n); if (!t) return;
    TW[k] = { zh, en: n, x: t[1], y: t[2], ids: H.filter(h => h.x != null && Math.hypot(h.x - t[1], h.y - t[2]) < 25).map(h => h.id) };
  });
  const brandIdx = en => BR.findIndex(b => b.en === en);
  const R = C.rules || {};
  const KIND = { house: '酒商 / 品牌酒庄', grower: '自产自酿酒农', distillery: '蒸馏厂', cooperative: '合作社' };
  const TABS = [['map', '产区地图', '#/x/cognac'], ['age', '酒龄标识', '#/x/cognac/age'], ['law', '酿造规定', '#/x/cognac/law']];
  const page = mkPage(TABS, 'cognac');
  const byName = (a, b) => a.name.localeCompare(b.name);
  const ref = u => u ? ` <a class="xd-ref" href="${esc(u)}" target="_blank" rel="noopener noreferrer">[原文]</a>` : '';

  // ---------------------------------------------------------------- 地图
  function mapSvg(f = {}) {
    const detail = !!(f.cru || f.house || f.town);
    const P = detail ? C.dt : C.ov;
    const regs = ORDER.map(k => {
      const on = !f.cru || f.cru === k || f.house;
      const go = !f.house && f.cru !== k;
      return `<path d="${P[k]}" fill="${CRU[k].color}" class="xm-reg${on ? '' : ' dim'}${f.cru === k ? ' on' : ''}" ${go ? `data-go="#/x/cognac/r/${k}"` : ''}><title>${CRU[k].zh} ${CRU[k].en}</title></path>`;
    }).join('');
    const towns = C.towns.filter(([n]) => !f.town && (detail || !['Jarnac', 'Segonzac', 'Châteauneuf'].includes(n))).map(([n, x, y]) => `<g class="xm-town" transform="translate(${x} ${y})"><g class="sc"><rect x="-2.5" y="-2.5" width="5" height="5"/><text x="6" y="4">${esc(n)}</text></g></g>`).join('');
    let pts = H.filter(h => h.x != null && (f.town ? TW[f.town].ids.includes(h.id) : (!f.cru || f.house || h.cru === f.cru)));
    // 科涅克、雅尔纳克市区的酒庄挤在一两公里内：全图和产区图上合成一个点，点进去再放大
    let clusters = '';
    if (!f.town && !f.house) {
      Object.entries(TW).forEach(([k, t]) => {
        const inHere = pts.filter(h => t.ids.includes(h.id));
        if (inHere.length < 3) return;
        pts = pts.filter(h => !t.ids.includes(h.id));
        clusters += `<g class="xm-pt xm-cl${detail ? '' : ' mini'}" data-go="#/x/cognac/t/${k}" transform="translate(${t.x} ${t.y})"><g class="sc">${detail ? '<circle r="14" class="hit"/>' : ''}<circle r="${detail ? 9 : 5}" class="dot"/><text class="cn" y="${detail ? 3.5 : 2.5}">${inHere.length}</text>${detail ? `<text class="lb" x="12" y="4">${esc(t.zh)}市区 ${inHere.length} 家</text>` : ''}</g><title>${esc(t.zh)}市区</title></g>`;
      });
    }
    const labelAll = !!f.town || (!!f.cru && pts.length <= 14);
    const dots = pts.map(h => {
      const on = f.house === h.id;
      const lab = on || (detail && !f.house && (labelAll || h.brands.length));
      return `<g class="xm-pt${detail ? '' : ' mini'}${on ? ' on' : ''}${h.brands.length ? ' br' : ''}" ${on ? '' : `data-go="#/x/cognac/d/${h.id}"`} transform="translate(${h.x} ${h.y})">
        <g class="sc">${detail ? '<circle r="11" class="hit"/>' : ''}<circle r="${on ? 6 : detail ? 4 : 2.6}" class="dot"/>${lab ? `<text class="lb" x="7" y="4">${esc(h.name)}</text>` : ''}</g><title>${esc(h.name)}</title></g>`;
    }).join('') + clusters;
    return `<div class="xm-wrap"><svg id="xmap" class="xm${detail ? ' detail' : ''}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="干邑法定产区地图">
      <rect class="xm-out" x="-2000" y="-2000" width="6000" height="6000"/>${regs}${towns}<g class="xm-pts">${dots}</g></svg>
      <div class="xm-legend"><span><i class="lg-out"></i>法定产区外</span><span><i class="lg-town"></i>城镇</span><span><i class="lg-dot"></i>酒庄 / 酒商</span><span><i class="lg-dot br"></i>有品牌资料</span></div></div>`;
  }
  const attrib = () => `<details class="card sp-sec xm-src"><summary><h3>地图与数据来源</h3><span class="faint">›</span></summary><div class="sp-body small">
    ${C.sources.attrib.map(t => `<p class="faint" style="margin:0 0 6px">${esc(t)}</p>`).join('')}</div></details>`;
  const houseRow = h => {
    const pf = h.pf || {};
    const sub = [CRU[h.cru] ? CRU[h.cru].zh : '', pf.kind ? KIND[pf.kind] : '', pf.founded ? pf.founded[0] + ' 年' : '', pf.owner ? pf.owner[0] : '', h.brands.length ? '品牌：' + h.brands.join('、') : ''].filter(Boolean).join(' · ');
    return `<a class="ing-item xd-row" href="#/x/cognac/d/${h.id}">${h.ph ? `<img class="xd-t" src="${esc(h.ph.t)}" alt="" loading="lazy" decoding="async">` : '<i class="xd-t"></i>'}<span class="grow"><b>${esc(h.name)}</b><br><span class="faint">${esc(sub)}</span></span><span class="faint" style="flex:none">›</span></a>`;
  };

  // ---------------------------------------------------------------- 全图
  route(/^\/x\/cognac$/, () => {
    mountMap(C.bb, .02);
    const cnt = k => H.filter(h => h.cru === k).length;
    const fine = (R.crus || {}).fine;
    return page('干邑地图', 'map', [['干邑产区', '']], mapSvg() + `
      <p class="faint xm-hint">点地图上的产区放大。六个产区（cru）的边界取自法国国家原产地与质量管理局（INAO）公布的官方划定。</p>
      <div class="card" style="padding:4px 14px">${ORDER.map(k => `<a class="ing-item" href="#/x/cognac/r/${k}"><span><i class="xm-sw" style="background:${CRU[k].color}"></i><b>${CRU[k].zh}</b> <span class="faint">${CRU[k].en}</span><br><span class="faint">${C.km2[k].toLocaleString()} km² · 本页收录酒庄 ${cnt(k)} 家</span></span><span class="faint">›</span></a>`).join('')}</div>
      <div class="card"><h3>法定产区总面积</h3><p class="story" style="margin:0">“Cognac / Eau-de-vie de Cognac / Eau-de-vie des Charentes”法定产区共 ${C.km2.aoc.toLocaleString()} km²，横跨夏朗德省、滨海夏朗德省，以及多尔多涅省、德塞夫勒省的少数市镇。六个产区像同心圆一样围着科涅克镇南边的大香槟区。</p>
      ${fine ? `<p class="faint small" style="margin:8px 0 0"><b>Fine Champagne</b>　${esc(fine.zh)}${ref(fine.ref)}</p>` : ''}</div>
      <div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">收录的酒庄与酒商 <span class="faint">${H.length}</span></h3>${H.slice().sort(byName).map(houseRow).join('')}
        <p class="faint small">名单取自干邑行业管理局（BNIC）官网“Explore Cognac”中对外开放参观的酒庄，加上本应用品牌库里的干邑品牌；不是全部生产者。</p></div>
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 产区
  route(/^\/x\/cognac\/r\/(\w+)$/, ([k]) => {
    const c = CRU[k]; if (!c) return page('产区', 'map', [['干邑产区', '#/x/cognac'], ['未找到', '']], '<div class="empty">没有这个产区</div>');
    const here = H.filter(h => h.cru === k).sort(byName);
    const rule = (R.crus || {})[k];
    const regText = (s.regions || []).find(r => r.en && (r.en.includes(c.en.split(' /')[0]) || r.name === c.en));
    mountMap(C.bbs[k], k === 'grande' || k === 'borderies' ? .35 : .08, 300);
    return page(c.zh + ' ' + c.en, 'map', [['干邑产区', '#/x/cognac'], [c.zh, '']], mapSvg({ cru: k }) + `
      <div class="card"><div class="chips" style="margin:-2px 0 8px"><span class="tag gold">补充地理名称</span><span class="tag">${C.km2[k].toLocaleString()} km²</span><span class="tag">占法定产区 ${(C.km2[k] / C.km2.aoc * 100).toFixed(1)}%</span></div>
      ${regText ? `<p class="story" style="margin:0 0 8px">${esc(regText.text || '')}</p>` : ''}
      ${rule ? `<p class="faint" style="margin:0">${esc(rule.zh)}${ref(rule.ref)}</p>` : ''}</div>
      ${here.length ? `<div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">位于这一产区的酒庄 <span class="faint">${here.length}</span></h3>${here.map(houseRow).join('')}
        <p class="faint small">按酒庄地址所在位置归属；酒庄用的葡萄或原酒可以来自其他产区，见各酒庄页。</p></div>` : '<div class="card"><p class="faint" style="margin:0">本页收录的酒庄中，没有地址在这一产区的。</p></div>'}
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 市区
  route(/^\/x\/cognac\/t\/(\w+)$/, ([k]) => {
    const t = TW[k]; if (!t) return page('市区', 'map', [['干邑产区', '#/x/cognac'], ['未找到', '']], '<div class="empty">没有这个市区</div>');
    const hs = t.ids.map(id => HI[id]);
    const xs = hs.map(h => h.x), ys = hs.map(h => h.y);
    mountMap([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], .12, 16);
    const crus = [...new Set(hs.map(h => h.cru))].filter(Boolean);
    return page(t.zh + ' ' + t.en, 'map', [['干邑产区', '#/x/cognac'], ...crus.slice(0, 1).map(c => [CRU[c].zh, '#/x/cognac/r/' + c]), [t.zh + '市区', '']], mapSvg({ town: k }) + `
      <div class="card"><p class="faint" style="margin:0">${esc(t.zh)}（${esc(t.en)}）市政厅 2.5 km 内收录的酒庄与酒商，地址都在${crus.map(c => CRU[c].zh).join('、')}。</p></div>
      <div class="card" style="padding:4px 14px">${hs.sort(byName).map(houseRow).join('')}</div>
      ${attrib()}`);
  }, 'spirits');

  // ---------------------------------------------------------------- 酒庄
  route(/^\/x\/cognac\/d\/([\w-]+)$/, ([id]) => {
    const h = HI[id]; if (!h) return page('酒庄', 'map', [['干邑产区', '#/x/cognac'], ['未找到', '']], '<div class="empty">没有这家酒庄</div>');
    const c = CRU[h.cru];
    const cr = [['干邑产区', '#/x/cognac']];
    if (c) cr.push([c.zh, '#/x/cognac/r/' + h.cru]);
    const tw = Object.keys(TW).find(k => TW[k].ids.includes(h.id) && TW[k].ids.length >= 3);
    if (tw) cr.push([TW[tw].zh + '市区', '#/x/cognac/t/' + tw]);
    cr.push([h.name, '']);
    if (h.x != null) mountMap([h.x - 90, h.y - 110, h.x + 90, h.y + 110], 0, 0);
    const pf = h.pf || {};
    const sup = i => i == null || !pf.src ? '' : `<a class="xd-ref" href="${esc(pf.src[i])}" target="_blank" rel="noopener noreferrer">[${i + 1}]</a>`;
    const brs = h.brands.map(en => [brandIdx(en), BR[brandIdx(en)]]).filter(([i, b]) => b);
    const rows = (c ? `<dt>地址所在产区</dt><dd>${esc(c.zh)} ${esc(c.en)}</dd>` : '') +
      (pf.kind ? `<dt>类型</dt><dd>${esc(KIND[pf.kind] || pf.kind)}</dd>` : '') +
      (pf.founded ? `<dt>创立</dt><dd>${pf.founded[0]} 年${sup(pf.founded[1])}</dd>` : '') +
      (pf.owner ? `<dt>所属</dt><dd>${esc(pf.owner[0])}${sup(pf.owner[1])}</dd>` : '') +
      (pf.status && pf.status[0] !== 'operating' ? `<dt>状态</dt><dd>${pf.status[0] === 'closed' ? '已停业' : esc(pf.status[0])}${sup(pf.status[1])}</dd>` : '') +
      (pf.vha ? `<dt>自有葡萄园</dt><dd>${pf.vha[0].toLocaleString()} 公顷${sup(pf.vha[1])}</dd>` : '') +
      (pf.crus ? `<dt>葡萄 / 原酒产区</dt><dd>${pf.crus[0].map(k => CRU[k] ? `<a href="#/x/cognac/r/${k}">${CRU[k].zh}</a>` : esc(k)).join('、')}${sup(pf.crus[1])}</dd>` : '') +
      (pf.stills ? `<dt>蒸馏器</dt><dd>夏朗德壶式蒸馏器 ${pf.stills[0]} 台${sup(pf.stills[1])}</dd>` : '') +
      (pf.visitor ? `<dt>参观</dt><dd>${pf.visitor[0] ? '可参观' : '不对外开放'}${sup(pf.visitor[1])}</dd>` : '') +
      (h.addr ? `<dt>地址</dt><dd class="small">${esc(h.addr)}</dd>` : '') +
      (h.x != null ? `<dt>位置</dt><dd class="small faint">按地址经法国国家地址库换算，精确到${{ housenumber: '门牌', street: '街道 / 地块', locality: '地块', municipality: '市镇（地图点为市镇中心）' }[h.prec] || '门牌'}</dd>` : '<dt>位置</dt><dd class="small faint">暂未找到官方公布的地址</dd>');
    return page(h.name, 'map', cr, (h.x != null ? mapSvg({ house: id }) : '') + `
      ${h.ph ? `<figure class="xd-ph"><img src="${esc(h.ph.f)}" alt="${esc(h.name)}" width="${h.ph.w}" height="${h.ph.h}" decoding="async"><figcaption class="ph-credit">${photoCredit ? photoCredit(h.ph, 0, 1) : ''}</figcaption></figure>` : ''}
      <div class="card"><h3>${esc(h.name)}</h3>
        <dl class="kv">${rows}</dl>
        ${pf.zh ? `<p class="story" style="margin:10px 0 0">${esc(pf.zh)} ${(pf.zs || []).map(sup).join('')}</p>` : ''}
        ${pf.range && !brs.length ? `<div class="fgroup"><h4>酒款${sup(pf.range[1])}</h4><div class="chips">${pf.range[0].map(p => `<span class="chip sm">${esc(p)}</span>`).join('')}</div></div>` : ''}
        ${pf.src ? `<details class="xd-srcs"><summary class="faint small">资料来源 ${pf.src.length}</summary>${pf.src.map((u, i) => `<div class="small" style="word-break:break-all">[${i + 1}] <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\//, '').slice(0, 80))}</a></div>`).join('')}</details>` : ''}
        <div class="chips" style="margin-top:10px">${pf.web ? `<a class="chip sm" href="${esc(pf.web)}" target="_blank" rel="noopener noreferrer">官网 ›</a>` : ''}${(h.bnic || []).slice(0, 1).map(u => `<a class="chip sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">BNIC 参观介绍 ›</a>`).join('')}</div></div>
      ${brs.map(([i, b]) => `<div class="card"><h3>${esc(b.zh || b.en)} <span class="faint">${esc(b.en)}</span></h3>
        <p class="faint small" style="margin:-4px 0 8px">${esc([b.style, b.owner, b.founded && b.founded + ' 年创立'].filter(Boolean).join(' · '))}</p>
        ${(b.products || []).length ? `<div class="fgroup"><h4>酒款</h4><div class="chips">${b.products.map(p => `<span class="chip sm">${esc(p)}</span>`).join('')}</div></div>` : ''}
        ${b.profile ? `<p class="small" style="margin:8px 0 0"><b style="color:var(--gold2)">风味</b>　${esc(b.profile)}</p>` : ''}
        <button class="btn sm" style="margin-top:10px" data-act="xc-brand" data-k="${i}">品牌故事与参考资料 ›</button></div>`).join('')}
      ${attrib()}`);
  }, 'spirits');
  act['xc-brand'] = b => brandSheet(s, +b.dataset.k);

  // ---------------------------------------------------------------- 酒龄标识
  route(/^\/x\/cognac\/age$/, () => {
    const ages = R.ages || [];
    const max = Math.max(...ages.map(a => a.compte || 0), 14);
    // 按酒款名里的标识归类（只认名称里写明的）
    const prods = ages.map(a => {
      const out = [];
      BR.forEach((b, i) => { if (b.style !== '干邑') return; (b.products || []).forEach(p => { if (a.kw && a.kw.some(k => new RegExp(k, 'i').test(p))) out.push([i, b, p]); }); });
      return out;
    });
    return page('酒龄标识', 'age', [['酒龄标识', '']], `
      <div class="card"><h3>compte：按年份计的“酒龄账户”</h3><p class="story" style="margin:0">${esc((R.comptes || {}).zh || '')}${ref((R.comptes || {}).ref)}</p></div>
      <div class="card"><h3>各标识的最低酒龄</h3><p class="faint small" style="margin:0 0 10px">条长 = 调配中最年轻那批原酒至少在橡木桶里陈酿的年数。</p>
        <div class="xa-bars">${ages.map((a, j) => `<div class="xa-row"><div class="xa-l"><b>${esc(a.m)}</b>${a.alt ? `<span class="faint small"> ${esc(a.alt)}</span>` : ''}</div><div class="xa-bar"><i style="width:${(a.compte / max * 100).toFixed(1)}%"></i><span>${a.compte} 年</span></div>${a.note ? `<p class="faint small xa-n">${esc(a.note)}${ref(a.ref)}</p>` : ''}${prods[j].length ? `<div class="chips xa-p">${prods[j].map(([i, b, p]) => `<button class="chip sm" data-act="xc-brand" data-k="${i}">${esc(p)}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>
        <p class="faint small" style="margin:10px 0 0">下方酒款按名称里写明的标识归类，来自本应用的干邑品牌资料。</p></div>`);
  }, 'spirits');

  // ---------------------------------------------------------------- 酿造规定
  route(/^\/x\/cognac\/law$/, () => page('酿造规定', 'law', [['酿造规定', '']], `
      <p class="faint xm-hint">摘自干邑法定产区技术规范（cahier des charges）及 BNIC 官方说明。</p>
      ${(R.items || []).map(it => `<div class="card"><h3>${esc(it.h)}</h3><p class="story" style="margin:0">${esc(it.zh)}${ref(it.ref)}</p></div>`).join('')}
      ${(R.src || []).length ? `<div class="card"><h3>原文</h3>${R.src.map(u => `<div class="small" style="word-break:break-all"><a href="${esc(u[0])}" target="_blank" rel="noopener noreferrer">${esc(u[1] || u[0])}</a></div>`).join('')}</div>` : ''}`), 'spirits');
};
