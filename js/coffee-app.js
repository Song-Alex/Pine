/* Pine © 2026 Song-Alex. All rights reserved. 未经许可不得复制、修改、转载或商用。详见 LICENSE。 */
/* Pine Coffee 板块：冲煮、饮品、豆子、百科与实用工具（数据来自 js/coffee.js） */
window.PINE_COFFEE_INIT = api => {
  'use strict';
  const { route, ic, esc, $, $$, sheet, closeSheet, toast, store, save, topbar, after, go, act, fmt, uniq, render, grad } = api;
  const C = window.PINE_COFFEE || { articles: [], glossary: [], sources: {}, layers: [] };
  const B = C.brew || {};
  const METHODS = B.methods || [];
  const DRINKS = (Array.isArray(C.drinks) ? C.drinks : []).filter(d => d && d.id && d.id !== '_method');
  const BE = C.beans || {};
  const K = C.knowledge || {};
  const ART = Object.fromEntries((C.articles || []).map(a => [a.no, a]));
  store.coffee = Object.assign({ beans: [], brews: [], cups: [], suppliers: [], profile: {}, favs: [], caff: [], set: { voice: false, halfLife: 5, limit: 400 } }, store.coffee || {});
  const S = store.coffee;
  S.set = Object.assign({ voice: false, halfLife: 5, limit: 400 }, S.set || {});
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const today = () => new Date().toISOString().slice(0, 10);
  const days = d => d ? Math.floor((Date.now() - new Date(d + 'T00:00:00').getTime()) / 864e5) : null;
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const srcChips = src => (src || []).length ? `<p class="refs">来源编号：${src.map(c => { const s = C.sources[c]; return s && s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.name)}">${esc(c)}</a>` : `<span title="${esc(s ? s.name : '')}">${esc(c)}</span>`; }).join(' · ')}</p>` : '';
  const list = (arr, f) => (arr || []).map(f).join('');
  const toArr = v => Array.isArray(v) ? v : v ? [v] : [];
  const txt = v => typeof v === 'string' ? v : v == null ? '' : Array.isArray(v) ? v.join('、') : typeof v === 'object' ? Object.values(v).join(' ') : String(v);

  // ---------------------------------------------------------------- 首页
  const TOOLS = [
    ['plan', '手冲方案', '#/c/plan', 'drip'], ['timer', '冲煮计时', '#/c/brew?timer=1', 'clock'], ['ratio', '粉水比', '#/c/tool/ratio', 'calc'], ['ey', '萃取率', '#/c/tool/ey', 'flask'],
    ['diag', '口味诊断', '#/c/tool/diag', 'quiz'], ['caf', '咖啡因', '#/c/tool/caffeine', 'heart'], ['cup', '杯测表', '#/c/tool/cupping', 'star'],
    ['wheel', '风味轮', '#/c/tool/wheel', 'globe'], ['gloss', '术语表', '#/c/glossary', 'book'], ['cost', '单杯成本', '#/c/tool/cost', 'cart'],
  ];
  route(/^\/c$/, () => {
    const hr = new Date().getHours();
    const greet = hr < 6 ? '夜深了，来杯低咖啡因的？' : hr < 11 ? '早上好，今天的第一杯' : hr < 15 ? '午后，适合一杯手冲' : hr < 18 ? '下午好，注意咖啡因别太晚' : '晚上好，可以考虑低因或不喝';
    const mg = caffeineNow().today;
    const last = S.brews[0];
    const fresh = S.beans.filter(b => !b.done).slice(0, 4);
    const pick = METHODS.length ? METHODS[(new Date().getDate()) % METHODS.length] : null;
    return `<div class="hello"><div class="logo">${coffeeLogo()}<h1 class="serif">Pine Coffee</h1><a class="mode-switch" href="#/home">${ic('swapmode')}Cocktail</a></div><p>${greet}</p></div>
      <div class="row"><a class="search grow" href="#/c/wiki?focus=1">${ic('find')}<input placeholder="搜冲煮法、饮品、产区、术语…" readonly tabindex="-1"></a>${window.PINE_ASSIST_INIT && window.MiniSearch ? `<button class="icon-btn" data-act="assist" title="问 Pine">${ic('spark')}</button>` : ''}<button class="icon-btn" data-act="c-scan" title="识图">${ic('camera')}</button></div>
      <div class="gap"></div>
      <div class="c-hero">
        ${last ? `<div class="lbl">上一杯</div><h2 class="serif">${esc(methodName(last.method))}</h2><div class="meta">${esc(last.beanName || '')} · ${fmt(last.dose || 0)}g : ${fmt(last.water || 0)}g · ${esc(last.date || '')}</div>
          <div class="row" style="margin-top:12px"><a class="btn sm" href="#/c/brew/${esc(last.method)}?dose=${last.dose || ''}&ratio=${last.ratio || ''}">${ic('play')}再冲一次</a><a class="btn sm" href="#/c/logs">冲煮日志</a></div>`
        : pick ? `<div class="lbl">今天试试</div><h2 class="serif">${esc(pick.zh)}</h2><div class="meta">${esc(pick.summary || pick.principle || '')}</div>
          <div class="row" style="margin-top:12px"><a class="btn sm" href="#/c/brew/${esc(pick.id)}">${ic('play')}看配方</a></div>` : '<h2>冲煮资料加载中</h2>'}
      </div>
      <div class="sec-title"><h2>工具</h2></div>
      <div class="c-tools">${TOOLS.map(([k, l, h, i]) => `<a href="${h}">${ic(i)}<span>${l}</span></a>`).join('')}</div>
      <a class="card bar-cta" href="#/c/tool/caffeine" style="color:inherit;margin-top:12px"><div class="num">${Math.round(mg)}</div><div class="grow"><b>今天的咖啡因 mg</b><div class="faint">${mg ? `建议上限 ${S.set.limit}mg（健康成人）` : '记录每杯，看睡前还剩多少'}</div></div><span class="muted">›</span></a>
      ${fresh.length ? `<div class="sec-title"><h2>我的豆子</h2><a href="#/c/mybeans">管理 ›</a></div><div class="list">${fresh.map(beanCard).join('')}</div>`
        : `<div class="sec-title"><h2>我的豆子</h2></div><button class="card" data-act="c-scanbag" style="color:inherit;display:block;width:100%;text-align:left"><b>${ic('camera')} 拍豆袋登记你的豆子</b><div class="faint">自动识别产区、处理法、烘焙日期，算养豆窗口，冲煮时一键带入</div></button>`}
      <div class="sec-title"><h2>知识地图</h2><a href="#/c/wiki">全部 ›</a></div>
      <div class="chips scroll">${(C.layers || []).map(l => `<a class="chip" href="#/c/wiki#${encodeURIComponent(l.name)}">${esc(l.name)}</a>`).join('')}</div>
      <div class="sec-title"><h2>一页速查</h2></div>
      <a class="card" href="#/c/read/00" style="color:inherit;display:block"><b>冲煮参数、风味诊断、烘焙匹配、健康那条线</b><div class="faint">最常用的数字都在一页</div></a>
      <p class="faint" style="text-align:center;margin-top:20px">${(C.articles || []).length} 篇专题 · ${METHODS.length} 种冲煮法 · ${DRINKS.length} 款饮品 · ${(BE.origins || []).length} 个产区</p>`;
  }, 'c-home');
  function coffeeLogo() { return `<svg viewBox="0 0 64 64"><path d="M10 26h38v10a17 17 0 0 1-17 17h-4A17 17 0 0 1 10 36z" fill="#c8935a"/><path d="M48 30h4a7 7 0 0 1 0 14h-6" fill="none" stroke="#c8935a" stroke-width="4"/><path d="M24 8c-4 5 4 7 0 13M33 6c-4 5 4 7 0 13" fill="none" stroke="#ecc18c" stroke-width="3" stroke-linecap="round"/></svg>`; }

  // ---------------------------------------------------------------- 冲煮法
  const methodName = id => (METHODS.find(m => m.id === id) || {}).zh || id || '自定义';
  route(/^\/c\/brew$/, (_, q) => {
    const cats = uniq(METHODS.map(m => m.cat || '其他'));
    if (q.timer) after(() => toast('选一种冲煮法，进入后点“开始冲煮”'));
    return topbar('冲煮', false) + `<p class="muted" style="margin-top:-6px">${METHODS.length} 种冲煮法：标准配方、分段步骤、计时器，冲完一键记录。</p>
      ${window.PINE_BREWPLAN ? `<a class="card bar-cta" href="#/c/plan" style="color:inherit;margin-bottom:10px"><div class="num">${ic('drip')}</div><div class="grow"><b>手冲方案（热饮 / 冰饮）</b><div class="faint">选豆子、研磨、粉水比、冰、分段注水，实时估算浓度和风味走向</div></div><span class="muted">›</span></a>` : ''}
      <div class="row wrap" style="margin-bottom:6px"><a class="btn sm" href="#/c/tool/ratio">${ic('calc')}粉水比</a><a class="btn sm" href="#/c/tool/ey">${ic('flask')}萃取率</a><a class="btn sm" href="#/c/tool/diag">${ic('quiz')}口味诊断</a><a class="btn sm" href="#/c/espresso">意式调试</a></div>
      ${cats.map(c => `<div class="sec-title"><h2>${esc(c)}</h2></div><div class="list">${METHODS.filter(m => (m.cat || '其他') === c).map(m => { const p = m.params || {}; return `<a class="rc" href="#/c/brew/${esc(m.id)}">
        <div class="sw c-sw">${ic(m.cat === '压力' ? 'flask' : m.cat === '浸泡' ? 'cup' : 'drip')}</div>
        <div class="grow"><div class="t"><b>${esc(m.zh)}</b><i>${esc(m.en || '')}</i></div><div class="ings">${esc([p.ratio, p.tempMin && `${p.tempMin}${p.tempMax ? '–' + p.tempMax : ''}℃`, p.grind].filter(Boolean).join(' · '))}</div></div>
        <div class="abv"><b>${p.timeSec ? fmtSec(toArr(p.timeSec)[0]) : ''}</b><span>${p.timeSec && toArr(p.timeSec)[1] ? '~' + fmtSec(toArr(p.timeSec)[1]) : ''}</span></div></a>`; }).join('')}</div>`).join('')}
      ${(B.scenes || []).length ? `<div class="sec-title"><h2>按场景选</h2></div><div class="card">${list(B.scenes, s => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none">${esc(s.scene)}</b><span class="muted small" style="text-align:right">${esc(toArr(s.methods).join('、'))}${s.why ? `<br>${esc(s.why)}` : ''}</span></div>`)}</div>` : ''}
      ${(B.gear || []).length ? `<a class="card" href="#/c/gear" style="display:block;color:inherit;margin-top:12px"><b>器具图谱与选购</b><div class="faint">磨豆机、滤杯、意式机、秤、水壶…</div></a>` : ''}`;
  }, 'c-brew');
  const fmtSec = s => { s = Math.round(+s || 0); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function baseOf(m) {
    const p = m.params || {};
    const dose = num(p.dose) || 20;
    let ratio = num(p.ratioMin) && num(p.ratioMax) ? (num(p.ratioMin) + num(p.ratioMax)) / 2 : null;
    if (!ratio && p.ratio) { const r = String(p.ratio).match(/1\s*[:：]\s*([\d.]+)/); if (r) ratio = +r[1]; }
    const water = num(p.water) || (ratio ? dose * ratio : dose * 15);
    if (num(p.water) || !ratio) ratio = water / dose;   // 原配方给了水量时以它为准，打开时步骤与原文一致
    return { dose, water, ratio: Math.round(ratio * 10) / 10 };
  }
  let BREW = null;
  route(/^\/c\/brew\/([\w-]+)$/, ([id], q) => {
    const m = METHODS.find(x => x.id === id);
    if (!m) return topbar('冲煮法') + '<div class="empty">没有这种冲煮法</div>';
    const b = baseOf(m);
    BREW = { id, dose: num(q.dose) || b.dose, ratio: num(q.ratio) || b.ratio, base: b, beanId: q.bean || '' };
    const p = m.params || {};
    after(drawBrewCalc);
    return topbar(esc(m.zh)) + `<p class="muted" style="margin-top:-6px">${esc(m.en || '')}${m.cat ? ' · ' + esc(m.cat) : ''}</p>
      ${m.summary ? `<div class="card"><p class="story" style="margin:0">${esc(m.summary)}</p>${m.principle ? `<p class="faint" style="margin:8px 0 0">原理：${esc(m.principle)}</p>` : ''}</div>` : ''}
      <div class="stats">${[['粉水比', p.ratio || `1:${b.ratio}`], ['水温', p.tempMin ? `${p.tempMin}${p.tempMax ? '–' + p.tempMax : ''}℃` : p.temp || '—'], ['研磨', p.grind || '—'], ['时间', p.timeSec ? toArr(p.timeSec).map(fmtSec).join('–') : p.time || '—']].map(([l, v]) => `<div class="stat"><b>${esc(String(v))}</b><span>${l}</span></div>`).join('')}</div>
      <div class="card"><h3>按你的量换算</h3>
        <div class="row" style="gap:10px"><label class="grow">粉量 g<input class="txt" id="bDose" inputmode="decimal" data-step="0.5" data-min="1" value="${BREW.dose}"></label><label class="grow">粉水比 1:<input class="txt" id="bRatio" inputmode="decimal" value="${BREW.ratio}"></label></div>
        <input type="range" id="bRatioR" min="2" max="20" step="0.5" value="${BREW.ratio}" style="width:100%;accent-color:var(--gold);margin-top:10px">
        <p class="small" id="bOut" style="margin:6px 0 0"></p>
        ${S.beans.filter(x => !x.done).length ? `<label class="small faint" style="display:block;margin-top:8px">用哪支豆子<select class="txt" id="bBean"><option value="">（不指定）</option>${S.beans.filter(x => !x.done).map(x => `<option value="${x.id}" ${BREW.beanId === x.id ? 'selected' : ''}>${esc(x.name)}${x.roast ? `（烘焙第 ${days(x.roast)} 天）` : ''}</option>`).join('')}</select></label>` : ''}</div>
      <div class="card"><h3>步骤</h3><ol class="steps" id="bSteps"></ol>
        <div class="row" style="margin-top:10px"><button class="btn primary grow" data-act="c-timer">${ic('play')}开始冲煮</button><button class="btn" data-act="c-log" data-method="${esc(id)}">${ic('edit')}记录</button></div></div>
      ${(m.tips || []).length ? `<div class="card"><h3>要点</h3>${list(m.tips, t => `<p class="story" style="margin:0 0 6px">· ${esc(txt(t))}</p>`)}</div>` : ''}
      ${(m.pitfalls || []).length ? `<div class="card"><h3>常见坑</h3>${list(m.pitfalls, t => `<p class="story" style="margin:0 0 6px;color:var(--warn)">· ${esc(txt(t))}</p>`)}</div>` : ''}
      ${m.conflict ? `<div class="card"><h3>资料中的不同说法</h3>${toArr(m.conflict).map(c => `<p class="story small" style="margin:0 0 6px;color:var(--warn)">· ${esc(txt(c))}</p>`).join('')}</div>` : ''}
      ${p.tempNote ? `<p class="small faint">水温：${esc(p.tempNote)}</p>` : ''}
      ${(m.gear || []).length ? `<div class="card"><h3>需要的器具</h3><div class="chips">${list(m.gear, g => `<span class="chip sm">${esc(txt(g))}</span>`)}</div></div>` : ''}
      ${srcChips(m.src)}
      <a class="card" href="#/c/read/11" style="display:block;color:inherit"><b>阅读全文：冲煮方法大全</b><div class="faint">原理、配方与坑的完整说明</div></a>`;
  }, 'c-brew');
  function scaledSteps(m) {
    const k = (BREW.dose * BREW.ratio) / (BREW.base.water || 1);
    // 步骤文字里的克数也按同一比例换算（粉水比不变时，粉量与水量同比缩放）
    const sc = t => Math.abs(k - 1) < 0.01 || !t ? t : String(t).replace(/(\d+(?:\.\d+)?)\s*g\b/g, (_, n) => `${Math.round(n * k)}g`);
    return toArr(m.steps).map(s => typeof s === 'string' ? { do: s } : s).map(s => Object.assign({}, s, { do: sc(s.do) }, s.pourTo != null ? { pourTo: Math.round(s.pourTo * k) } : {}));
  }
  function drawBrewCalc() {
    const m = METHODS.find(x => x.id === BREW.id); if (!m || !$('#bOut')) return;
    const d = $('#bDose'), r = $('#bRatio'), rr = $('#bRatioR');
    const upd = () => {
      const water = BREW.dose * BREW.ratio;
      $('#bOut').innerHTML = `总水量 <b style="color:var(--gold2)">${Math.round(water)} g</b>${m.cat === '压力' && BREW.ratio < 4 ? `（液重目标约 ${Math.round(water)} g）` : ''}`;
      $('#bSteps').innerHTML = scaledSteps(m).map(s => `<li>${s.t != null ? `<b class="faint">${fmtSec(s.t)}</b> ` : ''}${esc(s.do || '')}${s.pourTo != null ? ` <span class="tag gold">累计 ${s.pourTo} g</span>` : ''}${s.note ? `<br><span class="faint">${esc(s.note)}</span>` : ''}</li>`).join('') || '<li>原文未给出分段步骤，按上方参数操作。</li>';
    };
    d.oninput = () => { BREW.dose = num(d.value) || 0; upd(); };
    r.oninput = () => { BREW.ratio = num(r.value) || 0; rr.value = BREW.ratio; upd(); };
    rr.oninput = () => { BREW.ratio = +rr.value; r.value = BREW.ratio; upd(); };
    const bb = $('#bBean'); if (bb) bb.onchange = () => { BREW.beanId = bb.value; };
    upd();
  }

  // ---------------------------------------------------------------- 计时器
  let wake = null, tick = null;
  function speak(t) { if (!S.set.voice || !window.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { } }
  act('c-timer', () => {
    const m = METHODS.find(x => x.id === BREW.id); if (!m) return;
    // 资料里大部分分段没有开始秒数：带 t 的段落到点自动切换，其余用“下一段”手动推进
    startTimer({ title: m.zh, steps: scaledSteps(m), timeSec: toArr((m.params || {}).timeSec).map(Number).filter(Boolean),
      onDone: secs => logSheet({ method: BREW.id, dose: BREW.dose, water: Math.round(BREW.dose * BREW.ratio), ratio: BREW.ratio, time: secs, beanId: BREW.beanId }) });
  });
  // 通用冲煮计时：steps = [{ t 开始秒数（可省）, do 文字, pourTo 累计水量 g, note }]；手冲方案（js/brewplan.js）也用它
  function startTimer({ title, steps, timeSec = [], onDone }) {
    const m = { zh: title };
    const tsec = timeSec;
    const total = Math.max(...steps.filter(s => s.t != null).map(s => s.t + 30), ...tsec, 60);
    const el = document.createElement('div'); el.className = 'stepmode c-timer';
    document.body.appendChild(el);
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => wake = w).catch(() => { }); } catch (e) { }
    let t0 = null, elapsed = 0, running = false, lastIdx = -1, idx = -1;
    const cur = () => elapsed + (running ? (Date.now() - t0) / 1000 : 0);
    const draw = () => {
      const t = cur();
      if (running) { if (idx < 0 && steps.length) idx = 0; while (steps[idx + 1] && steps[idx + 1].t != null && t >= steps[idx + 1].t) idx++; }
      const nx = steps[idx + 1];
      if (idx !== lastIdx && idx >= 0 && running) { lastIdx = idx; try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) { } speak((steps[idx].do || '') + (steps[idx].pourTo != null ? `，注水到 ${steps[idx].pourTo} 克` : '')); }
      el.innerHTML = `<div class="top"><button class="back" data-x="close">${ic('close')}</button><b>${esc(m.zh)}</b><button class="btn sm" data-x="voice">${S.set.voice ? '🔊 语音开' : '🔈 语音关'}</button></div>
        <div class="progress"><i style="width:${Math.min(100, t / total * 100)}%"></i></div>
        <div class="body"><div class="timer big">${fmtSec(t)}</div>
          <div class="n">${idx >= 0 ? `第 ${idx + 1}/${steps.length} 段` : steps.length ? '准备' : ''}</div>
          <h2>${esc(idx >= 0 ? steps[idx].do || '' : steps.length ? '准备好后点开始，第一段从 0:00 开始' : '这种冲煮法没有分段，按总时间计时')}</h2>
          ${idx >= 0 && steps[idx].pourTo != null ? `<div class="pour">注水到 <b>${steps[idx].pourTo}</b> g</div>` : ''}
          ${nx ? `<div class="sub">下一段${nx.t != null ? ` ${fmtSec(nx.t)}（还有 ${Math.max(0, Math.ceil(nx.t - t))} 秒）` : '（完成当前段后点“下一段”）'}：${esc(nx.do || '')}${nx.pourTo != null ? ` → ${nx.pourTo} g` : ''}</div>` : tsec.length ? `<div class="sub">参考总时间 ${tsec.map(fmtSec).join('–')}</div>` : ''}</div>
        ${nx && running ? `<button class="btn block" data-x="next" style="margin-bottom:10px">下一段 ›</button>` : ''}
        <div class="ctrl"><button class="btn" data-x="reset">重置</button><button class="btn primary" data-x="go">${running ? '暂停' : t > 0 ? '继续' : '开始'}</button><button class="btn" data-x="done">完成</button></div>`;
    };
    const stop = () => { clearInterval(tick); tick = null; try { wake && wake.release(); } catch (e) { } wake = null; try { speechSynthesis.cancel(); } catch (e) { } };
    el._close = () => { stop(); el.remove(); };   // 切换页面时由 app.js 的 hashchange 调用
    el.onclick = e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      const x = b.dataset.x;
      if (x === 'close') { stop(); el.remove(); }
      if (x === 'voice') { S.set.voice = !S.set.voice; save(); draw(); }
      if (x === 'go') { if (running) { elapsed = cur(); running = false; clearInterval(tick); } else { t0 = Date.now(); running = true; tick = setInterval(draw, 250); } draw(); }
      if (x === 'reset') { running = false; elapsed = 0; lastIdx = -1; idx = -1; clearInterval(tick); draw(); }
      if (x === 'next' && idx < steps.length - 1) { idx++; draw(); }
      if (x === 'done') { const secs = Math.round(cur()); stop(); el.remove(); onDone && onDone(secs); }
    };
    draw();
  }

  // ---------------------------------------------------------------- 冲煮日志
  // 反馈的五项口感：键、名称、1 分含义、5 分含义
  const TASTE_K = [['acid', '酸质', '弱', '强'], ['sweet', '甜感', '弱', '强'], ['bitter', '苦涩', '无', '重'], ['body', '醇厚', '薄', '厚'], ['strength', '浓淡', '淡', '浓']];
  act('c-log', el => logSheet({ method: el.dataset.method || (BREW && BREW.id), dose: BREW && BREW.dose, water: BREW && Math.round(BREW.dose * BREW.ratio), ratio: BREW && BREW.ratio, beanId: BREW && BREW.beanId }));
  function logSheet(v, editId) {
    const ex = editId ? S.brews.find(x => x.id === editId) : null;
    v = Object.assign({ date: today(), rating: 0 }, v || {}, ex || {});
    const beans = S.beans;
    const s = sheet(`<h3>${ex ? '编辑' : '记录这一杯'}</h3>
      <div class="lgrid">
        <label>冲煮法<select class="txt" name="method">${METHODS.map(m => `<option value="${m.id}" ${m.id === v.method ? 'selected' : ''}>${esc(m.zh)}</option>`).join('')}<option value="custom" ${v.method === 'custom' ? 'selected' : ''}>其他</option></select></label>
        <label>日期<input class="txt" type="date" name="date" value="${esc(v.date)}"></label>
        <label class="span2">豆子<select class="txt" name="beanId"><option value="">（不指定）</option>${beans.map(b => `<option value="${b.id}" ${b.id === v.beanId ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>
        <label>粉量 g<input class="txt" name="dose" inputmode="decimal" data-step="0.5" data-min="0" data-start="15" value="${v.dose ?? ''}"></label>
        <label>水量/液重 g<input class="txt" name="water" inputmode="decimal" data-step="5" data-min="0" data-start="240" value="${v.water ?? ''}"></label>
        <label>研磨<input class="txt" name="grind" value="${esc(v.grind || '')}" placeholder="刻度或描述"></label>
        <label>水温 ℃<input class="txt" name="temp" inputmode="decimal" data-step="1" data-min="0" data-max="100" data-start="92" value="${v.temp ?? ''}"></label>
        <label>时间 秒<input class="txt" name="time" inputmode="decimal" data-step="5" data-min="0" data-start="150" value="${v.time ?? ''}"></label>
        <label>TDS %<input class="txt" name="tds" inputmode="decimal" value="${v.tds ?? ''}"></label>
        <label class="span2">风味<input class="txt" name="flavor" value="${esc(v.flavor || '')}" placeholder="如 柑橘、红茶、焦糖（可用风味轮挑）"></label>
        <label class="span2">下次调整<input class="txt" name="next" value="${esc(v.next || '')}" placeholder="如 研磨细一格"></label>
      </div>
      <div class="fgroup" style="margin-top:10px"><h4>这一杯的反馈 <small>用来校准你的研磨刻度、积累自己的数据</small></h4>
        ${v.plan ? `<p class="small faint" style="margin:0 0 6px">${esc(v.plan.summary || '')}</p>` : ''}
        <div class="row wrap" style="gap:6px;margin-bottom:6px"><span class="small" style="min-width:44px">流速</span>${[['fast', '偏快'], ['ok', '正常'], ['slow', '偏慢']].map(([k, l]) => `<button type="button" class="chip sm ${v.flow === k ? 'on' : ''}" data-flow="${k}">${l}</button>`).join('')}</div>
        ${TASTE_K.map(([k, l, lo, hi]) => `<div class="row" style="gap:6px;margin-bottom:4px;align-items:center"><span class="small" style="min-width:44px">${l}</span><span class="faint small">${lo}</span>${[1, 2, 3, 4, 5].map(n => `<button type="button" class="chip sm ${(v.taste || {})[k] === n ? 'on' : ''}" data-tk="${k}" data-tv="${n}" style="min-width:30px;justify-content:center">${n}</button>`).join('')}<span class="faint small">${hi}</span></div>`).join('')}
      </div>
      <div class="row" style="justify-content:space-between;margin:10px 0"><div class="stars row">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" class="${n <= v.rating ? 'on' : ''}">★</button>`).join('')}</div>
        <button type="button" class="bottle-photo sm" data-lphoto>${v.photo ? `<img data-img="${v.photo}" alt="">` : ic('camera')}</button></div>
      <p class="small" id="lgEy" style="color:var(--gold2)"></p>
      <div class="sheet-foot">${ex ? `<button class="btn" data-del>${ic('trash')}</button><button class="btn" data-sharecard>${ic('image')}卡片</button>` : ''}<button class="btn primary grow" data-save>保存</button></div>`);
    let rating = v.rating, pendingPhoto = null, flow = v.flow || '';
    const taste = Object.assign({}, v.taste || {});
    V && V.img.hydrate(s);
    const f = n => s.querySelector(`[name=${n}]`);
    const ey = () => { const t = num(f('tds').value), w = num(f('water').value), d = num(f('dose').value); $('#lgEy', s).textContent = t && w && d ? `萃取率 EY ≈ ${fmt(t * w / d)}%（${f('method').value === 'espresso' || (d && w / d < 4) ? '这里的“水量”请填液重' : '手冲请填液重更准确'}）` : ''; };
    ['tds', 'water', 'dose'].forEach(n => f(n).oninput = ey); ey();
    s.addEventListener('click', async e => {
      if (e.target.closest('[data-sharecard]')) {
        const b = ex, bean = S.beans.find(x => x.id === b.beanId);
        const blob = await V.card({ title: methodName(b.method), sub: b.beanName || '', tag: b.date || '', color: '#6b4226', photo: b.photo ? await V.img.get(b.photo) : null,
          rows: [['粉量', b.dose ? b.dose + ' g' : '—'], ['水量 / 液重', b.water ? b.water + ' g' : '—'], ['粉水比', b.ratio ? '1:' + b.ratio : '—'], ['研磨', b.grind || '—'], ['水温', b.temp ? b.temp + '℃' : '—'], ['时间', b.time ? fmtSec(b.time) : '—'], ...(b.tds ? [['TDS / EY', `${b.tds}% / ${b.dose && b.water ? fmt(b.tds * b.water / b.dose) + '%' : '—'}`]] : []), ['评分', '★'.repeat(b.rating || 0) || '—']],
          lines: [b.flavor ? '风味：' + b.flavor : '', bean && bean.origin ? `${bean.origin}${bean.process ? ' · ' + bean.process : ''}` : ''].filter(Boolean), footer: 'Pine Coffee' });
        await V.shareImage(blob, `pine-brew-${b.date || 'log'}.jpg`, methodName(b.method)); return;
      }
      if (e.target.closest('[data-lphoto]')) { const file = await V.pick({}); if (file) { pendingPhoto = file; $('[data-lphoto]', s).innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`; } return; }
      const st = e.target.closest('[data-star]'); if (st) { rating = +st.dataset.star; $$('[data-star]', s).forEach(b => b.classList.toggle('on', +b.dataset.star <= rating)); }
      const fl = e.target.closest('[data-flow]'); if (fl) { flow = flow === fl.dataset.flow ? '' : fl.dataset.flow; $$('[data-flow]', s).forEach(b => b.classList.toggle('on', b.dataset.flow === flow)); }
      const tk = e.target.closest('[data-tk]'); if (tk) { const k = tk.dataset.tk, n = +tk.dataset.tv; taste[k] = taste[k] === n ? undefined : n; $$(`[data-tk="${k}"]`, s).forEach(b => b.classList.toggle('on', +b.dataset.tv === taste[k])); }
      if (e.target.closest('[data-del]')) { if (!confirm('删除这条记录？')) return; S.brews = S.brews.filter(x => x.id !== editId); save(); closeSheet(); render(); }
      if (e.target.closest('[data-save]')) {
        const o = { id: ex ? ex.id : uid(), rating, photo: ex ? ex.photo : '', flow, taste: Object.fromEntries(Object.entries(taste).filter(([, x]) => x)) };
        // 从手冲方案来的记录：带上完整方案（磨豆机、刻度、器具、冰、分段），供校准和“我的冲煮数据”使用
        if (v.plan) o.plan = v.plan;
        if (pendingPhoto) { const blob = await V.compress(pendingPhoto, 900); const pid = 'brew-' + o.id + '-' + Date.now().toString(36); await V.img.put(pid, blob); if (o.photo) V.img.del(o.photo); o.photo = pid; }
        ['method', 'date', 'beanId', 'grind', 'flavor', 'next'].forEach(n => o[n] = f(n).value.trim());
        ['dose', 'water', 'temp', 'time', 'tds'].forEach(n => o[n] = num(f(n).value));
        o.ratio = o.dose && o.water ? Math.round(o.water / o.dose * 10) / 10 : null;
        const bean = S.beans.find(b => b.id === o.beanId); o.beanName = bean ? bean.name : '';
        if (!ex && bean && o.dose && bean.left != null) bean.left = Math.max(0, Math.round((bean.left - o.dose) * 10) / 10);
        if (ex) Object.assign(ex, o); else S.brews.unshift(o);
        save(); closeSheet(); toast('已记录这一杯 · <u>记入咖啡因</u>', () => go('#/c/tool/caffeine')); render();
      }
    });
  }
  route(/^\/c\/logs$/, () => topbar('冲煮日志') + (S.brews.length ? `<p class="faint" style="margin-top:-6px">共 ${S.brews.length} 杯 · 平均 ${fmt(S.brews.filter(b => b.rating).reduce((a, b) => a + b.rating, 0) / Math.max(1, S.brews.filter(b => b.rating).length))} 星</p><div class="list">${S.brews.map(b => `<button class="rc" data-act="c-logedit" data-id="${b.id}" style="text-align:left;width:100%">
      <div class="sw c-sw">${b.photo ? `<img data-img="${b.photo}" class="sw-img" alt="">` : ic('drip')}</div><div class="grow"><div class="t"><b>${esc(methodName(b.method))}</b><i>${esc(b.date || '')}</i></div>
      <div class="ings">${esc([b.beanName, b.dose && b.water && `${fmt(b.dose)}g:${fmt(b.water)}g`, b.grind && '研磨 ' + b.grind, b.temp && b.temp + '℃', b.time && fmtSec(b.time)].filter(Boolean).join(' · '))}</div>
      ${b.flavor || b.next ? `<div class="ings">${esc([b.flavor, b.next && '下次：' + b.next].filter(Boolean).join(' · '))}</div>` : ''}</div>
      <div class="abv"><b>${'★'.repeat(b.rating || 0) || '—'}</b><span>${b.tds && b.dose && b.water ? 'EY ' + fmt(b.tds * b.water / b.dose) + '%' : ''}</span></div></button>`).join('')}</div>`
    : `<div class="empty">${ic('drip')}<p>还没有记录。冲完一杯点“记录”，或在计时器里点“完成”。</p><a class="btn primary" href="#/c/brew">去冲一杯</a></div>`), 'c-me');
  act('c-logedit', el => logSheet(null, el.dataset.id));

  // ---------------------------------------------------------------- 意式调试与器具
  route(/^\/c\/espresso$/, () => {
    const e = B.espresso || {};
    const p = e.params || {};
    const PL = { pressure: '压力', tempMin: '最低水温℃', tempMax: '最高水温℃', dose: '粉量 g', doseMax: '粉量上限 g', yield: '液重 g', yieldMax: '液重上限 g', ratio: '粉液比', timeSec: '萃取秒数', preinfusionSec: '预浸秒数', grind: '研磨', tds: 'TDS', tamp: '压粉' };
    return topbar('意式浓缩调试') + `${e.definition ? `<div class="card"><p class="story" style="margin:0">${esc(e.definition)}</p></div>` : ''}<div class="card"><h3>基础参数</h3><dl class="kv">${Object.entries(p).map(([k, v]) => `<dt>${esc(PL[k] || k)}</dt><dd>${esc(Array.isArray(v) ? v.join('–') : txt(v))}</dd>`).join('')}</dl></div>
      ${(e.profiles || []).length ? `<div class="card"><h3>不同流派的参数</h3>${list(e.profiles, x => `<div class="sp-item"><b>${esc(x.name)}</b><p>${esc(Object.entries(x).filter(([k]) => k !== 'name').map(([, v]) => txt(v)).join(' · '))}</p></div>`)}</div>` : ''}
      ${(e.dialIn || []).length ? `<div class="card"><h3>出品问题 → 怎么调</h3>${list(e.dialIn, d => `<div class="sp-item"><b>${esc(d.symptom)}</b><p>${esc(d.cause || '')}</p><p style="color:var(--gold2)">→ ${esc(txt(d.fix))}</p></div>`)}</div>` : ''}
      ${(e.milk || []).length ? `<div class="card"><h3>牛奶</h3>${list(e.milk, d => `<div class="sp-item"><b>${esc(d.name)}</b>${d.temp ? ` <span class="tag">${esc(d.temp)}</span>` : ''}<p>${esc(d.note || '')}</p></div>`)}</div>` : ''}
      ${srcChips(e.src)}<a class="card" href="#/c/read/12" style="display:block;color:inherit"><b>阅读全文：意式浓缩与牛奶科学</b></a>`;
  }, 'c-brew');
  route(/^\/c\/gear$/, () => topbar('器具图谱') + list(B.gear, g => `<div class="card"><h3>${esc(g.cat)}</h3>${g.howToChoose ? `<p class="faint" style="margin:-4px 0 8px">${esc(txt(g.howToChoose))}</p>` : ''}${list(g.items, i => `<div class="ing-item" style="align-items:flex-start"><span><b>${esc(i.name)}</b>${i.note ? `<br><span class="faint">${esc(txt(i.note))}</span>` : ''}</span><span class="faint" style="flex:none;max-width:40%;text-align:right">${esc(txt(i.price || ''))}</span></div>`)}</div>`)
    + (toArr(B.gearKits).length ? `<div class="card"><h3>入门套装建议</h3>${list(B.gearKits, k => `<p class="story small" style="margin:0 0 8px">· ${esc(txt(k))}</p>`)}</div>` : '')
    + (toArr(B.cleaning).length ? `<div class="card"><h3>清洁与保养</h3>${list(B.cleaning, k => `<p class="story small" style="margin:0 0 6px">· ${esc(txt(k))}</p>`)}</div>` : '')
    + (toArr(B.gearConflicts).length ? `<div class="card"><h3>资料中的不同说法</h3>${list(B.gearConflicts, k => `<p class="story small" style="margin:0 0 6px;color:var(--warn)">· ${esc(txt(k))}</p>`)}</div>` : '')
    + `<a class="card" href="#/c/read/19" style="display:block;color:inherit"><b>阅读全文：设备与器具图谱</b></a>`, 'c-brew');

  // ---------------------------------------------------------------- 饮品
  let DF = { q: '', cat: '', temp: '' };
  route(/^\/c\/drinks$/, () => {
    const cats = uniq(DRINKS.map(d => d.cat).filter(Boolean));
    after(() => { const q = $('#dq'); q.oninput = () => { DF.q = q.value; drawDrinks(); }; drawDrinks(); });
    return topbar('饮品', false) + `<label class="search">${ic('find')}<input id="dq" placeholder="搜饮品、材料，如 汤力、燕麦奶" value="${esc(DF.q)}"></label>
      <div class="chips scroll" style="margin-top:10px">${['', ...cats].map(c => `<button class="chip ${DF.cat === c ? 'on' : ''}" data-act="c-dcat" data-v="${esc(c)}">${esc(c || '全部')}</button>`).join('')}</div>
      <div class="chips" style="margin-top:8px">${[['', '冷热都看'], ['hot', '热饮'], ['iced', '冰饮']].map(([k, l]) => `<button class="chip sm ${DF.temp === k ? 'on' : ''}" data-act="c-dtemp" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="result-head"><span id="dcount"></span></div><div class="list" id="dlist"></div>`;
  }, 'c-drinks');
  act('c-dcat', el => { DF.cat = el.dataset.v; render(); });
  act('c-dtemp', el => { DF.temp = el.dataset.v; render(); });
  function drawDrinks() {
    const t = DF.q.trim().toLowerCase();
    const res = DRINKS.filter(d => (!DF.cat || d.cat === DF.cat) && (!DF.temp || (DF.temp === 'hot' ? d.hot === true : d.hot === false)) &&
      (!t || [d.zh, d.en, d.cat, d.base, ...(d.ingredients || []).map(i => i.name)].join(' ').toLowerCase().includes(t)));
    $('#dcount').textContent = `共 ${res.length} 款`;
    $('#dlist').innerHTML = res.map(d => `<a class="rc" href="#/c/d/${esc(d.id)}"><div class="sw" style="background:${grad(drinkColor(d))}"></div>
      <div class="grow"><div class="t"><b>${esc(d.zh)}</b><i>${esc(d.en || '')}</i></div><div class="ings">${esc((d.ingredients || []).map(i => i.name).slice(0, 5).join(' · '))}</div>
      <div class="tags">${d.cat ? `<span class="tag gold">${esc(d.cat)}</span>` : ''}${d.hot === true ? '<span class="tag">热</span>' : d.hot === false ? '<span class="tag pine">冰</span>' : ''}${S.favs.includes(d.id) ? '<span class="tag red">♥</span>' : ''}</div></div></a>`).join('') || '<div class="empty">没有找到</div>';
  }
  function drinkColor(d) {
    const s = [d.zh, ...(d.ingredients || []).map(i => i.name)].join('');
    if (/汤力|tonic/i.test(s)) return '#6b4a2e';
    if (/奶|拿铁|latte|cream|白/i.test(s)) return '#c9a27a';
    if (/摩卡|巧克力|可可/.test(s)) return '#5a3420';
    if (/酒|金酒|伏特加|威士忌|朗姆|利口/.test(s)) return '#7a3b22';
    return '#4a2c1a';
  }
  route(/^\/c\/d\/([\w-]+)$/, ([id]) => {
    const d = DRINKS.find(x => x.id === id);
    if (!d) return topbar('饮品') + '<div class="empty">没有这款饮品</div>';
    const fav = S.favs.includes(id);
    return `<div class="detail-hero" style="background:${grad(drinkColor(d))};min-height:200px"><div class="bar"><button data-act="back">${ic('back')}</button><button data-act="c-fav" data-id="${esc(id)}" style="color:${fav ? '#ff8b7a' : '#fff'}">${ic(fav ? 'heartf' : 'heart')}</button></div>
      <div class="ttl"><span class="src">${esc(d.cat || '饮品')}${d.hot === true ? ' · 热' : d.hot === false ? ' · 冰' : ''}</span><h1 class="serif">${esc(d.zh)}</h1><div class="en">${esc(d.en || '')}</div></div></div><div class="gap"></div>
      <div class="card"><h3>材料</h3><ul class="ing-list">${list(d.ingredients, i => `<li><span class="amt">${esc([i.amount, i.unit].filter(Boolean).join(' '))}</span><span class="nm"><b>${esc(i.name)}</b>${i.note ? `<span class="raw">${esc(i.note)}</span>` : ''}</span></li>`)}</ul></div>
      ${(d.steps || []).length ? `<div class="card"><h3>做法</h3><ol class="steps">${list(d.steps, s => `<li>${esc(txt(s))}</li>`)}</ol>${d.glass || d.garnish ? `<dl class="kv" style="margin-top:10px">${d.glass ? `<dt>杯具</dt><dd>${esc(d.glass)}</dd>` : ''}${d.garnish ? `<dt>装饰</dt><dd>${esc(d.garnish)}</dd>` : ''}</dl>` : ''}</div>` : ''}
      ${(d.tips || []).length ? `<div class="card"><h3>要点</h3>${list(d.tips, t => `<p class="story" style="margin:0 0 6px">· ${esc(txt(t))}</p>`)}</div>` : ''}
      ${d.conflict ? `<div class="card"><h3>资料中的不同说法</h3>${toArr(d.conflict).map(c => `<p class="story small" style="margin:0 0 6px;color:var(--warn)">· ${esc(txt(c))}</p>`).join('')}</div>` : ''}
      ${d.story ? `<div class="card"><h3>背景</h3><p class="story" style="margin:0">${esc(d.story)}</p></div>` : ''}
      ${d.caffeineMg ? `<div class="card small">咖啡因约 <b>${esc(String(d.caffeineMg))}</b> mg <button class="btn sm" data-act="c-cafadd" data-name="${esc(d.zh)}" data-mg="${esc(String(d.caffeineMg))}">记到今天</button></div>` : ''}
      ${srcChips(d.src)}<a class="card" href="#/c/read/21" style="display:block;color:inherit"><b>阅读全文：创意饮品与咖啡调酒</b><div class="faint">含饮品研发方法论</div></a>`;
  }, 'c-drinks');
  act('c-fav', el => { const id = el.dataset.id; S.favs = S.favs.includes(id) ? S.favs.filter(x => x !== id) : [id, ...S.favs]; save(); render(); });

  // ---------------------------------------------------------------- 豆子
  const BTABS = [['origins', '产区'], ['varieties', '品种'], ['processes', '处理法'], ['roast', '烘焙'], ['grades', '分级与瑕疵'], ['more', '脱因·农事']];
  let btab = 'origins';
  route(/^\/c\/beans$/, (_, q) => {
    if (q.t) btab = q.t;
    let body = '';
    if (btab === 'origins') {
      const conts = uniq((BE.origins || []).map(o => o.continent || '其他'));
      after(() => { const s = $('#oq'); s && (s.oninput = () => { const t = s.value.trim().toLowerCase(); $$('[data-o]').forEach(e => e.classList.toggle('hide', t && !e.dataset.o.includes(t))); }); });
      body = `<label class="search">${ic('find')}<input id="oq" placeholder="搜国家、产区、风味，如 耶加 / 柑橘 / 云南"></label>` + conts.map(c => `<div class="sec-title"><h2>${esc(c)}</h2></div><div class="list">${(BE.origins || []).filter(o => (o.continent || '其他') === c).map(o => `<a class="rc" href="#/c/origin/${esc(o.id)}" data-o="${esc([o.zh, o.en, ...(o.regions || []).map(r => r.zh + ' ' + (r.en || '')), ...toArr(o.flavor)].join(' ').toLowerCase())}">
        <div class="sw c-sw">${esc((o.zh || '').slice(0, 1))}</div><div class="grow"><div class="t"><b>${esc(o.zh)}</b><i>${esc(o.en || '')}</i></div><div class="ings">${esc(toArr(o.flavor).slice(0, 5).join(' · '))}</div></div></a>`).join('')}</div>`).join('');
    } else if (btab === 'varieties') {
      body = (BE.species || []).length ? `<div class="card"><h3>三个商业物种</h3>${list(BE.species, s => `<div class="sp-item"><b>${esc(s.zh)}</b> <span class="faint">${esc(s.en || '')}</span><p>${esc(s.note || '')}${s.caffeine ? `（咖啡因 ${esc(s.caffeine)}）` : ''}</p></div>`)}</div>` : '';
      body += `<div class="card"><h3>品种 <span class="faint">${(BE.varieties || []).length}</span></h3>${list(BE.varieties, v => `<div class="sp-item"><b>${esc(v.zh)}</b> <span class="faint">${esc(v.en || '')}</span>${v.lineage ? `<p>谱系：${esc(v.lineage)}</p>` : ''}${v.traits ? `<p>${esc(v.traits)}</p>` : ''}${v.flavor ? `<p style="color:var(--gold2)">风味：${esc(txt(v.flavor))}</p>` : ''}${v.where ? `<p class="faint">${esc(txt(v.where))}</p>` : ''}${v.note ? `<p class="faint">${esc(v.note)}</p>` : ''}</div>`)}</div>`;
    } else if (btab === 'processes') {
      body = list(BE.processes, p => `<div class="card"><h3>${esc(p.zh)} <span class="faint">${esc(p.en || '')}</span></h3>${(p.steps || []).length ? `<ol class="steps">${list(p.steps, s => `<li>${esc(txt(s))}</li>`)}</ol>` : ''}${p.flavor ? `<p class="small" style="color:var(--gold2)">风味：${esc(txt(p.flavor))}</p>` : ''}${p.risks ? `<p class="small" style="color:var(--warn)">风险：${esc(txt(p.risks))}</p>` : ''}${(p.variants || []).length ? `<div class="chips">${list(p.variants, v => `<span class="chip sm">${esc(txt(v.zh || v.name || v))}</span>`)}</div>` : ''}${srcChips(p.src)}</div>`) + `<a class="card" href="#/c/read/03" style="display:block;color:inherit"><b>阅读全文：处理法全谱系</b></a>`;
    } else if (btab === 'roast') {
      const r = BE.roast || {};
      body = `${(r.levels || []).length ? `<div class="card"><h3>烘焙度</h3>${list(r.levels, l => `<div class="sp-item"><b>${esc(l.name)}</b>${l.agtron ? ` <span class="tag">Agtron ${esc(l.agtron)}</span>` : ''}<p>${esc(txt(l.flavor))}</p>${l.brew ? `<p class="faint">${esc(txt(l.brew))}</p>` : ''}</div>`)}</div>` : ''}
        ${(r.stages || []).length ? `<div class="card"><h3>烘焙阶段</h3><div class="timeline">${list(r.stages, s => `<div class="tl"><b>${esc(s.name)}</b> <span class="faint">${esc([s.temp, s.time].filter(Boolean).join(' · '))}</span><p>${esc(txt(s.what))}</p></div>`)}</div></div>` : ''}
        ${(r.metrics || []).length ? `<div class="card"><h3>关键指标</h3>${list(r.metrics, x => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none">${esc(x.name)}</b><span class="muted small" style="text-align:right">${esc(x.meaning || '')}${x.range ? `<br>${esc(x.range)}` : ''}</span></div>`)}</div>` : ''}
        ${list(r.notes, n => `<p class="story small">· ${esc(txt(n))}</p>`)}<a class="card" href="#/c/read/09" style="display:block;color:inherit"><b>阅读全文：烘焙科学</b></a>`;
    } else if (btab === 'grades') {
      body = list(BE.grades, g => `<div class="card"><h3>${esc(g.country)}</h3>${g.system ? `<p class="faint" style="margin:-4px 0 8px">${esc(g.system)}</p>` : ''}${list(g.levels, l => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none">${esc(l.name)}</b><span class="muted small" style="text-align:right">${esc(l.meaning || '')}</span></div>`)}</div>`)
        + ((BE.defects || []).length ? `<div class="card"><h3>瑕疵豆</h3>${list(BE.defects, d => `<div class="sp-item"><b>${esc(d.name)}</b>${d.type ? ` <span class="tag">${esc(d.type)}</span>` : ''}<p>${esc([d.cause && '成因：' + d.cause, d.taste && '风味影响：' + d.taste].filter(Boolean).join('；'))}</p></div>`)}</div>` : '');
    } else {
      const f = BE.farming || {};
      body = ((BE.decaf || []).length ? `<div class="card"><h3>脱因工艺</h3>${list(BE.decaf, d => `<div class="sp-item"><b>${esc(d.name)}</b><p>${esc(d.how || '')}</p>${d.pros ? `<p style="color:var(--ok)">+ ${esc(d.pros)}</p>` : ''}${d.cons ? `<p style="color:var(--warn)">− ${esc(d.cons)}</p>` : ''}</div>`)}</div>` : '')
        + ((f.calendarYunnan || []).length ? `<div class="card"><h3>云南农事历</h3><div class="timeline">${list(f.calendarYunnan, m => `<div class="tl"><b>${esc(String(m.month))} 月</b><p>${esc(txt(m.tasks))}</p></div>`)}</div></div>` : '')
        + list(f.notes, n => `<p class="story small">· ${esc(txt(n))}</p>`)
        + ((BE.fruit || {}).layers ? `<div class="card"><h3>咖啡果实结构</h3>${list(BE.fruit.layers, l => `<div class="sp-item"><b>${esc(l.name)}</b><p>${esc(l.note || '')}</p></div>`)}</div>` : '');
    }
    return topbar('豆子', false, `<a class="btn sm" href="#/c/mybeans">${ic('bean')}我的豆子</a>`) + `<div class="chips scroll" style="margin-bottom:12px">${BTABS.map(([k, l]) => `<a class="chip ${btab === k ? 'on' : ''}" href="#/c/beans?t=${k}">${l}</a>`).join('')}</div>` + (body || '<div class="empty">资料加载中</div>');
  }, 'c-beans');
  route(/^\/c\/origin\/([\w-]+)$/, ([id]) => {
    const o = (BE.origins || []).find(x => x.id === id);
    if (!o) return topbar('产区') + '<div class="empty">没有这个产区</div>';
    const row = (l, v) => v && (!Array.isArray(v) || v.length) ? `<dt>${l}</dt><dd>${esc(txt(v))}</dd>` : '';
    return `<div class="detail-hero" style="background:${grad('#6b4226')};min-height:190px"><div class="bar"><button data-act="back">${ic('back')}</button></div>
      <div class="ttl"><span class="src">${esc(o.continent || '')}</span><h1 class="serif">${esc(o.zh)}</h1><div class="en">${esc(o.en || '')}</div></div></div><div class="gap"></div>
      ${o.overview ? `<div class="card"><p class="story" style="margin:0">${esc(o.overview)}</p></div>` : ''}
      ${toArr(o.flavor).length ? `<div class="chips" style="margin-bottom:12px">${toArr(o.flavor).map(f => `<span class="chip sm">${esc(txt(f))}</span>`).join('')}</div>` : ''}
      <div class="card"><dl class="kv">${row('品种', o.varieties)}${row('处理法', o.process)}${row('分级', o.grades)}${row('采收季', o.harvest)}${row('市场', o.market)}${row('数据', o.stats)}</dl></div>
      ${(o.regions || []).length ? `<div class="card"><h3>主要产区</h3>${list(o.regions, r => `<div class="sp-item"><b>${esc(r.zh)}</b> <span class="faint">${esc(r.en || '')}</span>${r.alt ? ` <span class="tag">${esc(r.alt)}</span>` : ''}${r.note ? `<p>${esc(r.note)}</p>` : ''}</div>`)}</div>` : ''}
      ${toArr(o.estates).length ? `<div class="card"><h3>代表庄园/合作社</h3><div class="chips">${toArr(o.estates).map(e => `<span class="chip sm">${esc(txt(e))}</span>`).join('')}</div></div>` : ''}
      ${srcChips(o.src)}`;
  }, 'c-beans');

  // ---------------------------------------------------------------- 我的豆子（养豆窗口来自第 09 章：手冲 3–7 天，意式 7–14 天，冷萃 1–3 天；开袋后好喝窗口约两三周，第 28 章）
  const REST = { 手冲: [3, 7], 意式: [7, 14], 冷萃: [1, 3] };
  function beanStatus(b) {
    const d = days(b.roast); if (d == null) return { t: '未填烘焙日期', c: '' };
    const use = b.use || '手冲', [lo, hi] = REST[use] || REST['手冲'];
    if (b.frozen) return { t: `冷冻保存中（烘焙第 ${d} 天）`, c: 'pine' };
    if (d < lo) return { t: `养豆中 · 第 ${d} 天（${use}建议 ${lo}–${hi} 天）`, c: 'gold' };
    if (d <= hi) return { t: `进入${use}养豆窗口 · 第 ${d} 天`, c: 'pine' };
    const od = days(b.opened);
    if (od != null && od > 21) return { t: `开袋已 ${od} 天 · 风味窗口在收窄`, c: 'red' };
    return { t: `烘焙第 ${d} 天${od != null ? ` · 开袋 ${od} 天` : ''}`, c: '' };
  }
  function beanCard(b) {
    const st = beanStatus(b);
    return `<button class="rc" data-act="c-beanedit" data-id="${b.id}" style="text-align:left;width:100%"><div class="sw c-sw">${b.photo ? `<img data-img="${b.photo}" class="sw-img" alt="">` : ic('bean')}</div>
      <div class="grow"><div class="t"><b>${esc(b.name)}</b><i>${esc(b.roaster || '')}</i></div><div class="ings">${esc([b.origin, b.process, b.variety, b.roastLevel].filter(Boolean).join(' · '))}</div>
      <div class="tags"><span class="tag ${st.c}">${esc(st.t)}</span></div></div>
      <div class="abv"><b>${b.left != null ? fmt(b.left) + 'g' : ''}</b><span>${b.left != null && b.weight ? '剩余' : ''}</span></div></button>`;
  }
  route(/^\/c\/mybeans$/, () => {
    const on = S.beans.filter(b => !b.done), off = S.beans.filter(b => b.done);
    return topbar('我的豆子', true, `<button class="icon-btn" data-act="c-scanbag" title="拍豆袋识别">${ic('camera')}</button><button class="btn sm" data-act="c-beanedit">${ic('plus')}添加</button>`) +
      `<p class="faint" style="margin-top:-6px">养豆窗口参考：手冲 3–7 天、意式 7–14 天、冷萃 1–3 天；开袋后好喝窗口约两三周，冷冻可延长到 2–3 个月（知识库第 09、28 章）。</p>
      ${on.length ? `<div class="list">${on.map(beanCard).join('')}</div>` : `<div class="empty">${ic('bean')}<p>还没有豆子。添加后，冲煮时可以直接选择，剩余量会自动扣减。</p></div>`}
      ${off.length ? `<div class="sec-title"><h2>喝完的</h2></div><div class="list">${off.map(beanCard).join('')}</div>` : ''}`;
  }, 'c-me');
  act('c-beanedit', el => beanSheet(el.dataset.id));
  function beanSheet(id, preset = {}) {
    const ex = id ? S.beans.find(b => b.id === id) : null;
    const v = Object.assign({ roast: '', use: '手冲' }, preset, ex || {});
    const origins = (BE.origins || []).map(o => o.zh);
    const procs = (BE.processes || []).map(p => p.zh);
    let pendingFile = preset._file || null;
    const s = sheet(`<h3>${ex ? '编辑豆子' : '添加豆子'}</h3>
      <div class="row" style="gap:12px;align-items:center;margin-bottom:10px"><button class="bottle-photo" data-bp>${v.photo ? `<img data-img="${v.photo}" alt="">` : pendingFile ? `<img src="${URL.createObjectURL(pendingFile)}" alt="">` : `${ic('camera')}<span>照片</span>`}</button>
        <div class="grow faint small">${preset._scanned ? '已根据豆袋照片预填，请核对后保存。' : '可以拍豆袋，自动识别产区、处理法、烘焙日期。'}${!ex ? `<br><button class="btn sm" data-scanbag style="margin-top:6px">${ic('camera')}拍豆袋识别</button>` : ''}</div></div>
      <div class="lgrid">
      <label class="span2">名称<input class="txt" name="name" value="${esc(v.name || '')}" placeholder="如 耶加雪菲 G1 水洗"></label>
      <label>烘焙商<input class="txt" name="roaster" value="${esc(v.roaster || '')}"></label>
      <label>产区<input class="txt" name="origin" list="olist" value="${esc(v.origin || '')}"><datalist id="olist">${origins.map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>
      <label>处理法<input class="txt" name="process" list="plist" value="${esc(v.process || '')}"><datalist id="plist">${procs.map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>
      <label>品种<input class="txt" name="variety" value="${esc(v.variety || '')}"></label>
      <label>烘焙度<input class="txt" name="roastLevel" value="${esc(v.roastLevel || '')}" placeholder="浅/中/深"></label>
      <label>主要用途<select class="txt" name="use">${Object.keys(REST).map(k => `<option ${v.use === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <label>烘焙日期<input class="txt" type="date" name="roast" value="${esc(v.roast || '')}"></label>
      <label>开袋日期<input class="txt" type="date" name="opened" value="${esc(v.opened || '')}"></label>
      <label>净重 g<input class="txt" name="weight" inputmode="decimal" value="${v.weight ?? ''}"></label>
      <label>剩余 g<input class="txt" name="left" inputmode="decimal" value="${v.left ?? ''}"></label>
      <label>价格 元<input class="txt" name="price" inputmode="decimal" value="${v.price ?? ''}"></label>
      <label>海拔<input class="txt" name="altitude" value="${esc(v.altitude || '')}"></label>
      <label>条码<input class="txt" name="barcode" value="${esc(v.barcode || '')}" placeholder="可扫码填入"></label>
      <label class="span2">风味描述 / 笔记<input class="txt" name="notes" value="${esc(v.notes || '')}"></label>
      <label class="row span2" style="gap:8px"><input type="checkbox" name="frozen" ${v.frozen ? 'checked' : ''}> 冷冻保存中</label>
      <label class="row span2" style="gap:8px"><input type="checkbox" name="done" ${v.done ? 'checked' : ''}> 已喝完</label></div>
      <div class="sheet-foot">${ex ? `<button class="btn" data-del>${ic('trash')}</button><a class="btn" href="#/c/plan?bean=${ex.id}" data-act="close">去冲</a>` : ''}<button class="btn" data-code>${ic('scan')}</button><button class="btn primary grow" data-save>保存</button></div>`);
    V && V.img.hydrate(s);
    const f = n => s.querySelector(`[name=${n}]`);
    s.addEventListener('click', async e => {
      if (e.target.closest('[data-scanbag]')) { closeSheet(); setTimeout(scanBag, 230); return; }
      if (e.target.closest('[data-bp]')) { const file = await V.pick({}); if (file) { pendingFile = file; $('[data-bp]', s).innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`; } }
      if (e.target.closest('[data-code]')) { const file = await V.pick({ camera: true }); if (file) { toast('识别条码中…'); const c = await V.barcode(file).catch(() => null); if (c) { f('barcode').value = c; toast('条码：' + c); } else toast('没有识别到条码'); } }
      if (e.target.closest('[data-del]')) { if (!confirm('删除这支豆子？')) return; if (ex.photo) V.img.del(ex.photo); S.beans = S.beans.filter(b => b !== ex); save(); closeSheet(); render(); }
      if (e.target.closest('[data-save]')) {
        if (!f('name').value.trim()) return toast('请填写名称');
        const o = ex || { id: uid() };
        if (pendingFile) { const blob = await V.compress(pendingFile, 720); const pid = 'bean-' + o.id + '-' + Date.now().toString(36); await V.img.put(pid, blob); if (o.photo) V.img.del(o.photo); o.photo = pid; }
        ['name', 'roaster', 'origin', 'process', 'variety', 'roastLevel', 'use', 'roast', 'opened', 'notes', 'altitude', 'barcode'].forEach(n => o[n] = f(n).value.trim());
        ['weight', 'left', 'price'].forEach(n => o[n] = num(f(n).value));
        if (o.left == null && o.weight != null && !ex) o.left = o.weight;
        o.frozen = f('frozen').checked; o.done = f('done').checked;
        if (!ex) S.beans.unshift(o);
        save(); closeSheet(); render();
      }
    });
  }

  // ---------------------------------------------------------------- 识图：豆袋 / 咖啡知识
  const V = window.PineVision;
  // 处理法：第一个词是显示用的名称，后面是豆袋上常见的写法
  // 含西、葡、法、德、意、日、韩、俄文的常见写法（比对前会去掉重音符号，é 与 e 视为相同）
  const PROC_WORDS = [['水洗', 'washed', 'lavado', 'lavé', 'gewaschen', 'nassaufbereitet', 'lavato', 'fully washed', 'wet process', 'proceso húmedo', 'beneficio húmedo', 'voie humide', 'ウォッシュト', '水洗式', '워시드', 'мытая', 'мытый'],
    ['半水洗', 'semi-washed', 'semi washed', 'semi lavado', 'semilavado', 'セミウォッシュト'],
    ['日晒', 'natural process', 'naturally processed', 'natural', 'naturale', 'naturel', 'naturbelassen', 'dry process', 'proceso seco', 'beneficio seco', 'voie sèche', 'trocken aufbereitet', 'ナチュラル', '내추럴', '네추럴', 'натуральная', 'натуральный', '自然处理', '干燥处理'],
    ['蜜处理', 'honey process', 'honey processed', 'pulped natural', 'proceso miel', 'proceso honey', 'ハニー', 'ハニープロセス', '허니', '허니 프로세스', 'хани'],
    ['红蜜', 'red honey', 'miel roja', 'レッドハニー', '레드 허니'], ['黑蜜', 'black honey', 'miel negra', 'ブラックハニー', '블랙 허니'],
    ['黄蜜', 'yellow honey', 'miel amarilla', 'イエローハニー', '옐로 허니'], ['白蜜', 'white honey', 'miel blanca', 'ホワイトハニー', '화이트 허니'],
    ['厌氧', 'anaerobic', 'anaeróbico', 'anaeróbica', 'anaérobie', 'anaerob', 'anaerobico', 'アナエロビック', '嫌気性発酵', '애너로빅', '무산소 발효', 'анаэробная', 'анаэробный', '厌氧发酵'],
    ['双重厌氧', 'double anaerobic', 'doble anaeróbico', 'ダブルアナエロビック', '더블 애너로빅'],
    ['湿刨', 'wet hulled', 'wet-hulled', 'giling basah', 'スマトラ式'],
    ['二氧化碳浸渍', 'carbonic maceration', 'maceración carbónica', 'macération carbonique', 'カーボニックマセレーション', '카보닉 마세레이션', 'карбоническая мацерация'],
    ['酒桶', 'barrel aged', 'barrel'], ['红酒处理', 'wine process'], ['乳酸发酵', 'lactic', 'láctico', 'láctica', 'ラクティック', '락틱'], ['酵母发酵', 'yeast', 'levadura', 'イースト', '이스트'],
    ['热冲击', 'thermal shock', 'choque térmico', 'サーマルショック'], ['低温发酵', 'cold fermentation'], ['双重发酵', 'double fermentation', 'doble fermentación'],
    ['共发酵', 'co-ferment', 'co-fermented', 'infused', 'cofermentado', 'cofermentación'],
    ['季风处理', 'monsooned'], ['低因', 'decaf', 'descafeinado', 'décaféiné', 'entkoffeiniert', 'decaffeinato', 'カフェインレス', 'デカフェ', '디카페인', 'без кофеина', '低咖啡因', '脱因', '去咖啡因', 'swiss water', '瑞士水']];
  // 中文常见异译（含台港译名），以及西、葡、法、德、意、日、韩、俄文国名；只收能确认对应关系的
  const ORIGIN_ALIAS = { ethiopia: ['埃塞', '衣索比亚', '依索比亚', 'Etiopía', 'Etiópia', 'Éthiopie', 'Äthiopien', 'Etiopia', 'エチオピア', '에티오피아', 'Эфиопия'],
    kenya: ['肯亚', 'Kenia', 'Quênia', 'ケニア', '케냐', 'Кения'], rwanda: ['卢安达', 'Ruanda', 'ルワンダ', '르완다', 'Руанда'], burundi: ['蒲隆地', 'ブルンジ', '부룬디', 'Бурунди'],
    tanzania: ['坦尚尼亚', 'Tanzanie', 'Tansania', 'Tanzânia', 'タンザニア', '탄자니아', 'Танзания'], uganda: ['Ouganda', 'ウガンダ', '우간다', 'Уганда'],
    malawi: ['マラウイ', '말라위', 'Малави'], zambia: ['Zambie', 'Sambia', 'ザンビア', '잠비아', 'Замбия'], zimbabwe: ['ジンバブエ', '짐바브웨', 'Зимбабве'],
    'dr-congo': ['RD Congo', 'コンゴ民主共和国', '콩고민주공화국'], cameroon: ['Camerún', 'Cameroun', 'Kamerun', 'Camarões', 'Camerun', 'カメルーン', '카메룬', 'Камерун'],
    'cote-divoire': ['Ivory Coast', 'Costa de Marfil', 'Costa do Marfim', 'Elfenbeinküste', "Costa d'Avorio", 'コートジボワール', '코트디부아르'],
    madagascar: ['Madagaskar', 'マダガスカル', '마다가스카르', 'Мадагаскар'],
    brazil: ['Brasil', 'Brésil', 'Brasilien', 'Brasile', 'ブラジル', '브라질', 'Бразилия'], colombia: ['Colombie', 'Kolumbien', 'Colômbia', 'コロンビア', '콜롬비아', 'Колумбия'],
    peru: ['Perú', 'Pérou', 'ペルー', '페루', 'Перу'], ecuador: ['Équateur', 'Equador', 'エクアドル', '에콰도르', 'Эквадор'], bolivia: ['Bolivie', 'Bolivien', 'ボリビア', '볼리비아', 'Боливия'],
    venezuela: ['ベネズエラ', '베네수엘라', 'Венесуэла'], guatemala: ['瓜地马拉', 'グアテマラ', '과테말라', 'Гватемала'], honduras: ['宏都拉斯', 'ホンジュラス', '온두라스', 'Гондурас'],
    'el-salvador': ['エルサルバドル', '엘살바도르'], nicaragua: ['ニカラグア', '니카라과', 'Никарагуа'], 'costa-rica': ['哥斯大黎加', 'コスタリカ', '코스타리카', 'Коста-Рика'],
    panama: ['Panamá', 'パナマ', '파나마', 'Панама'], mexico: ['México', 'Mexique', 'Mexiko', 'Messico', 'メキシコ', '멕시코', 'Мексика'],
    jamaica: ['Jamaïque', 'Jamaika', 'Giamaica', 'ジャマイカ', '자메이카', 'Ямайка'], 'puerto-rico': ['Porto Rico', 'プエルトリコ', '푸에르토리코', 'Пуэрто-Рико'],
    cuba: ['キューバ', '쿠바', 'Куба'], haiti: ['Haití', 'Haïti', 'ハイチ', '아이티', 'Гаити'],
    'dominican-republic': ['多明尼加', 'República Dominicana', 'République dominicaine', 'Dominikanische Republik', 'Repubblica Dominicana', 'ドミニカ共和国', '도미니카 공화국', 'Доминиканская Республика'],
    hawaii: ['Hawái', 'Havaí', 'ハワイ', '하와이', 'Гавайи'], vietnam: ['Viet Nam', 'Việt Nam', 'Vietnã', 'ベトナム', '베트남', 'Вьетнам'],
    indonesia: ['印尼', '苏门答腊', 'Sumatra', 'Indonésie', 'Indonesien', 'Indonésia', 'インドネシア', '인도네시아', 'Индонезия'], india: ['Indien', 'Índia', 'インド', 'Индия'],
    'papua-new-guinea': ['Papouasie-Nouvelle-Guinée', 'Papua-Neuguinea', 'Papúa Nueva Guinea', 'パプアニューギニア', '파푸아뉴기니'],
    china: ['云南', 'Yunnan', '중국', 'Китай'], thailand: ['Tailandia', 'Thaïlande', 'Tailândia', '태국', 'Таиланд', 'ประเทศไทย'],
    philippines: ['Filipinas', 'Philippinen', 'Filippine', 'フィリピン', '필리핀', 'Филиппины'], 'timor-leste': ['Timor Oriental', 'Osttimor', '東ティモール', '동티모르', 'Восточный Тимор'],
    yemen: ['Yémen', 'Jemen', 'Iêmen', 'イエメン', '예멘', 'Йемен'], 'saudi-arabia': ['Arabia Saudita', 'Arabie saoudite', 'Saudi-Arabien', 'サウジアラビア', '사우디아라비아', 'Саудовская Аравия'],
    oman: ['Omán', 'オマーン', 'Оман'] };
  // 小产区：中文异译，以及日、韩、俄、泰文写法（只用于识图匹配，不显示）
  const REGION_ALIAS = { '耶加雪菲': ['耶加雪啡', '耶加切夫', '耶加', 'Yirgachefe', 'Yirga Cheffe', 'イルガチェフェ', '예가체프', 'Иргачеффе'], '西达摩': ['西达马', 'Sidamo', 'シダモ', '시다모', 'Сидамо'],
    '古吉': ['罕贝拉', 'Hambela', 'グジ', '구지', 'Гуджи'], '哈拉尔': ['ハラー', 'Харрар'], '金玛': ['吉玛', 'ジンマ', '짐마'], '涅里': ['尼耶利', 'ニエリ', '니에리'], '基里尼亚加': ['キリニャガ', '키리냐가'],
    '乞力马扎罗': ['キリマンジャロ', '킬리만자로', 'Килиманджаро'],
    '乌伊拉': ['薇拉', 'ウィラ', '우일라', 'Уила'], '纳里尼奥': ['娜玲珑', 'ナリーニョ', '나리뇨', 'Нариньо'], '考卡': ['カウカ', '카우카', 'Каука'], '托利马': ['トリマ', '톨리마', 'Толима'], '安蒂奥基亚': ['アンティオキア', '안티오키아'],
    '薇薇特南果': ['韦韦特南戈', 'ウエウエテナンゴ', '우에우에테낭고'], '安提瓜': ['アンティグア', '안티구아', 'Антигуа'],
    '塔拉珠': ['塔拉苏', 'タラス', '따라주', '타라주', 'Тарразу'], '波奎特': ['波魁特', 'ボケテ', '보케테'], '科潘': ['コパン', '코판'], '马尔卡拉': ['マルカラ', '마르칼라'],
    '希诺特加': ['ヒノテガ', '히노테가'], '马塔加尔帕': ['マタガルパ', '마타갈파'], '查拉特南戈': ['チャラテナンゴ', '찰라테낭고'],
    '恰帕斯': ['チアパス', '치아파스', 'Чьяпас'], '韦拉克鲁斯': ['ベラクルス', '베라크루스'], '瓦哈卡': ['オアハカ', '오악사카'],
    '昌查马约': ['チャンチャマヨ', '찬차마요'], '卡哈马卡': ['カハマルカ', '카하마르카'],
    '南米纳斯': ['スルデミナス', '술 데 미나스'], '莫吉安纳': ['モジアナ', '모지아나'], '塞拉多': ['喜拉朵', 'セラード', '세하도'],
    '曼特宁': ['マンデリン', '만델링', 'Манделинг'], '迦佑': ['加约', 'ガヨ', 'Гайо'], '苏拉威西': ['トラジャ', '토라자', 'Тораджа'],
    '蓝山法定产区': ['蓝山', 'ブルーマウンテン', '블루마운틴', 'Блю Маунтин'], '科纳': ['可娜', 'コナ', '코나', 'Кона'],
    '得乐': ['ダクラク', '닥락'], '清迈': ['チェンマイ', '치앙마이', 'เชียงใหม่'], '清莱': ['チェンライ', '치앙라이', 'เชียงราย'], '夜丰颂': ['แม่ฮ่องสอน'],
    '巴尼马塔尔': ['バニーマタル', '바니 마타르'], '哈拉兹': ['ハラーズ'] };
  // 品种：日文片假名、韩文，以及拉美豆袋上的西、葡文写法
  const VARIETY_ALIAS = { '瑰夏': ['艺伎', '艺妓', '给夏', 'ゲイシャ', 'ゲシャ', '게이샤', 'Гейша'], '原生种/传家种': ['原生品种', '埃塞原生种', 'Heirloom', 'エアルーム', '에어룸'],
    '铁皮卡': ['帝比卡', '铁比卡', 'Típica', 'Tipica', 'ティピカ', '티피카', 'Типика'], '波旁': ['波本', 'Borbón', 'ブルボン', '버번', 'Бурбон'],
    '黄波旁': ['Bourbon Amarelo', 'Borbón Amarillo', 'イエローブルボン', '옐로 버번'], '粉红波旁': ['Bourbon Rosado', 'Borbón Rosado', 'ピンクブルボン', '핑크 버번'],
    '卡杜拉': ['カトゥーラ', '카투라', 'Катурра'], Catuai: ['卡杜艾', '卡图艾', 'Catuaí', 'カトゥアイ', 'カツアイ', '카투아이'], Pacamara: ['帕卡马拉', 'パカマラ', '파카마라'],
    Maragogype: ['象豆', 'マラゴジッペ', '마라고지페'], Pacas: ['帕卡斯', 'パカス', '파카스'], Sidra: ['希爪', '西德拉', 'シドラ', '시드라'], Castillo: ['卡斯蒂略', 'カスティージョ', '카스티요'],
    '劳瑞纳': ['尖身波旁', 'ラウリーナ', '라우리나'], 'Mundo Novo': ['新世界', 'ムンドノーボ', '문도노보'], '卡蒂姆': ['カティモール', '카티모르'] };
  // 拆分“A / B”“A（B）”“A、B”这类写法为多个名称；“北部”“中部”这种太泛的地名不单独用
  const splitNames = (...ns) => ns.flatMap(n => String(n || '').split(/\s*[\/、,，;；（）()]\s*/)).map(s => s.trim()).filter(n => n.length >= 2 && !/^(东|南|西|北|中)(部|方)?(省|高地)?$|^Central$/.test(n));
  let COFCAND = null;
  function coffeeCandidates() {
    if (COFCAND) return COFCAND;
    const o = [], vr = [], pr = [], all = [];
    (BE.origins || []).forEach(x => {
      o.push({ names: [x.zh, x.en, ...(ORIGIN_ALIAS[x.id] || [])], item: { t: 'origin', x, region: '' } });
      (x.regions || []).forEach(r => o.push({ names: splitNames(r.zh, r.en, ...(REGION_ALIAS[r.zh] || [])), item: { t: 'origin', x, region: r.zh } }));
    });
    (BE.varieties || []).forEach(x => vr.push({ names: splitNames(x.zh, x.en, ...(VARIETY_ALIAS[x.zh] || [])), item: x }));
    (BE.processes || []).forEach(x => { const ns = splitNames(x.zh, x.en); if (ns.length) pr.push({ names: ns, item: ns[0] }); });
    PROC_WORDS.forEach(w => pr.push({ names: w, item: w[0] }));
    METHODS.forEach(m => all.push({ names: [m.zh, m.en].filter(n => n && n.length >= 2), item: ['冲煮', m.zh, '#/c/brew/' + m.id] }));
    DRINKS.forEach(d => all.push({ names: [d.zh, d.en].filter(n => n && n.length >= 2), item: ['饮品', d.zh, '#/c/d/' + d.id] }));
    (C.glossary || []).forEach(g => all.push({ names: [g.zh, g.en].filter(n => n && n.length >= 2), item: ['术语', `${g.zh}：${g.def}`, '#/c/glossary?q=' + encodeURIComponent(g.zh)] }));
    return (COFCAND = { o, vr, pr, all });
  }
  // 豆袋上“键：值”写法的字段
  // 键名含西、葡、法、德、意、日、韩、俄文（比对前去掉重音、转小写）
  const LABELS = [['origin', /^(产区|产地|产国|国家|原产地|原产国|地区|小产区|origin|region|country|origen|pais|region|procedencia|origem|regiao|origine|pays|herkunft|ursprung|land|anbaugebiet|paese|regione|産地|生産国|生産地|原産国|原産国名|地域|エリア|원산지|산지|지역|국가|생산지|происхождение|страна|регион)$/i],
    ['variety', /^(品种|豆种|树种|variety|varietal|cultivar|variedad|variedade|variete|sorte|varietat|varieta|品種|품종|сорт|разновидность)$/i],
    ['process', /^(处理法|处理方式|处理|加工方式|process|processing|proceso|procesamiento|processo|processamento|procede|traitement|aufbereitung|verarbeitung|lavorazione|精製|精製方法|精製法|プロセス|処理|가공|가공방식|가공법|프로세스|обработка|способ обработки)$/i],
    ['altitude', /^(海拔|种植海拔|altitude|elevation|altitud|altura|hohe|anbauhohe|altitudine|標高|고도|재배 고도|высота)$/i],
    ['roastLevel', /^(烘焙度|烘焙程度|焙度|roast|roast level|tueste|tostado|nivel de tueste|torra|torrefaction|rostung|rostgrad|tostatura|焙煎度|焙煎|로스팅|로스팅 포인트|로스팅 레벨|배전도|обжарка|степень обжарки)$/i],
    ['flavor', /^(风味|风味描述|风味特征|杯测风味|杯测|口感|flavou?r|flavou?r notes|tasting notes|notes|cup notes|notas|notas de cata|perfil|sabor|notas sensoriais|notes de degustation|aromes|geschmack|aromen|geschmacksnoten|noten|note|note di degustazione|gusto|フレーバー|味わい|テイスティングノート|風味|컵노트|컵 노트|향미|노트|플레이버|вкус|дескрипторы|ноты|профиль)$/i],
    ['farm', /^(庄园|农场|处理站|处理厂|合作社|生产者|producer|farm|finca|estate|washing station|station|cooperative|productor|productora|hacienda|cooperativa|estacion de lavado|fazenda|produtor|sitio|producteur|domaine|ferme|produzent|erzeuger|kooperative|produttore|fattoria|農園|生産者|農場|ウォッシングステーション|농장|생산자|워싱 스테이션|ферма|плантация)$/i]];
  // 烘焙日期这类键只用来占位，免得“Data de torra”里的“torra”被当成烘焙度（日期由 extract 处理）
  LABELS.unshift(['date', /^(烘焙日期|烘焙日|生产日期|roast date|roasted on|roasted|date roasted|fecha de tueste|fecha de tostado|tostado el|data de torra|torrado em|date de torrefaction|torrefie le|rostdatum|geröstet am|gerostet am|data di tostatura|tostato il|焙煎日|焙煎日時|로스팅 날짜|로스팅일|배전일|дата обжарки)$/i]);
  const CJK = /[぀-ヿ一-鿿가-힯]/;
  function labeled(text) {
    const o = {};
    for (const line of text.split('\n')) {
      // 一行里可能有多个“键：值”（“产区：耶加 品种：原生种”，增强识别还常把空格吃掉）。
      // 对每个冒号，从前文里找能对上键名的最长结尾（“Notes de dégustation”整体是一个键，不是“dégustation”）
      const keys = []; let from = 0;
      for (const c of line.matchAll(/[:：]/g)) {
        const pre = line.slice(from, c.index).replace(/\s+$/, '');
        const starts = [0];
        for (let i = 1; i < pre.length; i++) if (/[\s·|,，;；、.。]/.test(pre[i - 1]) || (CJK.test(pre[i]) && pre.length - i <= 8)) starts.push(i);
        for (const s of starts) {
          const key = V.deaccent(pre.slice(s).replace(/^[\s·|,，;；、.。]+/, '')).toLowerCase();
          if (!key) continue;
          const l = LABELS.find(([, re]) => re.test(key));
          if (l) { keys.push({ t: l[0], ks: from + s, ke: c.index }); from = c.index + 1; break; }
        }
      }
      keys.forEach((k, i) => {
        const v = line.slice(k.ke + 1, i + 1 < keys.length ? keys[i + 1].ks : line.length).replace(/^[\s:：]+|[\s·|,，;；、]+$/g, '');
        if (v && !o[k.t]) o[k.t] = v;
      });
    }
    // 烘焙度的值是日期、数字的不算
    if (o.roastLevel && /^\d/.test(o.roastLevel)) delete o.roastLevel;
    return o;
  }
  // 地址、厂家、执行标准等行与产地无关，先去掉，避免“中国上海”“Hergestellt in Deutschland”被认成产区
  const META = /地址|电话|制造商|生产商|生产企业|经销|委托|许可证|SC\d|执行标准|保质期|贮存|储存|配料|网址|www|http|邮编|客服|厂址|产品标准|食品生产|dirección|direccion|endereço|adresse|anschrift|indirizzo|tel[.:]|teléfono|hergestellt|importado|importé|importeur|importato|distribuido|distribué|vertrieb|住所|所在地|販売者|製造者|加工者|輸入者|주소|제조원|판매원|수입원|адрес|изготовитель|импортер/i;
  // 烘焙度：认到的写法 → 中文；更具体的写法放前面。日文 8 级焙煎按通行的对应关系归并
  const ROASTS = [
    ['极浅烘焙', /极浅烘焙?|极浅焙|ライトロースト|extra light/i],
    ['中浅烘焙', /浅中烘焙?|中浅烘焙?|浅中焙|中浅焙|light[- ]medium|medium[- ]light|シナモンロースト|中浅煎り|tueste medio[- ]claro|torra m[eé]dia[- ]clara/i],
    ['中深烘焙', /中深烘焙?|中深焙|medium[- ]dark|full city\+?|フルシティ(?:ロースト)?|中深煎り|중강배전|tueste medio[- ]oscuro|torra m[eé]dia[- ]escura/i],
    ['浅烘焙', /浅度?烘焙?|浅焙|北欧烘焙|nordic roast|light roast|filter roast|浅煎り|약배전|라이트 로스트|tueste claro|tueste ligero|tostado claro|torra clara|torr[eé]faction (?:claire|l[eé]g[eè]re)|helle röstung|röstgrad:?\s*hell|tostatura (?:chiara|leggera)|светл\S* обжарк/i],
    ['中烘焙', /中度?烘焙|中烘|中焙|medium roast|city\+? roast|omni roast|ミディアムロースト|ハイロースト|シティロースト|中煎り|중배전|미디엄 로스트|시티 로스트|tueste medio|tostado medio|torra m[eé]dia|torr[eé]faction moyenne|mittlere röstung|röstgrad:?\s*mittel|tostatura media|средн\S* обжарк/i],
    ['深烘焙', /深度?烘焙|深烘|深焙|重焙|dark roast|espresso roast|french roast|italian roast|フレンチロースト|イタリアンロースト|深煎り|강배전|다크 로스트|tueste oscuro|tostado oscuro|torra escura|torr[eé]faction fonc[eé]e|dunkle röstung|röstgrad:?\s*dunkel|tostatura scura|т[её]мн\S* обжарк/i],
  ];
  const roastOf = s => { for (const [zh, re] of ROASTS) { const m = String(s || '').match(re); if (m) return { zh, raw: m[0] }; } return null; };
  // 风味词：各语言 → 中文。更具体的放前面（“黑巧克力”先于“巧克力”）
  const FLAVORS = [
    ['牛奶巧克力', 'milk chocolate|chocolate con leche|chocolate ao leite|chocolat au lait|milchschokolade|cioccolato al latte|ミルクチョコレート|밀크 ?초콜릿|молочн\\S* шоколад'],
    ['黑巧克力', 'dark chocolate|chocolate negro|chocolate amargo|chocolat noir|zartbitter\\S*|dunkle schokolade|cioccolato fondente|ダークチョコレート|다크 ?초콜릿|т[её]мн\\S* шоколад'],
    ['巧克力', 'chocolate|chocolat|schokolade|cioccolato|チョコレート|チョコ|초콜릿|шоколад'],
    ['可可', 'cocoa|cacao|cacau|kakao|カカオ|코코아|카카오|какао'],
    ['焦糖', 'caramel|caramelo|karamell|caramello|キャラメル|카라멜|캐러멜|карамел\\S*'],
    ['太妃糖', 'toffee|トフィー|토피|тоффи'],
    ['红糖', 'brown sugar|panela|azúcar moren[ao]|açúcar mascavo|cassonade|sucre roux|brauner zucker|zucchero di canna|ブラウンシュガー|黒糖|흑설탕'],
    ['糖蜜', 'molasses|melaza|melaço|mélasse|melasse|melassa|モラセス|당밀|патока'],
    ['枫糖', 'maple|jarabe de arce|érable|ahorn|メープル|메이플|клен'],
    ['蜂蜜', 'honey|miel|honig|miele|ハチミツ|はちみつ|蜂蜜|꿀|м[её]д'],
    ['榛子', 'hazelnut|avellana|avelã|noisette|haselnuss|nocciola|ヘーゼルナッツ|헤이즐넛|фундук'],
    ['杏仁', 'almond|almendra|amêndoa|amande|mandel|mandorla|アーモンド|아몬드|миндал\\S*'],
    ['坚果', 'nutty|nuts|frutos secos|nueces|castanhas|noix|nüsse|nussig|frutta secca|ナッツ|견과류?|너티|ореховый|орех\\S*'],
    ['香草', 'vanilla|vainilla|baunilha|vanille|vaniglia|バニラ|바닐라|ванил\\S*'],
    ['肉桂', 'cinnamon|canela|cannelle|zimt|cannella|シナモン|시나몬|корица'],
    ['香料', 'spic(?:e|y|es)|especias|especiarias|épic(?:es|é)|gewürz\\S*|würzig|spezie|speziato|スパイス|스파이시|специи|пряный'],
    ['茉莉', 'jasmine|jazmín|jasmim|jasmin|gelsomino|ジャスミン|재스민|자스민|жасмин'],
    ['玫瑰', 'rose|rosa|ローズ|薔薇|장미|роза'],
    ['接骨木花', 'elderflower|flor de saúco|sabugueiro|sureau|holunderblüte|sambuco|エルダーフラワー|엘더플라워|бузина'],
    ['花香', 'floral|florales|fleuri|blumig|floreale|フローラル|플로럴|цветочн\\S*'],
    ['佛手柑', 'bergamot|bergamota|bergamote|bergamotte|bergamotto|ベルガモット|베르가못|бергамот'],
    ['青柠', 'lime|lima|citron vert|limette|ライム|라임|лайм'],
    ['柠檬', 'lemon|limón|limão|citron|zitrone|limone|レモン|레몬|лимон'],
    ['橘子', 'tangerine|mandarin|mandarina|tangerina|mandarine|mandarino|みかん|蜜柑|귤|мандарин'],
    ['葡萄柚', 'grapefruit|pomelo|toranja|pamplemousse|pompelmo|グレープフルーツ|자몽|грейпфрут'],
    ['橙', 'orange|naranja|laranja|arancia|オレンジ|오렌지|апельсин'],
    ['柑橘', 'citrus|cítric[oa]s?|agrumes|zitrus|agrumi|シトラス|시트러스|цитрус\\S*'],
    ['水蜜桃', 'peach|durazno|melocotón|pêssego|pêche|pfirsich|pesca|ピーチ|복숭아|персик'],
    ['杏', 'apricot|albaricoque|damasco|abricot|aprikose|albicocca|アプリコット|살구|абрикос'],
    ['核果', 'stone fruit|fruta de hueso|fruits à noyau|steinobst|ストーンフルーツ|스톤 ?프루트|косточков\\S*'],
    ['李子', 'plum|ciruela|ameixa|prune|pflaume|prugna|プラム|자두|слива'],
    ['樱桃', 'cherry|cereza|cereja|cerise|kirsche|ciliegia|チェリー|체리|вишня'],
    ['草莓', 'strawberry|fresa|morango|fraise|erdbeere|fragola|ストロベリー|苺|딸기|клубника'],
    ['覆盆子', 'raspberry|frambuesa|framboesa|framboise|himbeere|lampone|ラズベリー|라즈베리|малина'],
    ['蓝莓', 'blueberry|arándano|mirtilo|myrtille|blaubeere|heidelbeere|mirtillo|ブルーベリー|블루베리|черника'],
    ['黑莓', 'blackberry|mora|amora|mûre|brombeere|ブラックベリー|블랙베리|ежевика'],
    ['黑醋栗', 'blackcurrant|black currant|cassis|grosella negra|johannisbeere|ribes nero|カシス|블랙커런트|смородина'],
    ['红色莓果', 'red fruits?|red berr(?:y|ies)|frutos rojos|frutas vermelhas|fruits rouges|rote früchte|frutti rossi|レッドベリー|레드 ?베리|красные ягоды'],
    ['葡萄', 'grape|uva|traube|ブドウ|葡萄|포도|виноград'],
    ['青苹果', 'green apple|manzana verde|maçã verde|pomme verte|grüner apfel|mela verde|青リンゴ|グリーンアップル|청사과|зел[её]ное яблоко'],
    ['苹果', 'apple|manzana|maçã|pomme|apfel|mela|リンゴ|アップル|사과|яблок\\S*'],
    ['梨', 'pear|pera|poire|birne|洋梨|груша'],
    ['菠萝', 'pineapple|piña|abacaxi|ananas|パイナップル|파인애플|ананас'],
    ['芒果', 'mango|mangue|マンゴー|망고|манго'],
    ['百香果', 'passion ?fruit|maracuyá|maracujá|fruit de la passion|maracuja|frutto della passione|パッションフルーツ|패션 ?프루트|маракуйя'],
    ['荔枝', 'lychee|litchi|lichi|lichia|litschi|ライチ|리치|личи'],
    ['热带水果', 'tropical fruits?|frutas tropicales|frutas tropicais|fruits tropicaux|tropische früchte|frutta tropicale|トロピカルフルーツ|열대 ?과일|тропическ\\S* фрукт\\S*'],
    ['无花果', 'fig|higo|figo|figue|feige|fico|イチジク|무화과|инжир'],
    ['椰子', 'coconut|coco|noix de coco|kokos|cocco|ココナッツ|코코넛|кокос'],
    ['红茶', 'black tea|té negro|chá preto|thé noir|schwarztee|tè nero|紅茶|红茶|홍차|ч[её]рный чай'],
    ['绿茶', 'green tea|té verde|chá verde|thé vert|grüner tee|tè verde|緑茶|绿茶|녹차|зел[её]ный чай'],
    ['乌龙茶', 'oolong|ウーロン|우롱|улун'],
    ['红酒', 'wine|winey|vino|vinho|vin|vineux|wein|vinoso|ワイン|와인|вин\\S*'],
    ['烟草', 'tobacco|tabaco|tabac|tabak|tabacco|タバコ|담배|табак'],
    ['木质', 'woody|madera|amadeirado|boisé|holzig|legnoso|ウッディ|우디|древесн\\S*'],
    ['草本', 'herbal|herbáceo|herbacé|kräuter\\S*|erbaceo|ハーブ|허브|травян\\S*'],
    ['薄荷', 'mint|menta|hortelã|menthe|minze|ミント|민트|мята'],
    ['姜', 'ginger|jengibre|gengibre|gingembre|ingwer|zenzero|ジンジャー|생강|имбир\\S*'],
    ['甘蔗', 'sugar ?cane|caña de azúcar|cana-de-açúcar|canne à sucre|zuckerrohr|サトウキビ|사탕수수|сахарн\\S* тростник'],
    ['奶油', 'creamy|cremoso|crémeux|cremig|クリーミー|크리미|сливочн\\S*'],
  ].map(([zh, alt]) => [zh, new RegExp('(?<![A-Za-zÀ-ɏЀ-ӿ])(?:' + alt + ')(?![A-Za-zÀ-ɏЀ-ӿ])', 'iu')]);   // 只在拉丁、西里尔字母旁要求词边界：日文、韩文不用空格分词
  // 外文风味描述 → 中文风味词（按原文顺序）；中文描述原样保留
  function flavorZh(s) {
    if (!s || (/[一-鿿]{2}/.test(s) && !/[぀-ヿ가-힯]/.test(s))) return '';
    let rest = s; const hits = [];
    for (const [zh, re] of FLAVORS) { const m = rest.match(re); if (m) { hits.push([m.index, zh]); rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length); } }
    return hits.sort((a, b) => a[0] - b[0]).map(h => h[1]).join('、');
  }
  let ONAMES = null;
  function bagGuess(text) {
    text = V.t2s(text);
    const c = coffeeCandidates(), ex = V.extract(text), lb = labeled(text);
    const clean = text.split('\n').filter(l => !META.test(l)).join('\n');
    // 风味行先拿出来：里面的“honey”“natural”等词不能算处理法
    const flavor = lb.flavor || '';
    const body = flavor ? clean.replace(flavor, ' ') : clean;
    let om = V.match(body, c.o, { min: 6 });
    // “中国”常出现在厂家地址或“中国烘焙”里：有别的产区时排到后面
    if (om.length > 1 && om[0].item.x.id === 'china' && !om[0].item.region) om = om.slice(1).concat(om[0]);
    if (!ONAMES) { ONAMES = new Set(); c.o.forEach(x => x.names.forEach(n => ONAMES.add(V.normEn(n) || V.normZh(n)))); }
    // 有的品种与产地同名（Colombia、Lempira、Blue Mountain……），名字只是产地时不算品种
    const vm = V.match(body, c.vr, { min: 6 }).filter(m => !ONAMES.has(V.normEn(m.hit) || V.normZh(m.hit)));
    // 处理法不做英文模糊匹配：“Dry Process”去掉通用词后只剩 PROCESS，会误配任何“Process:”
    const pm = V.match(body, c.pr, { min: 4, fuzzy: false });
    // 文字里明确写了国家时，别的国家的同名小产区排后面（“Finca El Paraíso, Colombia”不是洪都拉斯的 El Paraíso 产区）
    const named = new Set(om.filter(m => !m.item.region && m.item.x.id !== 'china').map(m => m.item.x.id));
    if (om[0] && named.size && !named.has(om[0].item.x.id)) { const k = om.findIndex(m => named.has(m.item.x.id)); if (k > 0) om = [om[k], ...om.filter((_, i) => i !== k)]; }
    // 国家名得分常比小产区高：同一国家有小产区匹配时用小产区那条
    if (om[0] && !om[0].item.region) { const r = om.find(m => m.item.x.id === om[0].item.x.id && m.item.region); if (r) om = [r, ...om.filter(m => m !== r)]; }
    // 处理法可以叠加（如“厌氧 日晒”）；被更具体的名称包含的去掉（“厌氧”⊂“双重厌氧”，“蜜处理”被“红蜜”取代）
    let procs = uniq(pm.map(m => m.item));
    procs = procs.filter(p => !procs.some(q => q !== p && (q.includes(p) || (p === '蜜处理' && /蜜$/.test(q)) || (p === '水洗' && q === '半水洗'))));
    const jarc = body.match(/(?<!\d)(741(?:10|12|58)|74140|74165)(?!\d)/g);
    const org = om[0] && om[0].item;
    // 多个品种（如“SL28, SL34”）按在文字里出现的顺序列出，最多 3 个；被更具体的名称包含的去掉（“波旁”⊂“粉红波旁”）
    const up = V.deaccent(body).toUpperCase(), pos = m => { const i = up.indexOf(V.deaccent(String(m.hit)).toUpperCase()); return i < 0 ? 1e9 : i; };
    let vars = uniq(vm.slice(0, 4).sort((a, b) => pos(a) - pos(b)).map(m => m.item.zh.split('/')[0]));
    vars = vars.filter(v => !vars.some(w => w !== v && w.includes(v))).slice(0, 3);
    const g = {
      origin: org ? org.x.zh : '', region: org ? org.region : '',
      variety: vars.length ? vars.join(' ') : jarc ? uniq(jarc).join(' ') : (lb.variety || ''),
      process: procs.slice(0, 3).join(' ') || lb.process || '',
      roast: ex.date || '', weight: ex.weight || null, altitude: ex.altitude || lb.altitude || '',
    };
    // 烘焙度统一成中文；原文不是中文时括号里附上原文
    const rl = roastOf(lb.roastLevel) || roastOf(body);
    if (rl) g.roastLevel = rl.zh + (/[一-鿿]/.test(rl.raw) && !/[぀-ヿ]/.test(rl.raw) ? '' : `（${rl.raw}）`);
    else if (lb.roastLevel) g.roastLevel = lb.roastLevel.slice(0, 20);
    if (!g.origin && lb.origin) g.origin = lb.origin;
    // 外文风味翻成中文风味词，后面附原文
    if (flavor) { const zh = flavorZh(flavor); g.notes = '风味：' + (zh ? `${zh}（原文：${flavor}）` : flavor); }
    let farm = lb.farm || ((body.match(/[一-龥A-Za-zァ-ヶー]{2,16}(?:庄园|农场|处理站|处理厂|合作社|農園|農場)|[가-힣A-Za-z ]{2,16}농장/) || body.match(/(?:Finca|Hacienda|Fazenda|S[ií]tio|Estate|Domaine)\s+\p{Lu}[\p{L}\d'’\- ]{2,24}|\p{Lu}[\p{L}'’\-]{2,20}(?:\s\p{Lu}[\p{L}'’\-]{2,20})?\s(?:Estate|Farm|Washing Station|Cooperative)/u) || [])[0]) || '';
    // OCR 常把“巴拿马 波奎特 翡翠庄园”连成一串：去掉已认出的国家、产区名
    if (org) [org.x.zh, org.region, ...(ORIGIN_ALIAS[org.x.id] || []), ...(REGION_ALIAS[org.region] || [])].filter(Boolean).forEach(n => { farm = farm.split(n).join(''); });
    if (farm.trim().length >= 2) g.farm = farm.trim();
    if (/拼配|blend|mezcla|assemblage|mischung|miscela|ブレンド|블렌드|смесь/i.test(body)) g.blend = true;
    const grade = body.match(/\b(G[1-5]|AA|AB|PB|SHB|SHG|EP|Supremo|Excelso)\b/);
    g.name = [g.origin, g.region, g.farm, g.variety, grade && grade[1], g.process].filter(Boolean).join(' ') + (g.blend ? ' 拼配' : '');
    return { g, om, vm, pm };
  }
  let LAST_GUESS = null;
  function scanBag() {
    api.scanFlow({
      title: '拍豆袋识别', hint: '对准豆袋上的产区、处理法、烘焙日期拍清楚。识别在本机完成，照片不上传。',
      onText: text => {
        const { g, om } = bagGuess(text); LAST_GUESS = g;
        const row = (l, v) => v ? `<dt>${l}</dt><dd>${esc(String(v))}</dd>` : '';
        const any = Object.entries(g).some(([k, v]) => v && k !== 'name');
        return (any ? `<div class="card" style="margin:0 0 10px"><h3>识别结果</h3><dl class="kv">${row('产区', g.origin)}${row('小产区', g.region)}${row('庄园/处理站', g.farm)}${row('品种', g.variety)}${row('处理法', g.process)}${row('烘焙度', g.roastLevel)}${row('烘焙日期', g.roast)}${row('重量', g.weight && g.weight + ' g')}${row('海拔', g.altitude)}${row('风味', g.notes && g.notes.replace(/^风味：/, ''))}</dl>
          <button class="btn primary block" data-act="c-beanfromscan" style="margin-top:10px">${ic('plus')}用这些信息添加豆子</button></div>` : '')
          + (om.filter(m => m.item.x.id !== (om[0] && om[0].item.x.id)).length ? `<p class="faint small">也可能是：${uniq(om.filter(m => m.item.x.id !== om[0].item.x.id).map(m => m.item)).slice(0, 4).map(it => `<a href="#/c/origin/${it.x.id}">${esc(it.x.zh)}${it.region ? ' ' + esc(it.region) : ''}</a>`).join('、')}</p>` : '')
          + (!any ? `<button class="btn block" data-act="c-beanfromscan">仍然用这张照片手动添加</button>` : '');
      },
      onBarcode: code => { const b = S.beans.find(x => x.barcode === code); if (b) { closeSheet(); setTimeout(() => beanSheet(b.id), 230); } else { closeSheet(); setTimeout(() => beanSheet(null, { barcode: code, _file: api.scanFile() }), 230); } },
    });
  }
  act('c-beanfromscan', () => { const g = LAST_GUESS || {}; closeSheet(); setTimeout(() => beanSheet(null, Object.assign({}, g, { _file: api.scanFile(), _scanned: true })), 230); });
  act('c-scanbag', () => scanBag());
  act('c-scan', () => api.scanFlow({
    title: '识图查找', hint: '拍菜单、豆袋、书页或器具上的文字，找出相关的冲煮法、饮品、产区与术语。',
    onText: text => {
      const c = coffeeCandidates();
      const om = V.match(text, c.o, { min: 6 }).slice(0, 6), am = V.match(text, c.all, { min: 6 }).slice(0, 24);
      return (om.length ? `<div class="fgroup"><h4>产区</h4>${om.map(m => `<a class="ing-item" href="#/c/origin/${m.item.x.id}"><span><b>${esc(m.item.x.zh)}</b>${m.item.region ? ' · ' + esc(m.item.region) : ''}</span><span>›</span></a>`).join('')}</div>` : '')
        + (am.length ? `<div class="fgroup"><h4>找到</h4>${am.map(m => `<a class="ing-item" href="${m.item[2]}"><span><span class="tag gold">${m.item[0]}</span> ${esc(m.item[1].slice(0, 60))}</span><span>›</span></a>`).join('')}</div>` : '');
    },
    onBarcode: code => { const b = S.beans.find(x => x.barcode === code); if (b) { closeSheet(); setTimeout(() => beanSheet(b.id), 230); } else toast('还没有登记这个条码的豆子'); },
  }));

  // ---------------------------------------------------------------- 工具：粉水比
  route(/^\/c\/tool\/ratio$/, () => {
    after(() => {
      const g = n => $('#r' + n);
      const upd = src => {
        let d = num(g('Dose').value), r = num(g('Ratio').value), w = num(g('Water').value);
        if (src === 'water' && d && w) { r = Math.round(w / d * 10) / 10; g('Ratio').value = r; }
        else if (src === 'ratioFromWater' && r && w) { d = Math.round(w / r * 10) / 10; g('Dose').value = d; }
        else if (d && r) { w = Math.round(d * r); g('Water').value = w; }
        const ice = num(g('Ice').value) || 0;
        $('#rOut').innerHTML = d && r ? `热水 <b>${Math.round((w || d * r) * (1 - ice / 100))} g</b>${ice ? ` + 冰 <b>${Math.round((w || d * r) * ice / 100)} g</b>` : ''} · 预计成品约 ${Math.round((w || d * r) - d * 2)} g（粉吸水约 2 倍粉重，估算）` : '';
      };
      g('Dose').oninput = () => upd('dose'); g('Ratio').oninput = () => upd('ratio'); g('Water').oninput = () => upd('water'); g('Ice').oninput = () => upd('ratio');
      $$('[data-preset]').forEach(b => b.onclick = () => { g('Ratio').value = b.dataset.preset; upd('ratio'); });
      upd('ratio');
    });
    const presets = METHODS.map(m => [m.zh, baseOf(m).ratio]).filter(x => x[1]).slice(0, 12);
    return topbar('粉水比计算器') + `<div class="card"><div class="lgrid">
      <label>粉量 g<input class="txt" id="rDose" inputmode="decimal" data-step="0.5" data-min="1" value="15"></label>
      <label>比例 1:<input class="txt" id="rRatio" inputmode="decimal" data-step="0.5" data-min="1" value="16"></label>
      <label>总水量 g<input class="txt" id="rWater" inputmode="decimal" data-step="5" data-min="0" data-start="240"></label>
      <label>冰占比 %<input class="txt" id="rIce" inputmode="decimal" data-step="5" data-min="0" data-max="80" value="0" placeholder="冰手冲常见 30–40"></label></div>
      <p id="rOut" style="margin:12px 0 0;color:var(--gold2)"></p><p class="faint small">改粉量或比例会算水量；改水量会反算比例。</p></div>
      <div class="card"><h3>各冲煮法常用比例</h3><div class="chips">${presets.map(([n, r]) => `<button class="chip sm" data-preset="${r}">${esc(n)} 1:${r}</button>`).join('')}</div></div>`;
  }, 'c-brew');

  // ---------------------------------------------------------------- 工具：萃取率（含冲煮控制图）
  route(/^\/c\/tool\/ey$/, () => {
    const ex = B.extraction || {};
    const [eyLo, eyHi] = toArr(ex.eyRange).length === 2 ? ex.eyRange : [18, 22];
    after(() => {
      const upd = () => {
        const t = num($('#eT').value), w = num($('#eW').value), d = num($('#eD').value);
        const ey = t && w && d ? t * w / d : null;
        $('#eOut').innerHTML = ey ? `萃取率 <b style="font-size:22px">${fmt(ey)}%</b>　${ey < eyLo ? '<span style="color:var(--warn)">偏低：萃取不足，可研磨调细或提高水温</span>' : ey > eyHi ? '<span style="color:var(--red)">偏高：过度萃取，可研磨调粗或降温</span>' : '<span style="color:var(--ok)">落在 ' + eyLo + '–' + eyHi + '% 理想区间</span>'}` : '';
        $('#eChart').innerHTML = controlChart(t, ey, eyLo, eyHi);
      };
      ['eT', 'eW', 'eD'].forEach(i => $('#' + i).oninput = upd); upd();
    });
    return topbar('萃取率计算器') + `<div class="card"><p class="faint" style="margin:-2px 0 10px">${esc(ex.formula || 'EY% = TDS% × 咖啡液重量 ÷ 咖啡粉重量')}</p><div class="lgrid">
      <label>TDS %<input class="txt" id="eT" inputmode="decimal" value="1.35"></label><label>咖啡液重 g<input class="txt" id="eW" inputmode="decimal" value="260"></label>
      <label class="span2">咖啡粉 g<input class="txt" id="eD" inputmode="decimal" value="20"></label></div><p id="eOut" style="margin:12px 0 0"></p></div>
      <div class="card"><h3>冲煮控制图</h3><div id="eChart"></div><p class="faint small" style="margin:6px 0 0">横轴为萃取率，纵轴为浓度（TDS）。方框为常见的理想区间（萃取 ${eyLo}–${eyHi}%，手冲浓度 1.15–1.45%，出自知识库一页速查）。</p></div>
      ${(ex.variables || []).length ? `<div class="card"><h3>变量怎么影响萃取</h3>${list(ex.variables, v => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none">${esc(v.name)}</b><span class="muted small" style="text-align:right">${esc(txt(v.effect))}</span></div>`)}</div>` : ''}
      ${(ex.grindChart || []).length ? `<div class="card"><h3>研磨对照</h3>${list(ex.grindChart, g => `<div class="ing-item"><b>${esc(g.method)}</b><span class="muted small" style="text-align:right">${esc([g.grind, g.microns].filter(Boolean).join(' · '))}</span></div>`)}</div>` : ''}
      <a class="card" href="#/c/read/10" style="display:block;color:inherit"><b>阅读全文：研磨与萃取原理</b></a>`;
  }, 'c-brew');
  function controlChart(tds, ey, lo, hi) {
    const W = 320, H = 220, x0 = 14, x1 = 26, y0 = 0.9, y1 = 1.7;
    const X = v => 36 + (v - x0) / (x1 - x0) * (W - 50), Y = v => H - 28 - (v - y0) / (y1 - y0) * (H - 44);
    let g = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:420px"><rect x="${X(lo)}" y="${Y(1.45)}" width="${X(hi) - X(lo)}" height="${Y(1.15) - Y(1.45)}" fill="rgba(210,154,92,.18)" stroke="var(--gold)" stroke-dasharray="4 3"/>`;
    for (let v = x0; v <= x1; v += 2) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${Y(y0)}" y2="${Y(y1)}" stroke="var(--line)"/><text x="${X(v)}" y="${H - 10}" font-size="10" fill="var(--text3)" text-anchor="middle">${v}%</text>`;
    for (let v = 1.0; v <= 1.7; v += 0.1) g += `<line x1="${X(x0)}" x2="${X(x1)}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="30" y="${Y(v) + 3}" font-size="10" fill="var(--text3)" text-anchor="end">${v.toFixed(1)}</text>`;
    g += `<text x="${(X(lo) + X(hi)) / 2}" y="${Y(1.45) - 4}" font-size="10" fill="var(--gold2)" text-anchor="middle">理想区</text>`;
    if (tds && ey) g += `<circle cx="${X(Math.max(x0, Math.min(x1, ey)))}" cy="${Y(Math.max(y0, Math.min(y1, tds)))}" r="6" fill="var(--red)" stroke="#fff" stroke-width="2"/>`;
    return g + '</svg>';
  }

  // ---------------------------------------------------------------- 工具：口味诊断
  route(/^\/c\/tool\/diag$/, () => {
    const D = (B.diagnosis || []).length ? B.diagnosis : [];
    return topbar('口味诊断') + `<p class="muted" style="margin-top:-6px">喝到了什么？点一下看最可能的原因和先动哪个变量。</p>
      <div class="list">${D.map((d, k) => `<details class="card" style="margin:0"><summary style="font-weight:600;cursor:pointer">${esc(d.taste)}</summary>
        <p class="small" style="margin:8px 0 4px">最可能：<b style="color:var(--gold2)">${esc(d.cause || '')}</b></p>
        <ol class="steps">${toArr(d.fix).map(f => `<li>${esc(txt(f))}</li>`).join('')}</ol></details>`).join('') || '<div class="empty">诊断资料加载中</div>'}</div>
      <p class="faint small" style="margin-top:12px">一次只动一个变量，记下结果再动下一个。</p>
      <a class="card" href="#/c/espresso" style="display:block;color:inherit;margin-top:8px"><b>意式浓缩出品问题</b><div class="faint">流速、口感、油脂的调试表</div></a>`;
  }, 'c-brew');

  // ---------------------------------------------------------------- 工具：咖啡因
  const CAF = K.caffeine || {};
  function cafDrinks() { return toArr(CAF.drinks).map(d => ({ name: d.name, mg: Array.isArray(d.range) ? (d.range[0] + d.range[1]) / 2 : num(d.mg) })).filter(d => d.mg); }
  function caffeineNow(at = Date.now()) {
    const hl = S.set.halfLife || 5, start = new Date(); start.setHours(0, 0, 0, 0);
    let today = 0, body = 0;
    S.caff = S.caff.filter(c => at - c.t < 3 * 864e5);
    for (const c of S.caff) { if (c.t >= start.getTime()) today += c.mg; if (c.t <= at) body += c.mg * Math.pow(0.5, (at - c.t) / 36e5 / hl); }
    return { today, body };
  }
  act('c-cafadd', el => { S.caff.unshift({ t: Date.now(), name: el.dataset.name, mg: num(el.dataset.mg) || 0 }); save(); toast(`已记录 ${el.dataset.name}`); if (location.hash.includes('caffeine')) render(); });
  act('c-cafdel', el => { S.caff.splice(+el.dataset.k, 1); save(); render(); });
  route(/^\/c\/tool\/caffeine$/, () => {
    const now = caffeineNow(), limits = toArr(CAF.limits);
    const bed = S.set.bed || '23:00', [bh, bm] = bed.split(':').map(Number), bedT = new Date(); bedT.setHours(bh, bm, 0, 0); if (bedT < Date.now()) bedT.setDate(bedT.getDate() + 1);
    const atBed = caffeineNow(bedT.getTime()).body;
    after(() => {
      $('#cBed').onchange = e => { S.set.bed = e.target.value; save(); render(); };
      $('#cHl').onchange = e => { S.set.halfLife = num(e.target.value) || 5; save(); render(); };
      $('#cLim').onchange = e => { S.set.limit = num(e.target.value) || 400; save(); render(); };
      $('#cAdd').onclick = () => { const n = $('#cName').value.trim() || '自定义', mg = num($('#cMg').value); if (!mg) return toast('请填写毫克数'); S.caff.unshift({ t: Date.now(), name: n, mg }); save(); render(); };
    });
    const pct = Math.min(100, now.today / S.set.limit * 100);
    return topbar('咖啡因') + `<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="big-num">${Math.round(now.today)}<small> mg</small></div><div class="faint">今天累计 · 上限 ${S.set.limit} mg</div></div>
      <div style="text-align:right"><div class="big-num" style="font-size:22px">${Math.round(now.body)}<small> mg</small></div><div class="faint">此刻体内约</div></div></div>
      <div class="meter" style="margin-top:10px;height:10px"><i style="width:${pct}%;background:${pct > 90 ? 'var(--red)' : 'var(--gold)'}"></i></div>
      <p class="small" style="margin:10px 0 0">到 <input type="time" id="cBed" value="${bed}" style="background:var(--card2);border:1px solid var(--line);border-radius:8px;padding:2px 6px"> 睡觉时，体内约剩 <b style="color:var(--gold2)">${Math.round(atBed)} mg</b></p>
      ${cafChart(bedT.getTime())}</div>
      <div class="card"><h3>记一杯</h3><div class="chips" style="margin-bottom:10px">${cafDrinks().map(d => `<button class="chip sm" data-act="c-cafadd" data-name="${esc(d.name)}" data-mg="${d.mg}">${esc(d.name)} · ${Math.round(d.mg)}mg</button>`).join('') || '<span class="faint">资料加载中</span>'}</div>
        <div class="row"><input class="txt grow" id="cName" placeholder="名称"><input class="txt" id="cMg" inputmode="decimal" placeholder="mg" style="width:80px"><button class="btn" id="cAdd">添加</button></div></div>
      ${S.caff.length ? `<div class="card"><h3>最近记录</h3>${S.caff.slice(0, 20).map((c, k) => `<div class="ing-item"><span>${esc(c.name)} <span class="faint">${new Date(c.t).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></span><span class="row">${Math.round(c.mg)} mg<button class="del" data-act="c-cafdel" data-k="${k}">${ic('close')}</button></span></div>`).join('')}</div>` : ''}
      <div class="card"><h3>设置</h3><div class="lgrid"><label>每日上限<select class="txt" id="cLim">${(limits.filter(l => num(l.mg)).length ? limits.filter(l => num(l.mg)) : [{ who: '健康成人', mg: 400 }]).map(l => `<option value="${l.mg}" ${S.set.limit == l.mg ? 'selected' : ''}>${esc(l.who)} ${l.mg}mg</option>`).join('')}</select></label>
        <label>半衰期（小时）<select class="txt" id="cHl">${[3, 4, 5, 6, 7].map(h => `<option ${S.set.halfLife == h ? 'selected' : ''}>${h}</option>`).join('')}</select></label></div>
        <p class="faint small" style="margin:8px 0 0">半衰期${esc(CAF.halfLife ? '约 ' + CAF.halfLife : '因人而异')}。估算仅供参考，不构成医疗建议。</p></div>
      ${limits.length ? `<div class="card"><h3>建议摄入量</h3>${limits.map(l => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none;max-width:45%">${esc(l.who)}</b><span class="muted small" style="text-align:right">${esc(num(l.mg) ? l.mg + ' mg' : '')}${l.note ? ` ${esc(txt(l.note))}` : ''}${l.src ? `<br><span class="faint">${esc(txt(l.src))}</span>` : ''}</span></div>`).join('')}</div>` : ''}
      ${toArr(CAF.myths).length ? `<div class="card"><h3>常见误区</h3>${list(CAF.myths, t => `<p class="story small" style="margin:0 0 6px">· ${esc(txt(t))}</p>`)}</div>` : ''}
      <a class="card" href="#/c/read/20" style="display:block;color:inherit"><b>阅读全文：咖啡与健康</b><div class="faint">含证据等级</div></a>`;
  }, 'c-home');
  function cafChart(bedT) {
    const W = 320, H = 110, t0 = Date.now() - 6 * 36e5, t1 = Math.max(bedT, Date.now()) + 2 * 36e5;
    const pts = []; let mx = 50;
    for (let t = t0; t <= t1; t += 15 * 6e4) { const v = caffeineNow(t).body; mx = Math.max(mx, v); pts.push([t, v]); }
    const X = t => 8 + (t - t0) / (t1 - t0) * (W - 16), Y = v => H - 18 - v / mx * (H - 30);
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:10px"><path d="M${pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L')}" fill="none" stroke="var(--gold)" stroke-width="2"/>
      <line x1="${X(Date.now())}" x2="${X(Date.now())}" y1="6" y2="${H - 18}" stroke="var(--text3)" stroke-dasharray="3 3"/><text x="${X(Date.now())}" y="${H - 5}" font-size="10" fill="var(--text3)" text-anchor="middle">现在</text>
      <line x1="${X(bedT)}" x2="${X(bedT)}" y1="6" y2="${H - 18}" stroke="var(--blue)" stroke-dasharray="3 3"/><text x="${X(bedT)}" y="${H - 5}" font-size="10" fill="var(--blue)" text-anchor="middle">睡觉</text></svg>`;
  }

  // ---------------------------------------------------------------- 工具：风味轮
  const WHEEL = toArr(K.flavorWheel);
  const WCOL = ['#d24b5a', '#e07a3c', '#d9a23a', '#9cb43c', '#4aa37a', '#3b8fb0', '#7a5fb0', '#b0527a', '#8a6a4a', '#5a7a8a'];
  let wheelSel = [];
  route(/^\/c\/tool\/wheel$/, () => {
    after(() => $$('#wheel [data-w], [data-wx]').forEach(p => p.addEventListener('click', () => { const w = p.dataset.w || p.dataset.wx; wheelSel = wheelSel.includes(w) ? wheelSel.filter(x => x !== w) : [...wheelSel, w]; drawSel(); p.classList.toggle('sel'); })));
    const drawSel = () => { $('#wSel').innerHTML = wheelSel.length ? wheelSel.map(w => `<span class="chip sm on">${esc(w)}</span>`).join('') + `<button class="chip sm" id="wCopy">复制</button><button class="chip sm" id="wClr">清空</button>` : '<span class="faint">点风味轮上的词，组成你的描述</span>'; const c = $('#wCopy'); c && (c.onclick = () => { try { navigator.clipboard.writeText(wheelSel.join('、')); toast('已复制'); } catch (e) { } }); const x = $('#wClr'); x && (x.onclick = () => { wheelSel = []; render(); }); };
    after(drawSel);
    return topbar('风味轮') + (WHEEL.length ? `<div class="card" style="padding:8px">${wheelSvg()}</div><div class="chips" id="wSel" style="margin:10px 0"></div>
      <div class="card"><h3>分类与词汇</h3>${WHEEL.map((c, i) => `<details class="cat-block"><summary><span><i class="wdot" style="background:${c.color || WCOL[i % WCOL.length]}"></i>${esc(c.zh)} <span class="faint">${esc(c.en || '')}</span></span><span>›</span></summary>
        ${toArr(c.children).map(s => `<div class="small" style="margin:4px 0 8px"><b>${esc(s.zh)}</b> <span class="faint">${esc(s.en || '')}</span>${toArr(s.children).length ? '：' + toArr(s.children).map(x => esc(x.zh + (x.en ? ` ${x.en}` : ''))).join('、') : ''}</div>`).join('')}
        ${toArr(c.examples).length ? `<div class="chips" style="margin:4px 0 10px">${toArr(c.examples).map(x => `<button class="chip sm" data-wx="${esc(x.zh)}">${esc(x.zh)} <span class="faint">${esc(x.en || '')}</span></button>`).join('')}</div>` : ''}</details>`).join('')}</div>
      <p class="faint small">词汇整理自知识库第 13 章对 SCA 风味轮（2016）的介绍；轮盘图形为 Pine 自行绘制，并非 SCA 官方图。部分外圈词只有英文原文，中文为直译。</p>
      <a class="card" href="#/c/read/13" style="display:block;color:inherit"><b>阅读全文：风味轮与感官品鉴</b><div class="faint">使用风味轮的三条纪律</div></a>` : '<div class="empty">风味轮资料加载中</div>');
  }, 'c-home');
  function wheelSvg() {
    const R = [40, 92, 140, 160], cx = 165, cy = 165;
    const arc = (r0, r1, a0, a1) => { const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]; const L = a1 - a0 > Math.PI ? 1 : 0; const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0); return `M${x0},${y0}A${r1},${r1} 0 ${L} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${L} 0 ${x3},${y3}Z`; };
    const leaves = c => Math.max(1, toArr(c.children).reduce((s, x) => s + Math.max(1, toArr(x.children).length), 0));
    const total = WHEEL.reduce((s, c) => s + leaves(c), 0);
    let a = -Math.PI / 2, out = '';
    const label = (r, a0, a1, t, size) => { const am = (a0 + a1) / 2, x = cx + r * Math.cos(am), y = cy + r * Math.sin(am); let deg = am * 180 / Math.PI; if (deg > 90 && deg < 270) deg -= 180; return (a1 - a0) * r > size * 1.2 ? `<text x="${x}" y="${y}" font-size="${size}" fill="#fff" text-anchor="middle" dominant-baseline="middle" transform="rotate(${deg} ${x} ${y})" pointer-events="none">${esc(t)}</text>` : ''; };
    WHEEL.forEach((c, i) => {
      const col = c.color || WCOL[i % WCOL.length], span = leaves(c) / total * Math.PI * 2, a0 = a;
      out += `<path d="${arc(R[0], R[1], a0, a0 + span)}" fill="${col}" stroke="var(--card)" stroke-width="1" data-w="${esc(c.zh)}" class="wseg"/>` + label((R[0] + R[1]) / 2, a0, a0 + span, c.zh, 11);
      let b = a0;
      toArr(c.children).forEach(s => {
        const sp = Math.max(1, toArr(s.children).length) / leaves(c) * span;
        out += `<path d="${arc(R[1], R[2], b, b + sp)}" fill="${col}" opacity=".82" stroke="var(--card)" stroke-width="1" data-w="${esc(s.zh)}" class="wseg"/>` + label((R[1] + R[2]) / 2, b, b + sp, s.zh, 9);
        let cc = b;
        toArr(s.children).forEach(x => { const xs = sp / toArr(s.children).length; out += `<path d="${arc(R[2], R[3], cc, cc + xs)}" fill="${col}" opacity=".6" stroke="var(--card)" stroke-width=".6" data-w="${esc(x.zh)}" class="wseg"><title>${esc(x.zh)}</title></path>`; cc += xs; });
        b += sp;
      });
      a += span;
    });
    return `<svg id="wheel" viewBox="0 0 330 330" style="width:100%;max-width:420px;display:block;margin:0 auto">${out}<circle cx="${cx}" cy="${cy}" r="${R[0] - 2}" fill="var(--card)"/><text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="var(--text2)">风味轮</text></svg>`;
  }

  // ---------------------------------------------------------------- 工具：杯测表
  const CUP = K.cupping || {};
  route(/^\/c\/tool\/cupping$/, () => {
    const form = toArr(CUP.form);
    after(() => {
      const upd = () => { let t = 0; $$('[data-cs]').forEach(i => { t += num(i.value) || 0; i.nextElementSibling.textContent = i.value; }); $('#cupTot').textContent = fmt(t); };
      $$('[data-cs]').forEach(i => i.oninput = upd); upd();
      $('#cupSave').onclick = () => { const o = { id: uid(), date: today(), name: $('#cupName').value.trim() || '未命名样品', scores: {}, notes: $('#cupNotes').value.trim(), total: 0 }; $$('[data-cs]').forEach(i => { o.scores[i.dataset.cs] = num(i.value); o.total += num(i.value) || 0; }); S.cups.unshift(o); save(); toast('已保存杯测记录'); render(); };
    });
    const rng = r => { const m = String(r || '').match(/([\d.]+)\D+([\d.]+)/); return m ? [+m[1], +m[2]] : [6, 10]; };
    return topbar('杯测表') + (form.length ? `<div class="card"><input class="txt" id="cupName" placeholder="样品名称，如 埃塞 古吉 水洗"><div style="margin-top:10px">${form.map(f => { const [lo, hi] = rng(f.range); return `<div class="cup-row"><div><b>${esc(f.zh || f.item)}</b> <span class="faint small">${esc(f.item || '')}</span>${f.how ? `<div class="faint small">${esc(f.how)}</div>` : ''}</div>
        <div class="row"><input type="range" data-cs="${esc(f.item || f.zh)}" min="${lo}" max="${hi}" step="${hi - lo > 5 ? 0.25 : 1}" value="${hi - lo > 5 ? (lo + hi) / 2 + 0.5 : hi}" style="flex:1;accent-color:var(--gold)"><output class="small" style="width:40px;text-align:right"></output></div></div>`; }).join('')}</div>
        <div class="row" style="justify-content:space-between;margin-top:10px"><b>总分</b><span class="big-num" id="cupTot" style="font-size:26px"></span></div>
        <textarea class="note" id="cupNotes" placeholder="风味描述（可先在风味轮挑词）" style="margin-top:8px"></textarea>
        <button class="btn primary block" id="cupSave" style="margin-top:10px">保存</button></div>
      ${toArr(CUP.steps).length ? `<details class="card"><summary><b>杯测流程（${toArr(CUP.steps).length} 步）</b></summary><ol class="steps" style="margin-top:8px">${list(CUP.steps, s => `<li>${esc(txt(s))}</li>`)}</ol></details>` : ''}
      ${toArr(CUP.mistakes).length ? `<div class="card"><h3>常见执行错误</h3>${list(CUP.mistakes, t => `<p class="story small" style="margin:0 0 6px">· ${esc(txt(t))}</p>`)}</div>` : ''}
      ${S.cups.length ? `<div class="card"><h3>我的杯测记录</h3>${S.cups.map((c, k) => `<div class="ing-item"><span><b>${esc(c.name)}</b> <span class="faint">${esc(c.date)}</span>${c.notes ? `<br><span class="faint">${esc(c.notes)}</span>` : ''}</span><span class="row"><b style="color:var(--gold2)">${fmt(c.total)}</b><button class="del" data-act="c-cupdel" data-k="${k}">${ic('close')}</button></span></div>`).join('')}</div>` : ''}`
      : '<div class="empty">杯测资料加载中</div>') + `<a class="card" href="#/c/read/13" style="display:block;color:inherit"><b>阅读全文：SCA 评分表与 CVA</b></a>`;
  }, 'c-home');
  act('c-cupdel', el => { if (!confirm('删除这条杯测记录？')) return; S.cups.splice(+el.dataset.k, 1); save(); render(); });

  // ---------------------------------------------------------------- 工具：单杯成本
  route(/^\/c\/tool\/cost$/, () => {
    after(() => {
      const ids = ['Dose', 'BeanPrice', 'Milk', 'MilkPrice', 'Cup', 'Syrup', 'Sell'];
      const upd = () => {
        const v = Object.fromEntries(ids.map(i => [i, num($('#k' + i).value) || 0]));
        const cost = v.Dose * v.BeanPrice / 1000 + v.Milk * v.MilkPrice / 1000 + v.Cup + v.Syrup;
        $('#kOut').innerHTML = `单杯原料成本 <b style="font-size:22px;color:var(--gold2)">¥${cost.toFixed(2)}</b>${v.Sell ? `<br>售价 ¥${v.Sell} · 毛利 ¥${(v.Sell - cost).toFixed(2)} · 原料成本率 ${(cost / v.Sell * 100).toFixed(1)}%` : ''}`;
      };
      ids.forEach(i => $('#k' + i).oninput = upd); upd();
    });
    const shop = K.shop || {};
    return topbar('单杯成本') + `<div class="card"><p class="faint" style="margin:-2px 0 10px">${esc(shop.costFormula || '单杯原料成本 = 粉重 × 豆价 + 奶量 × 奶价 + 杯材 + 糖浆')}</p><div class="lgrid">
      <label>粉量 g<input class="txt" id="kDose" inputmode="decimal" value="18"></label><label>豆价 元/kg<input class="txt" id="kBeanPrice" inputmode="decimal" value="120"></label>
      <label>奶量 ml<input class="txt" id="kMilk" inputmode="decimal" value="200"></label><label>奶价 元/L<input class="txt" id="kMilkPrice" inputmode="decimal" value="12"></label>
      <label>杯材 元<input class="txt" id="kCup" inputmode="decimal" value="1.2"></label><label>糖浆等 元<input class="txt" id="kSyrup" inputmode="decimal" value="0"></label>
      <label class="span2">售价 元（可选）<input class="txt" id="kSell" inputmode="decimal"></label></div><p id="kOut" style="margin:12px 0 0"></p></div>
      ${shop.breakEven ? `<div class="card"><h3>盈亏平衡</h3><p class="story small" style="margin:0">${esc(txt(shop.breakEven))}</p></div>` : ''}
      ${toArr(shop.menuTips).length ? `<div class="card"><h3>菜单建议</h3>${list(shop.menuTips, t => `<p class="story small" style="margin:0 0 6px">· ${esc(txt(t))}</p>`)}</div>` : ''}
      <a class="card" href="#/c/read/22" style="display:block;color:inherit"><b>阅读全文：开店与实操</b><div class="faint">成本、盈亏、SOP 与 30 天培训</div></a>`;
  }, 'c-home');

  // ---------------------------------------------------------------- 百科
  route(/^\/c\/wiki$/, (_, q) => {
    after(() => {
      const s = $('#wq'), box = $('#wHits');
      if (q.focus) s.focus();
      s.oninput = () => {
        const t = s.value.trim().toLowerCase(); if (!t) { box.innerHTML = ''; return; }
        const hits = [];
        METHODS.forEach(m => { if ([m.zh, m.en, m.summary].join(' ').toLowerCase().includes(t)) hits.push(['冲煮', m.zh, '#/c/brew/' + m.id]); });
        DRINKS.forEach(d => { if ([d.zh, d.en].join(' ').toLowerCase().includes(t)) hits.push(['饮品', d.zh, '#/c/d/' + d.id]); });
        (BE.origins || []).forEach(o => { if ([o.zh, o.en, ...(o.regions || []).map(r => r.zh)].join(' ').toLowerCase().includes(t)) hits.push(['产区', o.zh, '#/c/origin/' + o.id]); });
        (C.glossary || []).forEach(g => { if ([g.zh, g.en].join(' ').toLowerCase().includes(t)) hits.push(['术语', `${g.zh} ${g.en}：${g.def}`, '#/c/glossary?q=' + encodeURIComponent(g.zh)]); });
        (C.articles || []).forEach(a => { const plain = textOf(a); const i = plain.toLowerCase().indexOf(t); if (i >= 0) hits.push(['专题', `${a.no} ${a.short}：…${plain.slice(Math.max(0, i - 18), i + 30)}…`, '#/c/read/' + a.no + '?hl=' + encodeURIComponent(t)]); });
        box.innerHTML = hits.length ? `<div class="card" style="padding:4px 14px">${hits.slice(0, 60).map(([k, l, h]) => `<a class="ing-item" href="${h}"><span><span class="tag gold">${k}</span> ${esc(l)}</span></a>`).join('')}</div>` : '<p class="faint">没有找到</p>';
      };
      const h = decodeURIComponent(location.hash.split('#')[2] || ''); if (h) { const el = document.getElementById('L-' + h); el && el.scrollIntoView(); }
    });
    return topbar('咖啡百科', false) + `<label class="search">${ic('find')}<input id="wq" placeholder="全文搜索：冲煮法、饮品、产区、术语、专题正文"></label><div id="wHits" style="margin-top:10px"></div>
      <div class="row wrap" style="margin:12px 0"><a class="btn sm" href="#/c/glossary">${ic('book')}术语表 ${(C.glossary || []).length}</a><a class="btn sm" href="#/c/sources">参考来源 ${Object.keys(C.sources || {}).length}</a><a class="btn sm" href="#/c/stories">故事与历史</a><a class="btn sm" href="#/c/learn">学习路径</a></div>
      ${(C.layers || []).map(l => `<div class="sec-title" id="L-${esc(l.name)}"><h2>${esc(l.name)}</h2><span class="faint">${esc(l.desc)}</span></div><div class="list">${l.nos.map(n => ART[n]).filter(Boolean).map(a => `<a class="rc" href="#/c/read/${a.no}"><div class="sw c-sw c-no">${a.no}</div><div class="grow"><div class="t"><b>${esc(a.short)}</b></div><div class="ings" style="white-space:normal">${esc(a.one || a.sub)}</div></div></a>`).join('')}</div>`).join('')}`;
  }, 'c-wiki');
  const TXT = {};
  function textOf(a) { if (!TXT[a.no]) { const d = document.createElement('div'); d.innerHTML = a.html; TXT[a.no] = d.textContent.replace(/\s+/g, ' '); } return TXT[a.no]; }
  route(/^\/c\/read\/(\d{2})$/, ([no], q) => {
    const a = ART[no]; if (!a) return topbar('专题') + '<div class="empty">没有这篇</div>';
    const nos = (C.articles || []).map(x => x.no), i = nos.indexOf(no);
    const prev = ART[nos[i - 1]], next = ART[nos[i + 1]];
    after(() => {
      $$('.article a[href^="#h-"]').forEach(x => x.onclick = e => { e.preventDefault(); const el = document.getElementById(x.getAttribute('href').slice(1)); el && el.scrollIntoView({ behavior: 'smooth' }); });
      $$('.toc a').forEach(x => x.onclick = e => { e.preventDefault(); const el = document.getElementById(x.dataset.id); el && el.scrollIntoView({ behavior: 'smooth' }); $('.toc').open = false; });
      if (q.hl) { const t = q.hl.toLowerCase(); const w = document.createTreeWalker($('.article'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const k = n.nodeValue.toLowerCase().indexOf(t); if (k >= 0) { const r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + t.length); const mk = document.createElement('mark'); r.surroundContents(mk); mk.scrollIntoView({ block: 'center' }); break; } } }
    });
    return topbar(`<span class="faint" style="font-size:14px">${a.no}</span> ${esc(a.short)}`) + `<h2 class="serif" style="font-size:22px;margin:-4px 0 10px">${esc(a.title)}</h2>
      ${a.toc.length ? `<details class="card toc"><summary><b>目录</b> <span class="faint">${a.toc.filter(t => t.lv === 2).length} 节</span></summary><div style="margin-top:8px">${a.toc.map(t => `<a href="#" data-id="${t.id}" class="toc-${t.lv}">${esc(t.t)}</a>`).join('')}</div></details>` : ''}
      <div class="article">${a.html}</div>
      <div class="row" style="margin-top:16px">${prev ? `<a class="btn grow" href="#/c/read/${prev.no}">‹ ${esc(prev.short)}</a>` : ''}${next ? `<a class="btn grow" href="#/c/read/${next.no}">${esc(next.short)} ›</a>` : ''}</div>`;
  }, 'c-wiki');
  route(/^\/c\/glossary$/, (_, q) => {
    const G = C.glossary || [];
    after(() => { const s = $('#gq'); const f = () => { const t = s.value.trim().toLowerCase(); let n = 0; $$('[data-g]').forEach(e => { const on = !t || e.dataset.g.includes(t); e.classList.toggle('hide', !on); if (on) n++; }); $('#gn').textContent = n + ' 条'; }; s.oninput = f; if (q.q) s.value = q.q; f(); });
    const cats = uniq(G.map(g => g.cat));
    return topbar('术语表', true, '<span class="faint" id="gn"></span>') + `<label class="search">${ic('find')}<input id="gq" placeholder="中文或英文，如 闷蒸 / bloom / TDS"></label>
      ${cats.map(c => `<div class="sec-title"><h2>${esc(c)}</h2></div><div class="card" style="padding:4px 14px">${G.filter(g => g.cat === c).map(g => `<div class="ing-item" data-g="${esc((g.zh + ' ' + g.en + ' ' + g.def).toLowerCase())}" style="align-items:flex-start"><span style="flex:none;max-width:42%"><b>${esc(g.zh)}</b><br><span class="faint small">${esc(g.en)}</span></span><span class="muted small" style="text-align:right">${esc(g.def)}</span></div>`).join('')}</div>`).join('')}`;
  }, 'c-wiki');
  route(/^\/c\/sources$/, () => topbar('参考来源') + `<p class="muted" style="margin-top:-6px">知识库每一个数字都指向这里的一个编号。</p><div class="card" style="padding:4px 14px">${Object.entries(C.sources || {}).map(([k, s]) => `<div class="ing-item" style="align-items:flex-start"><b style="flex:none;width:36px">${esc(k)}</b><span class="small grow">${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>` : esc(s.name)}<br><span class="faint">${esc(s.note)}</span></span></div>`).join('')}</div>
    <a class="card" href="#/c/read/95" style="display:block;color:inherit"><b>完整来源与数据口径说明</b></a>`, 'c-wiki');
  route(/^\/c\/stories$/, () => topbar('故事与历史') + `${toArr(K.history).length ? `<div class="card"><h3>历史时间线</h3><div class="timeline">${list(K.history, h => `<div class="tl"><b>${esc(String(h.year))}</b>${h.legend ? ' <span class="tag">传说</span>' : ''}<p>${esc(h.text)}</p></div>`)}</div></div>` : ''}
    ${list(K.stories, s => `<div class="card"><h3>${esc(s.title)}${s.legend ? ' <span class="tag">传说</span>' : ''}</h3><p class="story" style="margin:0">${esc(s.text)}</p>${srcChips(s.src)}</div>`)}
    ${toArr(K.culture).length ? `<div class="card"><h3>世界各地的喝法</h3>${list(K.culture, c => `<div class="sp-item"><b>${esc(c.place)}</b>${c.drink ? ` · ${esc(c.drink)}` : ''}<p>${esc(c.custom || '')}</p></div>`)}</div>` : ''}`, 'c-wiki');
  route(/^\/c\/learn$/, () => { const L = K.learning || {}; const sec = (t, arr, f) => toArr(arr).length ? `<div class="card"><h3>${t}</h3>${list(arr, f)}</div>` : ''; return topbar('学习路径') + sec('90 天入门计划', L.plan90, p => `<div class="sp-item"><b>第 ${esc(String(p.week))} 周</b> · ${esc(p.goal || '')}${toArr(p.tasks).length ? `<p>${esc(toArr(p.tasks).join('；'))}</p>` : ''}</div>`) + sec('书', L.books, b => `<div class="sp-item"><b>${esc(b.title)}</b> <span class="faint">${esc(b.author || '')}</span><p>${esc(b.note || '')}</p></div>`) + sec('影视', L.films, b => `<div class="sp-item"><b>${esc(b.title || b.name || txt(b))}</b><p>${esc(b.note || '')}</p></div>`) + sec('课程与认证', L.courses, b => `<div class="sp-item"><b>${esc(b.name || b.title || txt(b))}</b><p>${esc(b.note || b.what || '')}</p></div>`) + sec('赛事', L.competitions, b => `<div class="sp-item"><b>${esc(b.name)}</b><p>${esc(b.what || '')}</p></div>`) + `<a class="card" href="#/c/read/24" style="display:block;color:inherit"><b>阅读全文：学习路径</b></a>`; }, 'c-wiki');

  // ---------------------------------------------------------------- 我的
  route(/^\/c\/me$/, () => topbar('我的', false) + `<div class="card menu">
      <a href="#/c/logs">${ic('drip')}<span class="grow">冲煮日志</span><span>${S.brews.length}</span></a>
      <a href="#/c/mybeans">${ic('bean')}<span class="grow">我的豆子</span><span>${S.beans.filter(b => !b.done).length}</span></a>
      <a href="#/c/tool/cupping">${ic('star')}<span class="grow">杯测记录</span><span>${S.cups.length}</span></a>
      <a href="#/c/favs">${ic('heart')}<span class="grow">收藏的饮品</span><span>${S.favs.length}</span></a>
      <a href="#/c/profile">${ic('user')}<span class="grow">我的口味画像</span></a>
      <a href="#/c/suppliers">${ic('cart')}<span class="grow">供应商通讯录</span><span>${S.suppliers.length}</span></a></div>
    <div class="card menu"><a href="#/c/tool/caffeine">${ic('heart')}<span class="grow">咖啡因记录</span></a><a href="#/c/tool/cost">${ic('calc')}<span class="grow">单杯成本</span></a></div>
    <div class="card menu"><a href="#/home">${ic('swapmode')}<span class="grow">切换到 Cocktail 调酒</span></a><a href="#/">${ic('home')}<span class="grow">回到启动选择页</span></a>
      <a href="#/me">${ic('gear')}<span class="grow">外观、识图引擎、备份与安装</span><span>与调酒板块共用</span></a></div>
    <p class="faint" style="text-align:center">咖啡资料来自你的知识库（${(C.articles || []).length} 篇专题），每个数字可在“参考来源”中查到出处。<br>记录只保存在这台设备上，可在“备份”中导出。<br>© 2026 Song-Alex 保留所有权利 · <a href="#/legal">版权与声明</a></p>`, 'c-me');
  route(/^\/c\/favs$/, () => topbar('收藏的饮品') + (S.favs.length ? `<div class="list">${S.favs.map(id => DRINKS.find(d => d.id === id)).filter(Boolean).map(d => `<a class="rc" href="#/c/d/${d.id}"><div class="sw" style="background:${grad(drinkColor(d))}"></div><div class="grow"><div class="t"><b>${esc(d.zh)}</b><i>${esc(d.en || '')}</i></div></div></a>`).join('')}</div>` : '<div class="empty">还没有收藏</div>'), 'c-me');

  // 口味画像（字段来自 96 模板）
  route(/^\/c\/profile$/, () => {
    const TP = K.tasteProfile || {};
    const axes = toArr(TP.axes).length ? TP.axes : [];
    after(() => { $$('[data-ax]').forEach(i => i.oninput = () => { S.profile[i.dataset.ax] = +i.value; i.nextElementSibling.textContent = i.value; save(); }); $$('[data-pf]').forEach(i => i.oninput = () => { S.profile[i.dataset.pf] = i.value; save(); }); });
    const recs = profileRecs();
    return topbar('我的口味画像') + `<p class="muted" style="margin-top:-6px">让买豆不靠运气：标出你的偏好，下面会按产区风味给出参考。</p>
      ${axes.length ? `<div class="card">${axes.map(a => `<div class="cup-row"><div><b>${esc(a.zh)}</b>${a.scale ? `<div class="faint small">${esc(a.scale)}</div>` : ''}</div><div class="row"><input type="range" min="1" max="5" step="1" data-ax="${esc(a.key)}" value="${S.profile[a.key] || 3}" style="flex:1;accent-color:var(--gold)"><output style="width:24px;text-align:right">${S.profile[a.key] || 3}</output></div></div>`).join('')}</div>` : ''}
      <div class="card"><h3>喜欢与讨厌</h3><label class="small">喜欢的风味<input class="txt" data-pf="likes" value="${esc(S.profile.likes || '')}" placeholder="如 柑橘、花香、红茶"></label>
        <label class="small" style="display:block;margin-top:8px">讨厌的风味（比喜欢清单更有用）<input class="txt" data-pf="dislikes" value="${esc(S.profile.dislikes || '')}" placeholder="如 发酵过度、烟熏"></label></div>
      ${recs.length ? `<div class="card"><h3>可以试试的产区</h3>${recs.map(o => `<a class="ing-item" href="#/c/origin/${o.id}"><span><b>${esc(o.zh)}</b><br><span class="faint">${esc(toArr(o.flavor).slice(0, 4).join('、'))}</span></span><span>›</span></a>`).join('')}<p class="faint small">按你填写的喜欢/讨厌风味与产区风味词匹配。</p></div>` : ''}
      <a class="card" href="#/c/tool/wheel" style="display:block;color:inherit"><b>用风味轮找词</b></a>`;
  }, 'c-me');
  function profileRecs() {
    const like = (S.profile.likes || '').split(/[,，、\s]+/).filter(Boolean), dis = (S.profile.dislikes || '').split(/[,，、\s]+/).filter(Boolean);
    if (!like.length) return [];
    return (BE.origins || []).map(o => { const f = toArr(o.flavor).join(' '); let s = 0; like.forEach(w => { if (f.includes(w)) s += 2; }); dis.forEach(w => { if (f.includes(w)) s -= 3; }); return [o, s]; }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
  }
  // 供应商通讯录（字段来自 97 模板，只存本机）
  route(/^\/c\/suppliers$/, () => topbar('供应商通讯录', true, `<button class="btn sm" data-act="c-sup">${ic('plus')}添加</button>`) + `<p class="faint" style="margin-top:-6px">出事时能立刻找到人。只写亲测过的信息；只保存在这台设备上。</p>
    ${S.suppliers.length ? `<div class="list">${S.suppliers.map(s => `<button class="rc" data-act="c-sup" data-id="${s.id}" style="text-align:left;width:100%"><div class="sw c-sw">${esc((s.type || '供')[0])}</div><div class="grow"><div class="t"><b>${esc(s.name)}</b><i>${esc(s.type || '')}</i></div><div class="ings">${esc([s.contact, s.phone, s.note].filter(Boolean).join(' · '))}</div></div><div class="abv"><b>${esc(s.grade || '')}</b></div></button>`).join('')}</div>` : '<div class="empty">还没有记录</div>'}`, 'c-me');
  act('c-sup', el => {
    const ex = el.dataset.id ? S.suppliers.find(x => x.id === el.dataset.id) : null, v = ex || {};
    const s = sheet(`<h3>${ex ? '编辑' : '添加'}供应商</h3><div class="lgrid">
      <label class="span2">名称<input class="txt" name="name" value="${esc(v.name || '')}"></label>
      <label>类别<select class="txt" name="type">${['生豆商', '熟豆烘焙商', '设备经销商', '设备维修', '耗材', '培训与顾问', '物流与仓储'].map(t => `<option ${v.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>评级<select class="txt" name="grade">${['', 'A', 'B', 'C'].map(t => `<option ${v.grade === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>联系人<input class="txt" name="contact" value="${esc(v.contact || '')}"></label><label>电话<input class="txt" name="phone" inputmode="tel" value="${esc(v.phone || '')}"></label>
      <label class="span2">备注（起订量、结算、样品政策等）<input class="txt" name="note" value="${esc(v.note || '')}"></label></div>
      <div class="sheet-foot">${ex ? `<button class="btn" data-del>${ic('trash')}</button>${v.phone ? `<a class="btn" href="tel:${esc(v.phone)}">拨打</a>` : ''}` : ''}<button class="btn primary grow" data-save>保存</button></div>`);
    const f = n => s.querySelector(`[name=${n}]`);
    s.addEventListener('click', e => {
      if (e.target.closest('[data-del]')) { if (!confirm('删除？')) return; S.suppliers = S.suppliers.filter(x => x !== ex); save(); closeSheet(); render(); }
      if (e.target.closest('[data-save]')) { if (!f('name').value.trim()) return toast('请填写名称'); const o = ex || { id: uid() }; ['name', 'type', 'grade', 'contact', 'phone', 'note'].forEach(n => o[n] = f(n).value.trim()); if (!ex) S.suppliers.unshift(o); save(); closeSheet(); render(); }
    });
  });

  // ---------------------------------------------------------------- Pine 助手：咖啡板块的资料、技能、工具与提示（界面与检索在 js/assistant.js）
  // 打开冲煮法并直接开始计时
  act('c-brewgo', el => { go('#/c/brew/' + el.dataset.id); setTimeout(() => { const b = document.querySelector('[data-act="c-timer"]'); b && b.click(); }, 400); });
  if (api.assist) api.assist(coffeeAssist());
  function coffeeAssist() {
    const N = s => String(s || '').toLowerCase().replace(/[\s·・\-–—'’()（）]/g, '');
    const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const flat = (v, max = 3000) => { const out = []; const walk = x => { if (out.join('').length > max) return; if (typeof x === 'string') out.push(x); else if (typeof x === 'number') out.push(String(x)); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; walk(v); return out.join(' ').slice(0, max); };
    // 名称拆成几种叫法：按括号、斜杠切；再按空格切出单词（如“V60 手冲”→ V60），但通用英文词不单独用
    const STOPW = new Set(['filter', 'style', 'coffee', 'cold', 'brew', 'pot', 'press', 'iced', 'hot', 'drip', 'dripper', 'concentrate', 'black', 'white', 'long', 'short', 'the', 'de', 'of', 'and', 'cup', 'flat', 'bottom', 'dutch', 'buna']);
    const parts = s => { const a = String(s || '').split(/[（(/、,，]/).map(x => x.trim()).filter(Boolean); return a.concat(a.flatMap(x => x.split(/\s+/)).filter(w => w && !STOPW.has(w.toLowerCase()))); };
    // 常见叫法 → 冲煮法（“手冲”以 V60 为代表）
    const M_ALIAS = { v60: ['手冲', '滤杯'], 'french-press': ['法压', '法式压滤'], 'aeropress-filter': ['爱乐压'], moka: ['摩卡壶'], 'cold-brew': ['冷萃', '冷泡'], 'cold-drip': ['冰滴'], syphon: ['虹吸'], espresso: ['意式浓缩', 'espresso'], clever: ['聪明杯'], kalita: ['蛋糕滤杯'], chemex: ['chemex'], turkish: ['土耳其'], phin: ['越南滴滤'] };
    const names = (arr, extra = () => []) => arr.flatMap(x => [x.zh, ...parts(x.zh), x.en, ...parts(x.en), ...extra(x)].filter(Boolean).map(n => [N(n), x])).filter(([n]) => n.length >= (/^[a-z0-9]+$/.test(n) ? 3 : 2)).sort((a, b) => b[0].length - a[0].length);
    const MN = names(METHODS, m => M_ALIAS[m.id] || []), DN = names(DRINKS);
    const ON = []; (BE.origins || []).forEach(o => { [o.zh, o.en].forEach(n => n && N(n).length >= 2 && ON.push([N(n), { o, r: null }])); (o.regions || []).forEach(r => parts(r.zh).concat(parts(r.en)).forEach(n => N(n).length >= 2 && !/^(东|南|西|北|中)(部|方)?(省|高地)?$/.test(n) && ON.push([N(n), { o, r }]))); }); ON.sort((a, b) => b[0].length - a[0].length);
    const GN = (C.glossary || []).flatMap(g => [g.zh, g.en].filter(n => n && N(n).length >= 2).map(n => [N(n), g])).sort((a, b) => b[0].length - a[0].length);
    const find = (L, q) => { const n = N(q); const hit = L.find(([k]) => n.includes(k)); return hit ? hit[1] : null; };
    const fmtP = p => [p.ratio && `粉水比 ${p.ratio}`, p.tempMin && `水温 ${p.tempMin}${p.tempMax ? '–' + p.tempMax : ''}℃`, p.grind && `研磨 ${p.grind}`, p.timeSec && `时间 ${toArr(p.timeSec).map(s => fmtSec(s)).join('–')}`].filter(Boolean);
    const stepTxt = m => toArr(m.steps).map(s => typeof s === 'string' ? s : s.do).filter(Boolean);
    function methodReply(m, q) {
      const p = m.params || {}, b = baseOf(m), d = (String(q).match(/(\d+(?:\.\d+)?)\s*(?:g|克)/i) || [])[1];
      return { html: `<h4><a href="#/c/brew/${esc(m.id)}">${esc(m.zh)}</a> <span class="faint small">${esc(m.en || '')}</span></h4>${m.summary ? `<p>${esc(m.summary)}</p>` : ''}
        <ul>${fmtP(p).map(s => `<li>${esc(s)}</li>`).join('')}</ul>${d ? `<p>按 1:${b.ratio}，<b>${d} g</b> 粉约用 <b>${Math.round(d * b.ratio)} g</b> 水。</p>` : ''}
        ${stepTxt(m).length ? `<p><b>步骤</b>（${b.dose} g 粉）</p><ol>${stepTxt(m).map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${(m.tips || []).length ? `<p class="small">要点：${esc(toArr(m.tips).slice(0, 2).map(txt).join('；'))}</p>` : ''}`,
        text: `${m.zh}：${fmtP(p).join('，')}`, acts: [{ label: '打开冲煮法', url: '#/c/brew/' + m.id }, { label: '开始冲煮计时', act: 'c-brewgo', data: { id: m.id } }] };
    }
    function drinkReply(d) {
      return { html: `<h4><a href="#/c/d/${esc(d.id)}">${esc(d.zh)}</a> <span class="faint small">${esc(d.en || '')}</span></h4>${toArr(d.ingredients).length ? `<p><b>材料</b></p><ul>${toArr(d.ingredients).map(i => `<li>${esc([i.name, [i.amount, i.unit].filter(Boolean).join(' '), i.note && `（${i.note}）`].filter(Boolean).join(' '))}</li>`).join('')}</ul>` : ''}${toArr(d.steps).length ? `<p><b>做法</b></p><ol>${toArr(d.steps).map(s => `<li>${esc(txt(s))}</li>`).join('')}</ol>` : ''}${d.glass ? `<p class="small faint">杯子：${esc(txt(d.glass))}</p>` : ''}`,
        text: `${d.zh}：${toArr(d.ingredients).map(i => i.name + ' ' + (i.amount || '') + (i.unit || '')).join('；')}`, acts: [{ label: '打开饮品', url: '#/c/d/' + d.id }] };
    }
    function originReply({ o, r }) {
      if (r) return { html: `<h4><a href="#/c/origin/${esc(o.id)}">${esc(o.zh)} · ${esc(r.zh)}</a></h4><p>${esc(flat(Object.assign({}, r, { zh: '', en: '' }), 500))}</p>`, text: `${o.zh} ${r.zh}`, acts: [{ label: '打开产区', url: '#/c/origin/' + o.id }] };
      return { html: `<h4><a href="#/c/origin/${esc(o.id)}">${esc(o.zh)}</a> <span class="faint small">${esc(o.en || '')}</span></h4>${o.overview ? `<p>${esc(txt(o.overview).slice(0, 220))}</p>` : ''}
        <ul>${[o.flavor && `风味：${txt(o.flavor)}`, o.process && `处理法：${txt(o.process)}`, o.varieties && `品种：${txt(o.varieties)}`, o.harvest && `产季：${txt(o.harvest)}`].filter(Boolean).map(s => `<li>${esc(s.slice(0, 160))}</li>`).join('')}</ul>`,
        text: `${o.zh}：${txt(o.flavor)}`, acts: [{ label: '打开产区', url: '#/c/origin/' + o.id }] };
    }
    const bedtime = () => { const [bh, bm] = (S.set.bed || '23:00').split(':').map(Number), t = new Date(); t.setHours(bh, bm, 0, 0); if (t < Date.now()) t.setDate(t.getDate() + 1); return t; };
    const skills = [
      // 冲煮法：参数、步骤、按粉量算水
      (q, c) => {
        let m = find(MN, q); const n = N(q);
        if (!m && c.page && c.page.kind === 'method' && /这个|它|这种|参数|比例|水温|步骤|几克|多少水/.test(n)) m = METHODS.find(x => x.id === c.page.id);
        if (!m) return null;
        if (/计时|开冲|冲一杯|开始冲/.test(n)) return { score: 3.2, run: () => ({ html: `好的，打开「<a href="#/c/brew/${esc(m.id)}">${esc(m.zh)}</a>」并开始计时。`, text: '开始计时', auto: { act: 'c-brewgo', data: { id: m.id } } }) };
        if (find(DN, q) && !/冲|参数|水温|粉水比|研磨/.test(n)) return null;
        const how = /怎么冲|怎么做|参数|比例|粉水比|水温|研磨|步骤|几克|克|多少水|时间|教程|技巧/.test(n);
        // “冷萃的咖啡因比热的多吗”这类知识问题交给检索
        if (!how && /吗|为什么|区别|比较|是不是/.test(n)) return null;
        return { score: how || n.length <= 10 ? 3 : 1.5, run: () => methodReply(m, q) };
      },
      // 开始计时（没说冲煮法时去冲煮页选择）
      (q, c) => {
        const n = N(q); if (!/计时|开冲|冲一杯/.test(n)) return null;
        const m = c.page && c.page.kind === 'method' ? METHODS.find(x => x.id === c.page.id) : null;
        return { score: 2.5, run: () => m ? { html: `好的，开始「${esc(m.zh)}」的冲煮计时。`, text: '开始计时', auto: { act: 'c-brewgo', data: { id: m.id } } } : { html: '先选一种冲煮法，进入后点“开始冲煮”就会按步骤计时、提示注水。', text: '', acts: [{ label: '选冲煮法', url: '#/c/brew?timer=1' }, { label: 'V60 手冲', act: 'c-brewgo', data: { id: 'v60' } }] } };
      },
      // 粉水比换算
      (q) => {
        const n = N(q), d = n.match(/(\d+(?:\.\d+)?)(?:g|克)/), r = n.match(/1[:：比](\d+(?:\.\d+)?)/);
        if (!d || !/粉|豆/.test(n) || !/水|比例|粉水比/.test(n) || find(MN, q)) return null;
        return { score: 2.6, run: () => { const ratio = r ? +r[1] : baseOf(METHODS.find(x => x.id === 'v60') || METHODS[0]).ratio, w = Math.round(+d[1] * ratio); return { html: `${d[1]} g 粉按 1:${ratio} 约用 <b>${w} g</b> 水${r ? '' : '（V60 手冲的常用比例；其他冲煮法比例不同）'}。`, text: `${w} g 水`, acts: [{ label: '粉水比计算器', url: '#/c/tool/ratio' }] }; } };
      },
      // 饮品
      (q, c) => {
        let d = find(DN, q); const n = N(q);
        if (!d && c.page && c.page.kind === 'drink' && /这杯|这个|它|怎么做/.test(n)) d = DRINKS.find(x => x.id === c.page.id);
        if (!d) return null;
        const d2 = DN.find(([k, x]) => x !== d && n.includes(k) && !N(d.zh).includes(k));
        if (d2 && /区别|不同|差别/.test(n)) return { score: 3, run: () => { const a = drinkReply(d), b = drinkReply(d2[1]); return { html: `<p>两款的配方放在一起看：</p>${a.html}${b.html}`, text: a.text + '\n' + b.text, acts: a.acts.concat(b.acts) }; } };
        return { score: /怎么做|配方|做法|材料|比例|是什么|怎么调/.test(n) || n.length <= 8 ? 2.8 : 1.4, run: () => drinkReply(d) };
      },
      // 产区与小产区
      (q, c) => {
        const hit = find(ON, q), n = N(q);
        if (!hit) return null;
        if (/豆袋|拍|识别/.test(n)) return null;
        return { score: /风味|特点|产区|介绍|怎么样|什么味|处理|品种|海拔|产季|好喝/.test(n) || n.length <= 8 ? 2.6 : 1.2, run: () => originReply(hit) };
      },
      // 术语：什么是 X
      (q) => {
        const n = N(q); if (!/什么是|是什么|什么意思|指什么|含义|定义/.test(n)) return null;
        const g = find(GN, q); if (!g) return null;
        // “耶加雪菲是什么风味”问的是产区，不是“风味”这个术语：文字里有更长的产区/冲煮法/饮品名时让给它们
        const gl = Math.max(N(g.zh).length, 0), longer = [ON, MN, DN].some(L => { const h = L.find(([k]) => N(q).includes(k)); return h && h[0].length >= gl; });
        if (longer && !N(q).startsWith('什么是' + N(g.zh))) return null;
        return { score: 2.7, run: () => ({ html: `<p><b>${esc(g.zh)}</b>${g.en ? ` <span class="faint small">${esc(g.en)}</span>` : ''}：${esc(g.def)}</p>`, text: `${g.zh}：${g.def}`, acts: [{ label: '术语表', url: '#/c/glossary?q=' + encodeURIComponent(g.zh) }] }) };
      },
      // 口味诊断：冲出来太酸、太苦……
      (q) => {
        const n = N(q); if (!/太酸|发酸|尖酸|太苦|苦涩|发苦|太淡|水感|寡淡|太浓|涩|没味|不好喝|怪味/.test(n)) return null;
        const D = toArr(B.diagnosis); if (!D.length) return null;
        const sc = x => ['酸', '苦', '涩', '淡', '水', '浓', '薄', '干'].reduce((s, k) => s + (n.includes(k) && String(x.taste).includes(k) ? 1 : 0), 0);
        const best = D.map(x => [sc(x), x]).sort((a, b) => b[0] - a[0])[0];
        if (!best || !best[0]) return null;
        const x = best[1];
        return { score: 2.8, run: () => ({ html: `<p>像是「${esc(x.taste)}」：多半是<b>${esc(x.cause)}</b>。</p><ul>${toArr(x.fix).map(f => `<li>${esc(txt(f))}</li>`).join('')}</ul><p class="small faint">一次只改一个变量，改完再冲一杯对比。</p>`, text: `${x.cause}：${toArr(x.fix).join('；')}`, acts: [{ label: '口味诊断', url: '#/c/tool/diag' }] }) };
      },
      // 咖啡因：今天喝了多少、睡前还剩多少
      (q) => {
        const n = N(q); if (!/咖啡因/.test(n) && !/还能喝(咖啡)?吗|今天喝了多少|睡前还剩|睡不着/.test(n)) return null;
        if (!/今天|现在|体内|还能|睡前|喝了多少|多少|剩/.test(n)) return null;
        return { score: 2.9, run: () => {
          const now = caffeineNow(), bt = bedtime(), atBed = caffeineNow(bt.getTime()).body, hl = S.set.halfLife || 5;
          return { html: `<p>今天记录的咖啡因约 <b>${Math.round(now.today)} mg</b>（你设置的每日上限 ${S.set.limit} mg）。现在体内约 ${Math.round(now.body)} mg；按半衰期 ${hl} 小时估算，到 ${S.set.bed || '23:00'} 还剩约 <b>${Math.round(atBed)} mg</b>。</p><p class="small faint">只统计你在应用里记录过的杯数；半衰期因人而异。</p>`,
            text: `今天约 ${Math.round(now.today)} mg，睡前约 ${Math.round(atBed)} mg`, acts: [{ label: '咖啡因记录', url: '#/c/tool/caffeine' }] };
        } };
      },
      // 我的豆子
      (q) => {
        const n = N(q); if (!/我的豆子|养豆|豆子.{0,4}(状态|能喝|窗口|还剩|怎么样)|还剩多少豆/.test(n)) return null;
        return { score: 2.8, run: () => {
          const on = S.beans.filter(b => !b.done);
          if (!on.length) return { html: '还没有登记豆子。拍一下豆袋就能自动识别产区、处理法和烘焙日期。', text: '', acts: [{ label: '拍豆袋登记', act: 'c-scanbag' }, { label: '我的豆子', url: '#/c/mybeans' }] };
          return { html: `<ul>${on.map(b => `<li><b>${esc(b.name)}</b>：${esc(beanStatus(b).t)}${b.left != null ? `，剩 ${fmt(b.left)} g` : ''}</li>`).join('')}</ul>`, text: on.map(b => `${b.name}：${beanStatus(b).t}`).join('；'), acts: [{ label: '我的豆子', url: '#/c/mybeans' }] };
        } };
      },
    ];
    const tools = [
      { name: 'get_brew_method', description: '取一种咖啡冲煮法（如 V60 手冲、法压壶、爱乐压、摩卡壶、冷萃、意式浓缩）的参数（粉水比、水温、研磨、时间）、步骤、要点和常见坑。', parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
        run: a => { const m = find(MN, a.name || ''); if (!m) return { data: { error: '应用里没有这种冲煮法', available: METHODS.map(x => x.zh) } }; return { data: { name: m.zh, en: m.en, summary: m.summary, params: m.params, steps: stepTxt(m), tips: toArr(m.tips).map(txt), pitfalls: toArr(m.pitfalls).map(txt), url: '#/c/brew/' + m.id } }; } },
      { name: 'get_coffee_drink', description: '取一款咖啡饮品（拿铁、卡布奇诺、澳白、阿芙佳朵等）的材料、做法和杯子。', parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
        run: a => { const d = find(DN, a.name || ''); if (!d) return { data: { error: '应用里没有这款饮品' } }; return { data: { name: d.zh, en: d.en, ingredients: d.ingredients, steps: toArr(d.steps).map(txt), glass: txt(d.glass), url: '#/c/d/' + d.id } }; } },
      { name: 'get_coffee_origin', description: '取一个咖啡产国或小产区（如埃塞俄比亚、耶加雪菲、哥伦比亚、巴拿马波奎特）的概况、风味、处理法、品种、产季。', parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
        run: a => { const h = find(ON, a.name || ''); if (!h) return { data: { error: '应用里没有这个产区' } }; const o = h.o; return { data: { country: o.zh, region: h.r ? flat(h.r, 800) : '', overview: txt(o.overview).slice(0, 800), flavor: txt(o.flavor), process: txt(o.process), varieties: txt(o.varieties), harvest: txt(o.harvest), url: '#/c/origin/' + o.id } }; } },
      { name: 'my_coffee_status', description: '用户自己的咖啡记录：今天记录的咖啡因、睡前体内估算、登记的豆子与养豆状态、最近的冲煮。', parameters: { type: 'object', properties: {} },
        run: () => { const now = caffeineNow(), atBed = caffeineNow(bedtime().getTime()).body; return { data: { caffeine_today_mg: Math.round(now.today), caffeine_body_mg: Math.round(now.body), caffeine_at_bedtime_mg: Math.round(atBed), bedtime: S.set.bed || '23:00', half_life_h: S.set.halfLife || 5, daily_limit_mg: S.set.limit, beans: S.beans.filter(b => !b.done).map(b => ({ name: b.name, status: beanStatus(b).t, left_g: b.left })), last_brews: S.brews.slice(0, 3).map(b => ({ method: methodName(b.method), date: b.date, dose: b.dose, water: b.water })) } }; } },
      { name: 'start_brew_timer', description: '打开某种冲煮法并开始冲煮计时（会按步骤提示注水）。', parameters: { type: 'object', properties: { method: { type: 'string', description: '冲煮法名称' } }, required: ['method'] },
        run: a => { const m = find(MN, a.method || ''); if (!m) return { data: { error: '没有这种冲煮法' } }; return { data: '回答结束后会打开 ' + m.zh + ' 并开始计时', auto: { act: 'c-brewgo', data: { id: m.id } } }; } },
    ];
    return {
      mode: 'coffee',
      docs: () => {
        const out = [];
        METHODS.forEach(m => out.push({ type: 'method', typeL: '冲煮法', title: m.zh, alias: [m.en, ...(M_ALIAS[m.id] || [])].join(' '), text: [m.summary, m.principle, fmtP(m.params || {}).join('，'), ...toArr(m.tips).map(txt), ...toArr(m.pitfalls).map(txt)].filter(Boolean).join('。'), url: '#/c/brew/' + m.id }));
        DRINKS.forEach(d => out.push({ type: 'drink', typeL: '咖啡饮品', title: d.zh, alias: d.en, text: [d.cat, toArr(d.ingredients).map(i => [i.name, i.amount, i.unit, i.note].filter(Boolean).join(' ')).join('，'), toArr(d.steps).map(txt).join('；'), txt(d.glass)].filter(Boolean).join('。'), url: '#/c/d/' + d.id }));
        (BE.origins || []).forEach(o => {
          out.push({ type: 'origin', typeL: '产区', title: o.zh, alias: o.en, text: [o.overview, o.flavor, o.process, o.varieties, o.harvest, o.grades].map(v => flat(v, 800)).join('。'), url: '#/c/origin/' + o.id });
          (o.regions || []).forEach(r => out.push({ type: 'region', typeL: o.zh + '·小产区', title: r.zh, alias: r.en, text: flat(r, 800), url: '#/c/origin/' + o.id }));
        });
        (BE.varieties || []).forEach(v => out.push({ type: 'variety', typeL: '咖啡品种', title: v.zh, alias: v.en, text: [v.lineage, v.traits, v.flavor, v.where].filter(Boolean).join('。'), url: '#/c/beans' }));
        (BE.processes || []).forEach(p => out.push({ type: 'process', typeL: '处理法', title: p.zh, alias: p.en, text: [toArr(p.steps).join('；'), p.flavor, p.risks, p.roast, p.where].filter(Boolean).join('。'), url: '#/c/beans' }));
        (C.glossary || []).forEach(g => out.push({ type: 'term', typeL: '咖啡术语', title: g.zh, alias: g.en, text: g.def, url: '#/c/glossary?q=' + encodeURIComponent(g.zh) }));
        toArr(B.diagnosis).forEach(x => out.push({ type: 'diag', typeL: '口味诊断', title: x.taste, text: `${x.cause}。${toArr(x.fix).join('；')}`, url: '#/c/tool/diag' }));
        toArr(B.gear).forEach(g => out.push({ type: 'gear', typeL: '器具', title: g.cat, text: flat(g, 1500), url: '#/c/gear' }));
        if (B.espresso) out.push({ type: 'espresso', typeL: '意式', title: '意式浓缩调试', alias: 'espresso 萃取 调试', text: flat(B.espresso, 4000), url: '#/c/espresso' });
        if (K.caffeine) out.push({ type: 'caffeine', typeL: '咖啡因', title: '咖啡因与健康', alias: '咖啡因 半衰期 上限', text: flat(K.caffeine, 4000), url: '#/c/tool/caffeine' });
        // 专题文章按二级、三级标题切成小节，链接带 ?hl= 打开后跳到该处
        (C.articles || []).forEach(a => {
          const secs = String(a.html || '').split(/(?=<h[23][^>]*>)/);
          secs.forEach(sec => {
            const h = (sec.match(/^<h[23][^>]*>([\s\S]*?)<\/h[23]>/) || [])[1];
            const body = strip(sec.replace(/^<h[23][^>]*>[\s\S]*?<\/h[23]>/, ''));
            if (body.length < 20) return;
            const ht = h ? strip(h) : '';
            out.push({ type: 'article', typeL: `专题 ${a.no}`, title: ht ? `${a.short || a.title}：${ht}` : (a.title || ''), alias: a.title, text: body.slice(0, 3000), url: `#/c/read/${a.no}${ht ? '?hl=' + encodeURIComponent(ht.slice(0, 20)) : ''}` });
          });
        });
        return out;
      },
      pages: [
        { names: ['咖啡', '咖啡首页', 'coffee', '咖啡板块'], url: '#/c', title: 'Coffee 首页' }, { names: ['冲煮', '冲煮法', '冲煮方法'], url: '#/c/brew', title: '冲煮' },
        { names: ['冲煮计时', '计时器', '计时'], url: '#/c/brew?timer=1', title: '冲煮计时' }, { names: ['饮品', '咖啡饮品', '饮品配方'], url: '#/c/drinks', title: '饮品' },
        { names: ['豆子百科', '豆子', '产区', '咖啡产区'], url: '#/c/beans', title: '豆子百科' }, { names: ['我的豆子', '豆子库存'], url: '#/c/mybeans', title: '我的豆子' },
        { names: ['冲煮日志', '日志', '冲煮记录'], url: '#/c/logs', title: '冲煮日志' }, { names: ['意式调试', '意式'], url: '#/c/espresso', title: '意式调试' },
        { names: ['器具', '器具图谱', '磨豆机'], url: '#/c/gear', title: '器具图谱' }, { names: ['粉水比', '粉水比计算', '粉水比计算器'], url: '#/c/tool/ratio', title: '粉水比计算器' },
        { names: ['萃取率', '萃取率计算', 'tds'], url: '#/c/tool/ey', title: '萃取率计算器' }, { names: ['口味诊断', '诊断'], url: '#/c/tool/diag', title: '口味诊断' },
        { names: ['咖啡因', '咖啡因记录'], url: '#/c/tool/caffeine', title: '咖啡因记录' }, { names: ['风味轮'], url: '#/c/tool/wheel', title: '风味轮' },
        { names: ['杯测', '杯测表'], url: '#/c/tool/cupping', title: '杯测表' }, { names: ['单杯成本', '成本'], url: '#/c/tool/cost', title: '单杯成本' },
        { names: ['咖啡百科', '知识库', '专题'], url: '#/c/wiki', title: '咖啡百科' }, { names: ['咖啡术语', '术语表'], url: '#/c/glossary', title: '术语表' },
        { names: ['参考来源', '来源'], url: '#/c/sources', title: '参考来源' }, { names: ['故事与历史', '咖啡历史'], url: '#/c/stories', title: '故事与历史' },
        { names: ['学习路线', '学习'], url: '#/c/learn', title: '学习路线' }, { names: ['收藏的饮品'], url: '#/c/favs', title: '收藏的饮品' },
        { names: ['口味画像'], url: '#/c/profile', title: '口味画像' }, { names: ['供应商', '供应商通讯录'], url: '#/c/suppliers', title: '供应商通讯录' },
        { names: ['一页速查', '速查'], url: '#/c/read/00', title: '一页速查' }, { names: ['我的（咖啡）', '咖啡我的'], url: '#/c/me', title: '我的' },
        { names: ['拍豆袋', '识别豆袋', '扫豆袋', '豆袋识别'], act: 'c-scanbag', title: '拍豆袋识别' }, { names: ['识图查找', '咖啡识图'], act: 'c-scan', title: '识图查找' },
      ],
      page: (path) => {
        let m = path.match(/^\/c\/brew\/([\w-]+)$/); if (m) { const x = METHODS.find(y => y.id === m[1]); if (x) return { kind: 'method', id: x.id, title: x.zh, info: fmtP(x.params || {}).join('，') }; }
        m = path.match(/^\/c\/d\/([\w-]+)$/); if (m) { const x = DRINKS.find(y => y.id === m[1]); if (x) return { kind: 'drink', id: x.id, title: x.zh }; }
        m = path.match(/^\/c\/origin\/([\w-]+)$/); if (m) { const x = (BE.origins || []).find(y => y.id === m[1]); if (x) return { kind: 'origin', id: x.id, title: x.zh + '（产区）' }; }
        m = path.match(/^\/c\/read\/(\d{2})$/); if (m && ART[m[1]]) return { kind: 'article', title: '专题：' + ART[m[1]].title };
        const t = { '/c': 'Coffee 首页', '/c/brew': '冲煮', '/c/drinks': '饮品', '/c/beans': '豆子百科', '/c/mybeans': '我的豆子', '/c/tool/caffeine': '咖啡因记录', '/c/tool/ratio': '粉水比计算器', '/c/wiki': '咖啡百科' }[path];
        return t ? { kind: 'page', title: t } : null;
      },
      skills, tools,
      suggest: c => {
        const p = c.page || {};
        if (p.kind === 'method') return [`${p.title}的参数`, '开始计时', `15克粉${p.title}要多少水`, '冲出来太酸怎么办'];
        if (p.kind === 'drink') return [`${p.title}怎么做`, `${p.title}和拿铁有什么区别`, '打开饮品'];
        if (p.kind === 'origin') return [`${p.title.replace('（产区）', '')}的咖啡什么风味`, '什么是日晒处理', '拍豆袋'];
        return ['V60 怎么冲', '开始冲煮计时', '今天还能喝咖啡吗', '我的豆子状态', '什么是蜜处理', '冲出来太苦怎么办'];
      },
      tip: c => {
        const h = new Date().getHours();
        if ((c.path === '/c' || c.path === '/c/tool/caffeine') && h >= 14) {
          const now = caffeineNow(); if (now.today > 0) { const atBed = caffeineNow(bedtime().getTime()).body; if (atBed >= 1) return { key: 'caf', text: `按半衰期 ${S.set.halfLife || 5} 小时估算，到 ${S.set.bed || '23:00'} 体内约还有 ${Math.round(atBed)} mg 咖啡因。`, ask: '今天还能喝咖啡吗', btn: '详细' }; }
        }
        if (c.path === '/c' || c.path === '/c/mybeans') { const b = S.beans.find(x => !x.done && /进入/.test(beanStatus(x).t)); if (b) return { key: 'bean-' + b.id, text: `「${b.name}」${beanStatus(b).t}，正是好喝的时候。`, ask: '我的豆子状态', btn: '看看' }; }
        if (c.page && c.page.kind === 'method') return { key: 'm-' + c.page.id, text: '准备好了就开始计时，会按步骤提示注水。', ask: '开始计时', btn: '开始' };
        return null;
      },
    };
  }

  // ---------------------------------------------------------------- 手冲方案（js/brewplan.js）
  if (window.PINE_BREWPLAN) {
    try { window.PINE_BREWPLAN({ route, act, esc, ic, $, $$, sheet, closeSheet, toast, save, go, render, after, topbar, S, METHODS, beanStatus, startTimer, logSheet, fmt, fmtSec, num, uid, KB: B.extraction || {} }); }
    catch (e) { console.error('手冲方案加载失败', e); }
  }
};
