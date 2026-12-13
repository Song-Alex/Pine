/* Pine © 2026 Song-Alex. All rights reserved. 未经许可不得复制、修改、转载或商用。详见 LICENSE。 */
/* Pine 助手：Pine 的智能助手（原生 JS，无需构建）
   - 本机模式（默认，离线可用）：全文检索（BM25，中文按二元组切词）+ 指令理解。回答都取自应用里的资料并附链接，能直接打开页面、筛选、计时。
   - 大模型模式（可选）：用户填自己的 API Key（OpenAI 兼容接口或 Claude）。模型只依据本机检索到的资料和工具结果回答，并能通过工具调用操作应用。
   - 悬浮小助手：右下角的Pine 按钮，按当前页面给出建议和提示。
   各板块（app.js 调酒、coffee-app.js 咖啡）通过 provider 提供资料、技能、工具和提示，本文件只负责检索、对话和界面。 */
window.PINE_ASSIST_INIT = api => {
  'use strict';
  const { esc, ic, $, $$, go, toast, store, save, providers } = api;
  const uniq = a => [...new Set(a)];

  // ---------------------------------------------------------------- 设置与记录
  // 对话记录、开关存在 store.assist（会进备份）；API Key 单独存在 localStorage，不进备份文件
  store.assist = Object.assign({ hist: [], tips: true, fab: true }, store.assist || {});
  const AS = store.assist;
  const AI_KEY = 'pine.ai';
  const aiGet = () => { try { return Object.assign({ on: false, provider: 'deepseek', base: '', model: '', key: '' }, JSON.parse(localStorage.getItem(AI_KEY)) || {}); } catch (e) { return { on: false, provider: 'deepseek', base: '', model: '', key: '' }; } };
  const aiSet = v => { try { localStorage.setItem(AI_KEY, JSON.stringify(v)); } catch (e) { } };

  // ---------------------------------------------------------------- 检索：BM25 + 中文二元组
  const norm = s => String(s || '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const HAN = /[㐀-鿿豈-﫿]/;
  // 拉丁字母、数字按词；汉字按相邻两字；假名、韩文同汉字处理
  function tokens(s) {
    const out = [];
    for (const m of norm(s).matchAll(/[a-z0-9]+|[㐀-鿿豈-﫿぀-ヿ가-힯]+/g)) {
      const w = m[0];
      if (/^[a-z0-9]+$/.test(w)) { if (w.length >= 2 || /\d/.test(w)) out.push(w); continue; }
      if (w.length === 1) { out.push(w); continue; }
      for (let i = 0; i < w.length - 1; i++) out.push(w.slice(i, i + 2));
    }
    return out;
  }
  // 问句里的虚词、客套话：检索前去掉，免得“什么”“怎么”这类词把结果带偏
  const FILLER = /请问|请|帮我|帮忙|麻烦|一下|告诉我|给我|我想知道|想知道|我想|想要|我要|可以|能不能|能否|是否|怎么样|怎么|如何|为什么|为何|什么样|什么|哪些|哪个|哪种|哪款|有没有|是不是|是啥|是|的|了|吗|呢|吧|啊|呀|和|与|跟|及|还有|一种|一款|一杯|一个|关于|介绍|讲讲|说说|聊聊|你好|您好|[?？!！,，。、；;：:（）()“”"']/g;
  // 助手自己的名字（单独的 Pine 一词）也去掉；pineapple 这类不受影响
  const queryText = q => String(q).replace(/(^|[^a-z])pine(?![a-z])/gi, '$1 ').replace(FILLER, ' ').trim();
  // 索引用 MiniSearch（MIT，js/minisearch.js）：BM25 打分、字段加权、英文前缀与模糊匹配；分词换成上面的中文二元组
  // 约 3000 条资料、60 万字，一次建完要一两秒：打开面板时分批异步建（不卡页面），提问前等它建好
  let IX = null, building = null;
  function prep() {
    const docs = [];
    providers.forEach(p => { try { (p.docs ? p.docs() : []).forEach(d => docs.push(Object.assign({ mode: p.mode }, d))); } catch (e) { console.error(e); } });
    const ms = new window.MiniSearch({ fields: ['title', 'alias', 'text'], idField: 'k', tokenize: tokens, processTerm: t => t, searchOptions: { tokenize: tokens, processTerm: t => t } });
    return { docs, ms, rows: docs.map((d, i) => ({ k: i, title: d.title, alias: d.alias || '', text: d.text || '' })) };
  }
  function build() {
    if (IX) return Promise.resolve(IX);
    return building || (building = (async () => { const p = prep(); await p.ms.addAllAsync(p.rows, { chunkSize: 25 }); IX = { docs: p.docs, ms: p.ms }; building = null; return IX; })());
  }
  function index() {
    if (IX) return IX;
    const p = prep(); p.ms.addAll(p.rows);
    return (IX = { docs: p.docs, ms: p.ms });
  }
  const resetIndex = () => { IX = null; building = null; };
  function search(q, { mode = '', types = null, limit = 8 } = {}) {
    const ix = index(), qq = queryText(q), qn = norm(qq).replace(/\s+/g, '');
    if (!qn) return [];
    const res = ix.ms.search(qq, {
      boost: { title: 4, alias: 3, text: 1 }, combineWith: 'OR',
      // 单个汉字查前缀（能命中以它开头的二元组）；英文 3 个字母起查前缀，5 个字母起容忍拼错
      prefix: t => (t.length === 1 && HAN.test(t)) || (/^[a-z]{3,}$/.test(t)),
      fuzzy: t => (/^[a-z]{5,}$/.test(t) ? 0.2 : false),
    });
    let out = res.map(r => {
      let s = r.score; const d = ix.docs[r.id], tn = norm(d.title).replace(/\s+/g, '');
      if (tn === qn) s *= 2.2; else if (tn.includes(qn) || (qn.length >= 2 && qn.includes(tn) && tn.length >= 2)) s *= 1.6;
      if (mode && d.mode !== mode) s *= 0.7;
      return { d, s };
    });
    if (types) out = out.filter(x => types.includes(x.d.type));
    return out.sort((a, b) => b.s - a.s).slice(0, limit);
  }
  // 摘出最相关的一两句（按句子里命中的查询词数）
  function snippet(text, q, max = 150) {
    const t = String(text || ''), qt = uniq(tokens(queryText(q)));
    if (!t) return '';
    const sents = t.split(/(?<=[。！？!?；;\n])/).map(s => s.trim()).filter(Boolean);
    let best = 0, bs = -1;
    sents.forEach((s, i) => { const n = norm(s); const c = qt.reduce((a, w) => a + (n.includes(w) ? w.length : 0), 0); if (c > bs) { bs = c; best = i; } });
    let s = sents[best] || t;
    if (s.length < 60 && sents[best + 1]) s += sents[best + 1];
    return s.length > max ? s.slice(0, max) + '…' : s;
  }

  // ---------------------------------------------------------------- 本机理解：打开页面 + 各板块技能 + 检索兜底
  const ctx = () => {
    const h = location.hash.slice(1) || '/', [path, qs] = h.split('?');
    const mode = path === '/' ? 'launch' : /^\/c(\/|$)/.test(path) ? 'coffee' : 'cocktail';
    const c = { path, mode, q: Object.fromEntries(new URLSearchParams(qs || '')), page: null };
    providers.forEach(p => { if (p.mode === mode && p.page) { try { c.page = p.page(path, c.q) || c.page; } catch (e) { } } });
    return c;
  };
  const NAV = /^(?:请|帮我|麻烦)?\s*(?:打开|进入|去|到|跳到|跳转到|带我去|切换到|切到|看看|看一下|显示|开启|启动|用一下|我要用|我要去|回到|返回)\s*(.+)$/;
  function pages() { return providers.flatMap(p => (p.pages || []).map(x => Object.assign({ mode: p.mode }, x))); }
  function findPage(s, mode) {
    const t = norm(s).replace(/[\s的页面页界面功能工具一下吧呀]+$/g, '').replace(/\s+/g, '');
    if (!t) return null;
    let best = null, bl = 0;
    for (const p of pages()) for (const n of p.names) {
      const nn = norm(n).replace(/\s+/g, '');
      if ((t === nn || t.includes(nn)) && (nn.length > bl || (nn.length === bl && p.mode === mode))) { best = p; bl = nn.length; }
    }
    return best;
  }
  function doPage(p) {
    if (p.act) return { html: `好的，正在打开「${esc(p.title)}」。`, text: `打开${p.title}`, auto: { act: p.act, data: p.data || {} } };
    return { html: `好的，已打开「<a href="${esc(p.url)}">${esc(p.title)}</a>」。`, text: `打开${p.title}`, auto: { url: p.url } };
  }
  // 回答显示后再执行的操作：关掉面板，再跳页面或执行应用里的动作
  function runAuto(a) {
    if (!a) return;
    setTimeout(() => { closePanel(); setTimeout(() => { if (a.url) go(a.url); else if (a.act) api.act(a.act, a.data || {}); }, 260); }, 650);
  }
  function localAnswer(q) {
    const c = Object.assign(ctx(), { search, snippet }), s = String(q).trim();
    // 1. 打开页面
    const m = s.match(NAV);
    const pg = m ? findPage(m[1], c.mode) : (s.length <= 8 ? findPage(s, c.mode) : null);
    if (pg && (m || norm(s).replace(/\s+/g, '').length <= 8)) {
      // 只说了一个页面名（如“吧台”“粉水比”）时也直接打开
      if (m || pg.names.some(n => norm(n).replace(/\s+/g, '') === norm(s).replace(/\s+/g, ''))) return doPage(pg);
    }
    // 2. 各板块技能：当前板块优先
    let best = null;
    for (const p of providers) for (const sk of (p.skills || [])) {
      let r = null; try { r = sk(s, c); } catch (e) { console.error(e); }
      // 当前板块的技能加分，另一个板块的技能减分（在咖啡板块问“热的”“咖啡因”，不该被调酒的找酒抢走）
      if (r && r.score > 0) { const sc = r.score + (p.mode === c.mode || c.mode === 'launch' ? 0.5 : -0.8); if (sc >= 1.5 && (!best || sc > best.sc)) best = { sc, r }; }
    }
    if (best) { try { const out = best.r.run(); if (out) return out; } catch (e) { console.error(e); } }
    // 3. 检索兜底
    return searchAnswer(s, c);
  }
  function searchAnswer(s, c) {
    // “A 和 B 有什么区别”：两边各查一次，并排给出资料原文
    const cmp = s.match(/^(.{1,12}?)(?:和|与|跟|还是|vs\.?|VS)(.{1,12}?)(?:的|之间)?(?:有什么|有啥|有何)?(?:区别|不同|差别|差异)/);
    if (cmp) {
      const two = [cmp[1], cmp[2]].map(x => search(x, { mode: c.mode === 'launch' ? '' : c.mode, limit: 1 })[0]).filter(Boolean);
      if (two.length === 2 && two[0].d !== two[1].d) return { html: `<p>把两边的资料放在一起看：</p>${two.map(h => `<p><b><a href="${esc(h.d.url)}">${esc(h.d.title)}</a></b> <span class="faint small">${esc(h.d.typeL || '')}</span><br>${esc(snippet(h.d.text, h.d.title, 220))}</p>`).join('')}`, text: two.map(h => h.d.title).join(' / ') };
    }
    const hits = search(s, { mode: c.mode === 'launch' ? '' : c.mode, limit: 6 });
    if (!hits.length || hits[0].s < 1.2) {
      return { html: `<p>没有在应用资料里找到和「${esc(s)}」相关的内容。</p><p class="faint small">可以换个说法，或试试：${suggest(c).slice(0, 3).map(x => `「${esc(x)}」`).join('')}</p>`, text: '没有找到相关资料' };
    }
    const top = hits.filter(h => h.s >= hits[0].s * 0.35).slice(0, 5);
    const first = top[0].d;
    const html = `<p>在应用资料里找到这些：</p>
      <p><b><a href="${esc(first.url)}">${esc(first.title)}</a></b> <span class="faint small">${esc(first.typeL || '')}</span><br>${esc(snippet(first.text, s))}</p>
      ${top.length > 1 ? `<ul>${top.slice(1).map(h => `<li><a href="${esc(h.d.url)}">${esc(h.d.title)}</a> <span class="faint small">${esc(h.d.typeL || '')}</span></li>`).join('')}</ul>` : ''}`;
    return { html, text: top.map(h => h.d.title).join('、') };
  }
  function suggest(c) {
    let out = [];
    providers.forEach(p => { if (p.mode === c.mode && p.suggest) { try { out = out.concat(p.suggest(c) || []); } catch (e) { } } });
    if (!out.length) out = ['推荐一杯清爽的金酒鸡尾酒', '手冲怎么冲', '打开吧台', '切换到咖啡'];
    return uniq(out).slice(0, 6);
  }

  // ---------------------------------------------------------------- 大模型（可选）
  // OpenAI 兼容接口：浏览器直连需要服务商允许跨域；不允许时会提示并改用本机回答
  const PRESETS = {
    deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    qwen: { name: '通义千问（阿里云百炼）', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
    moonshot: { name: 'Kimi（月之暗面）', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
    zhipu: { name: '智谱 GLM（浏览器直连可能被拦，需自备代理）', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
    siliconflow: { name: '硅基流动', base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
    openrouter: { name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: '' },
    openai: { name: 'OpenAI', base: 'https://api.openai.com/v1', model: '' },
    anthropic: { name: 'Claude（Anthropic）', base: 'https://api.anthropic.com/v1', model: 'claude-haiku-5-5', anthropic: true },
    custom: { name: '其他 OpenAI 兼容接口', base: '', model: '' },
  };
  const aiReady = () => { const a = aiGet(); return a.on && a.key && (a.base || (PRESETS[a.provider] || {}).base) && (a.model || (PRESETS[a.provider] || {}).model); };
  const aiConf = () => { const a = aiGet(), p = PRESETS[a.provider] || PRESETS.custom; return { key: a.key, base: (a.base || p.base).replace(/\/+$/, ''), model: a.model || p.model, anthropic: !!p.anthropic, name: p.name }; };
  // 应用里能被模型调用的工具：各板块提供，名字前不加前缀（各板块自己保证不重名）
  function tools() {
    const base = [
      { name: 'search_app', description: '在 Pine 应用的本地资料里全文检索（鸡尾酒配方、材料、基酒品牌、调酒百科、咖啡冲煮法、饮品、产区、品种、术语、专题文章）。回答事实性问题前先用它查资料。', parameters: { type: 'object', properties: { query: { type: 'string', description: '检索词，中文或英文' }, mode: { type: 'string', enum: ['cocktail', 'coffee', ''], description: '限定板块，可留空' } }, required: ['query'] },
        run: a => ({ data: search(a.query, { mode: a.mode || '', limit: 6 }).map(h => ({ title: h.d.title, type: h.d.typeL, url: h.d.url, text: snippet(h.d.text, a.query, 400) })) }) },
      { name: 'open_page', description: '在应用里打开一个页面。url 必须是应用内路径（以 #/ 开头），来自资料或其他工具的结果。', parameters: { type: 'object', properties: { url: { type: 'string' } }, required: ['url'] },
        run: a => { const u = String(a.url || ''); if (!/^#\/[\w\-/%?=&,.]*$/.test(u)) return { error: '只能打开应用内路径' }; return { data: '回答结束后会打开 ' + u, auto: { url: u } }; } },
    ];
    return base.concat(providers.flatMap(p => p.tools || []));
  }
  function sysPrompt(c) {
    const pg = c.page ? `用户当前在「${c.page.title}」页面（${c.path}）${c.page.info ? '：' + c.page.info : ''}。` : `用户当前在 ${c.path}。`;
    return `你是「Pine」，Pine 应用里的智能伙伴。Pine 是一个离线可用的手机应用，有两个板块：Cocktail（鸡尾酒配方、吧台、基酒百科）和 Coffee（冲煮、饮品、豆子、咖啡知识）。
规则：
1. 事实只能来自【参考资料】和工具返回的结果。资料里没有的，直接说“应用资料里没有找到”，不要编造配方、用量、数字、年份、品牌或健康结论。
2. 用中文回答，简洁，先给结论；可以用简单 Markdown（**加粗**、列表）。
3. 提到应用里的内容时附链接，格式 [名称](#/路径)，路径只能用资料或工具给出的。
4. 用户要找酒、看配方、查吧台、计时、换算、打开页面时，优先调用工具完成，而不是只口头描述。
5. 涉及饮酒时提醒理性饮酒，不劝酒，不面向未成年人；涉及咖啡因与健康只引用资料里的数字。
${pg}当前板块：${c.mode === 'coffee' ? 'Coffee' : c.mode === 'cocktail' ? 'Cocktail' : '启动页'}。`;
  }
  function refsBlock(q, c) {
    const hits = search(q, { mode: c.mode === 'launch' ? '' : c.mode, limit: 6 }).filter(h => h.s >= 1);
    if (!hits.length) return '';
    return '【参考资料】（来自应用本地数据）\n' + hits.map((h, i) => `[${i + 1}] ${h.d.title}（${h.d.typeL || ''}，${h.d.url}）：${snippet(h.d.text, q, 360)}`).join('\n');
  }
  async function readSSE(res, onData) {
    const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const d = line.slice(5).trim(); if (d === '[DONE]') return;
        try { onData(JSON.parse(d)); } catch (e) { }
      }
    }
  }
  const httpErr = async res => {
    let msg = ''; try { const j = await res.json(); msg = (j.error && (j.error.message || j.error)) || j.message || ''; } catch (e) { }
    if (res.status === 401 || res.status === 403) return `API Key 无效或没有权限（${res.status}）`;
    if (res.status === 402) return '账户余额不足（402）';
    if (res.status === 429) return '请求太频繁或额度用完（429）';
    if (res.status === 404) return `接口地址或模型名不对（404）${msg ? '：' + msg : ''}`;
    return `服务返回错误 ${res.status}${msg ? '：' + String(msg).slice(0, 120) : ''}`;
  };
  // 一轮对话：可能多次调用工具，最后得到文字回答。onText 用于流式显示
  async function aiAnswer(q, onText, signal) {
    const c = ctx(), conf = aiConf(), T = tools(), ui = [];
    let auto = null;
    const hist = AS.hist.slice(-8).filter(m => m.text).map(m => ({ role: m.role === 'u' ? 'user' : 'assistant', content: m.text }));
    const refs = refsBlock(q, c);
    const user = (refs ? refs + '\n\n' : '') + '用户：' + q;
    const runTool = async (name, args) => {
      const t = T.find(x => x.name === name); if (!t) return { error: '没有这个工具' };
      try { const r = await t.run(args || {}); if (r && r.ui) ui.push(r.ui); if (r && r.auto) auto = r.auto; return r && 'data' in r ? r.data : r; } catch (e) { return { error: String(e.message || e) }; }
    };
    const cut = v => { const s = JSON.stringify(v); return s.length > 6000 ? s.slice(0, 6000) + '…' : s; };
    let text = '';
    if (conf.anthropic) {
      const msgs = hist.concat([{ role: 'user', content: user }]);
      for (let round = 0; round < 5; round++) {
        const res = await fetch(conf.base + '/messages', {
          method: 'POST', signal,
          headers: { 'content-type': 'application/json', 'x-api-key': conf.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model: conf.model, max_tokens: 1200, system: sysPrompt(c), messages: msgs, tools: T.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters })) }),
        });
        if (!res.ok) throw new Error(await httpErr(res));
        const j = await res.json(), uses = (j.content || []).filter(b => b.type === 'tool_use');
        text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
        if (text) onText(text);
        if (!uses.length || j.stop_reason !== 'tool_use') break;
        msgs.push({ role: 'assistant', content: j.content });
        const results = [];
        for (const u of uses) results.push({ type: 'tool_result', tool_use_id: u.id, content: cut(await runTool(u.name, u.input)) });
        msgs.push({ role: 'user', content: results });
      }
    } else {
      const msgs = [{ role: 'system', content: sysPrompt(c) }].concat(hist, [{ role: 'user', content: user }]);
      const defs = T.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } }));
      for (let round = 0; round < 5; round++) {
        const res = await fetch(conf.base + '/chat/completions', {
          method: 'POST', signal,
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + conf.key },
          body: JSON.stringify({ model: conf.model, messages: msgs, tools: defs, temperature: 0.3, stream: true }),
        });
        if (!res.ok) throw new Error(await httpErr(res));
        let part = ''; const calls = [];
        const onData = j => {
          const ch = j.choices && j.choices[0]; if (!ch) return;
          const d = ch.delta || ch.message || {};
          if (d.content) { part += d.content; onText(text + part); }
          (d.tool_calls || []).forEach(tc => {
            const k = tc.index != null ? tc.index : calls.length;
            const x = calls[k] || (calls[k] = { id: '', name: '', args: '' });
            if (tc.id) x.id = tc.id; if (tc.function) { if (tc.function.name) x.name += tc.function.name; if (tc.function.arguments) x.args += tc.function.arguments; }
          });
        };
        if ((res.headers.get('content-type') || '').includes('text/event-stream') && res.body) await readSSE(res, onData);
        else { const j = await res.json(); onData({ choices: [{ delta: (j.choices && j.choices[0] && j.choices[0].message) || {} }] }); }
        text += part;
        const cs = calls.filter(x => x && x.name);
        if (!cs.length) break;
        msgs.push({ role: 'assistant', content: part || null, tool_calls: cs.map((x, i) => ({ id: x.id || 'call_' + round + '_' + i, type: 'function', function: { name: x.name, arguments: x.args || '{}' } })) });
        for (let i = 0; i < cs.length; i++) {
          let args = {}; try { args = JSON.parse(cs[i].args || '{}'); } catch (e) { }
          msgs.push({ role: 'tool', tool_call_id: cs[i].id || 'call_' + round + '_' + i, content: cut(await runTool(cs[i].name, args)) });
        }
      }
    }
    return { text, ui, auto };
  }

  // ---------------------------------------------------------------- 简单 Markdown（先转义再处理；链接只允许应用内路径和 https）
  function md(s) {
    const inline = t => esc(t)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((#\/[^)\s]*|https:\/\/[^)\s]+)\)/g, (_, a, u) => u.startsWith('#') ? `<a href="${u}">${a}</a>` : `<a href="${u}" target="_blank" rel="noopener noreferrer">${a}</a>`);
    const out = []; let list = null;
    for (const raw of String(s || '').split('\n')) {
      const l = raw.trim();
      const li = l.match(/^(?:[-*•]|\d+[.)、])\s+(.*)$/);
      if (li) { const tag = /^\d/.test(l) ? 'ol' : 'ul'; if (!list || list.tag !== tag) { if (list) out.push(`</${list.tag}>`); list = { tag }; out.push(`<${tag}>`); } out.push(`<li>${inline(li[1])}</li>`); continue; }
      if (list) { out.push(`</${list.tag}>`); list = null; }
      const h = l.match(/^#{1,4}\s+(.*)$/);
      if (h) out.push(`<h4>${inline(h[1])}</h4>`); else if (l) out.push(`<p>${inline(l)}</p>`);
    }
    if (list) out.push(`</${list.tag}>`);
    return out.join('');
  }

  // ---------------------------------------------------------------- 界面：悬浮按钮、提示气泡、对话面板
  const SPARK = '<path d="M12 3c.5 3.5 2.5 5.5 6 6-3.5.5-5.5 2.5-6 6-.5-3.5-2.5-5.5-6-6 3.5-.5 5.5-2.5 6-6z"/><path d="M19 15c.2 1.3.9 2 2.2 2.2-1.3.2-2 .9-2.2 2.2-.2-1.3-.9-2-2.2-2.2 1.3-.2 2-.9 2.2-2.2z"/>';
  const PINE_FACE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l5 6h-2.5l4 5h-3l3.5 5h-14l3.5-5h-3l4-5H7z"/><path d="M12 18.5v3"/><circle cx="10" cy="12.5" r=".6" fill="currentColor"/><circle cx="14" cy="12.5" r=".6" fill="currentColor"/></svg>`;
  const fab = document.createElement('button');
  fab.className = 'as-fab hide'; fab.title = '问 Pine'; fab.setAttribute('aria-label', '打开 Pine 助手'); fab.innerHTML = PINE_FACE;
  const tip = document.createElement('div'); tip.className = 'as-tip hide';
  document.body.append(fab, tip);

  // ---------------------------------------------------------------- 悬浮按钮可拖动：按住拖到任意位置，松手后留在那里（位置按屏幕比例记住，转屏也不跑出屏幕）
  const SZ = 52, M = 6;
  const bounds = () => {
    // 下边界停在底部标签栏上方，免得挡住导航
    const tabs = document.getElementById('tabs'), tb = tabs && !tabs.classList.contains('hide') ? tabs.getBoundingClientRect().top : innerHeight;
    return { minX: M, minY: M, maxX: innerWidth - SZ - M, maxY: Math.min(innerHeight, tb) - SZ - M };
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function placeFab(x, y) {
    const b = bounds(); x = clamp(x, b.minX, b.maxX); y = clamp(y, b.minY, b.maxY);
    Object.assign(fab.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    return { x, y };
  }
  function restoreFab() {
    const p = AS.pos;
    document.body.classList.toggle('fab-default', !p);
    if (!innerWidth || !innerHeight) return;   // 页面在后台、尺寸为 0 时不动
    if (!p || !isFinite(p.x) || !isFinite(p.y)) { Object.assign(fab.style, { left: '', top: '', right: '', bottom: '' }); return; }
    placeFab(p.x * innerWidth, p.y * innerHeight);
  }
  let drag = null;
  fab.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const r = fab.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
    fab.setPointerCapture(e.pointerId);
  });
  fab.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    // 移动超过 6px 才算拖动，轻点仍是打开
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    if (!drag.moved) { drag.moved = true; fab.classList.add('dragging'); hideTip(); }
    placeFab(e.clientX - drag.ox, e.clientY - drag.oy);
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved; drag = null; fab.classList.remove('dragging');
    if (moved && innerWidth && innerHeight) { const r = fab.getBoundingClientRect(); AS.pos = { x: r.left / innerWidth, y: r.top / innerHeight }; save(); document.body.classList.remove('fab-default'); }
    else if (e.type === 'pointerup') openPanel();
  };
  fab.addEventListener('pointerup', endDrag);
  fab.addEventListener('pointercancel', endDrag);
  // 键盘用户：回车/空格打开
  fab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPanel(); } });
  window.addEventListener('resize', restoreFab);
  restoreFab();
  let panel = null, mask = null, busy = null, isOpen = false;
  function renderMsg(m) {
    const el = document.createElement('div'); el.className = 'as-msg ' + (m.role === 'u' ? 'u' : 'a');
    el.innerHTML = m.role === 'u' ? esc(m.text) : (m.html || md(m.text)) + (m.ui ? m.ui : '') + (m.acts && m.acts.length ? `<div class="as-acts">${m.acts.map(a => a.url ? `<a class="btn sm" href="${esc(a.url)}">${esc(a.label)}</a>` : a.ask ? `<button class="btn sm" data-ask="${esc(a.ask)}">${esc(a.label)}</button>` : a.act ? `<button class="btn sm" data-run="${esc(a.act)}" data-arg="${esc(JSON.stringify(a.data || {}))}">${esc(a.label)}</button>` : '').join('')}</div>` : '') + (m.src ? `<span class="as-src">${esc(m.src)}</span>` : '');
    return el;
  }
  function drawLog() {
    const log = $('.as-log', panel); log.innerHTML = '';
    if (!AS.hist.length) log.appendChild(renderMsg({ role: 'a', html: hello() }));
    AS.hist.forEach(m => log.appendChild(renderMsg(m)));
    log.scrollTop = log.scrollHeight;
  }
  function hello() {
    const c = ctx();
    return `<p>你好，我是 Pine 🌲 可以帮你：</p><ul><li>找酒、找冲煮法：“推荐一杯不太甜的金酒鸡尾酒”</li><li>看配方和做法：“莫吉托怎么做”“V60 怎么冲”</li><li>查知识：“什么是蜜处理”“金巴利可以用什么代替”</li><li>打开页面：“打开吧台”“开始冲煮计时”</li></ul><p class="faint small">按住右下角的 Pine 按钮可以把它拖到任意位置。</p><p class="faint small">${aiReady() ? `已连接大模型（${esc(aiConf().name)}），回答只依据应用里的资料。` : '现在是本机模式：离线可用，回答都来自应用里的资料。'}${c.page ? `当前页面：${esc(c.page.title)}。` : ''}</p>`;
  }
  function drawSug() { const c = ctx(); $('.as-sug', panel).innerHTML = suggest(c).map(s => `<button class="chip sm" data-ask="${esc(s)}">${esc(s)}</button>`).join(''); }
  function openPanel(ask) {
    hideTip();
    if (!panel) {
      // 遮罩用自己的类名：应用切页时会清掉所有 .sheet-mask
      mask = document.createElement('div'); mask.className = 'as-mask'; mask.onclick = closePanel;
      panel = document.createElement('div'); panel.className = 'as-panel';
      panel.innerHTML = `<div class="as-head"><span class="as-av">${PINE_FACE}</span><div class="grow"><b>Pine</b><span id="asSub"></span></div>
        <button class="icon-btn" data-as="set" title="助手设置">${ic('gear')}</button><button class="icon-btn" data-as="clear" title="清空对话">${ic('trash')}</button><button class="icon-btn" data-as="close" title="关闭">${ic('close')}</button></div>
        <div class="as-log" aria-live="polite"></div><div class="as-sug"></div>
        <form class="as-in"><textarea rows="1" placeholder="问我，或者说“打开吧台”…" enterkeyhint="send" aria-label="输入问题"></textarea><button class="btn primary" type="submit">发送</button></form>`;
      panel.addEventListener('click', e => {
        const b = e.target.closest('button,a'); if (!b) return;
        if (b.dataset.as === 'close') closePanel();
        else if (b.dataset.as === 'clear') { AS.hist = []; save(); drawLog(); }
        else if (b.dataset.as === 'set') settings();
        else if (b.dataset.ask) send(b.dataset.ask);
        else if (b.dataset.run) { let d = {}; try { d = JSON.parse(b.dataset.arg || '{}'); } catch (x) { } closePanel(); setTimeout(() => api.act(b.dataset.run, d), 260); }
        else if (b.tagName === 'A' && (b.getAttribute('href') || '').startsWith('#/')) { closePanel(); }
      });
      const ta = $('textarea', panel), form = $('form', panel);
      ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(110, ta.scrollHeight) + 'px'; });
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
      form.onsubmit = e => { e.preventDefault(); const v = ta.value.trim(); if (!v) return; ta.value = ''; ta.style.height = ''; send(v); };
      document.body.append(mask, panel);
      // 手机键盘弹出时，面板跟着可见区域缩小，输入框不被挡住
      const vv = window.visualViewport;
      if (vv) {
        const fit = () => { const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); panel.style.bottom = kb + 'px'; panel.style.height = kb > 80 ? Math.min(vv.height - 8, 760) + 'px' : ''; };
        vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
      }
    }
    $('#asSub', panel).textContent = aiReady() ? `大模型 · ${aiConf().name}` : '本机模式 · 离线可用';
    drawLog(); drawSug();
    build();
    // 用标记记开关状态：只看 class 的话，“刚打开就关”会因为 class 要等下一帧才加上而关不掉
    isOpen = true;
    requestAnimationFrame(() => { if (!isOpen) return; mask.classList.add('show'); panel.classList.add('show'); });
    fab.classList.add('hide');
    if (ask) send(ask); else setTimeout(() => { if (matchMedia('(pointer:fine)').matches) $('textarea', panel).focus(); }, 260);
  }
  function closePanel() {
    if (!panel || !isOpen) return;
    isOpen = false;
    mask.classList.remove('show'); panel.classList.remove('show');
    if (busy) { busy.abort(); busy = null; }
    syncFab();
  }
  async function send(q) {
    if (busy) return;
    const log = $('.as-log', panel);
    if (!AS.hist.length) log.innerHTML = '';
    const um = { role: 'u', text: q }; AS.hist.push(um); log.appendChild(renderMsg(um));
    const wait = renderMsg({ role: 'a', html: '<span class="as-typing"><i></i><i></i><i></i></span>' }); log.appendChild(wait); log.scrollTop = log.scrollHeight;
    let am;
    // 打开页面这类明确指令、以及离线时，直接用本机理解；其余交给大模型（失败再退回本机）
    const local = !aiReady() || !navigator.onLine || NAV.test(q) || (findPage(q, ctx().mode) && q.length <= 8);
    let auto = null;
    if (!IX) { busy = { abort() { } }; await build(); busy = null; }
    if (local) {
      const r = localAnswer(q);
      am = { role: 'a', html: r.html, text: r.text, acts: r.acts, src: '本机资料' }; auto = r.auto;
    } else {
      busy = new AbortController();
      try {
        const r = await aiAnswer(q, t => { wait.innerHTML = md(t); log.scrollTop = log.scrollHeight; }, busy.signal);
        am = { role: 'a', text: r.text || '（没有返回内容）', ui: r.ui.join(''), src: aiConf().name }; auto = r.auto;
      } catch (e) {
        if (e.name === 'AbortError') { wait.remove(); busy = null; return; }
        const r = localAnswer(q);
        const why = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? '连接不上大模型服务（可能是网络问题，或这家服务不允许浏览器直接访问）' : e.message;
        am = { role: 'a', html: `<p class="faint small">${esc(why)}，先用本机资料回答：</p>` + r.html, text: r.text, acts: r.acts, src: '本机资料' }; auto = r.auto;
      }
      busy = null;
    }
    wait.replaceWith(renderMsg(am));
    AS.hist.push(am); AS.hist = AS.hist.slice(-60); save();
    log.scrollTop = log.scrollHeight;
    drawSug();
    runAuto(auto);
  }

  // ---------------------------------------------------------------- 助手设置
  function settings() {
    const a = aiGet();
    const s = api.sheet(`<h3>Pine 助手设置</h3>
      <label class="row" style="justify-content:space-between;padding:6px 0"><span>显示悬浮按钮</span><input type="checkbox" id="asFab" ${AS.fab ? 'checked' : ''}></label>
      <label class="row" style="justify-content:space-between;padding:6px 0"><span>按页面给出小提示</span><input type="checkbox" id="asTips" ${AS.tips ? 'checked' : ''}></label>
      <div class="row" style="justify-content:space-between;padding:6px 0"><span>悬浮按钮位置 <span class="faint small">按住按钮可拖到任意位置</span></span><button class="btn sm" id="asPos" ${AS.pos ? '' : 'disabled'}>恢复默认</button></div>
      <div class="fgroup"><h4>接入大模型（可选）</h4>
        <p class="faint small" style="margin:0 0 8px">默认用本机资料回答，离线可用、不联网。接入后回答更自然，能理解更复杂的问题，但需要联网和你自己的 API Key（费用由服务商按用量收取）。
        开启后，你的问题、当前页面名称和检索到的资料片段会发送给所选服务商；Key 只保存在这台设备的浏览器里，不会写进备份文件。</p>
        <label class="row" style="justify-content:space-between;padding:6px 0"><span>使用大模型</span><input type="checkbox" id="aiOn" ${a.on ? 'checked' : ''}></label>
        <label class="small faint">服务商<select id="aiProv" class="txt" style="width:100%;margin:4px 0 8px">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}" ${a.provider === k ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <label class="small faint">接口地址<input id="aiBase" class="txt" style="width:100%;margin:4px 0 8px" placeholder="" value="${esc(a.base)}" autocomplete="off" spellcheck="false"></label>
        <label class="small faint">模型<input id="aiModel" class="txt" style="width:100%;margin:4px 0 8px" placeholder="" value="${esc(a.model)}" autocomplete="off" spellcheck="false"></label>
        <label class="small faint">API Key<input id="aiKey" class="txt" type="password" style="width:100%;margin:4px 0 8px" placeholder="粘贴你自己的 Key" value="${esc(a.key)}" autocomplete="off" spellcheck="false"></label>
        <div class="row wrap"><button class="btn sm" id="aiTest">测试连接</button><button class="btn sm" id="aiDel">清除 Key</button></div>
        <p class="faint small" id="aiMsg" style="margin:8px 0 0"></p></div>
      <div class="sheet-foot"><button class="btn primary grow" id="asSave">保存</button></div>`);
    const ph = () => { const p = PRESETS[$('#aiProv', s).value] || PRESETS.custom; $('#aiBase', s).placeholder = p.base || 'https://…/v1'; $('#aiModel', s).placeholder = p.model || '填写模型名'; };
    $('#aiProv', s).onchange = ph; ph();
    $('#asPos', s).onclick = e => { AS.pos = null; save(); restoreFab(); e.target.disabled = true; toast('已恢复到右下角'); };
    const read = () => ({ on: $('#aiOn', s).checked, provider: $('#aiProv', s).value, base: $('#aiBase', s).value.trim(), model: $('#aiModel', s).value.trim(), key: $('#aiKey', s).value.trim() });
    $('#aiDel', s).onclick = () => { $('#aiKey', s).value = ''; $('#aiOn', s).checked = false; };
    $('#aiTest', s).onclick = async () => {
      const keep = aiGet(); aiSet(Object.assign(read(), { on: true }));
      const msg = $('#aiMsg', s); msg.textContent = '测试中…';
      try { const r = await aiAnswer('请只回复“连接成功”四个字。', () => { }); msg.textContent = '✓ ' + (r.text || '已连接').slice(0, 40); }
      catch (e) { msg.textContent = '✗ ' + (/Failed to fetch|NetworkError|Load failed/i.test(e.message) ? '连接不上：网络不通，或这家服务不允许浏览器直接访问' : e.message); }
      aiSet(keep);
    };
    $('#asSave', s).onclick = () => {
      AS.fab = $('#asFab', s).checked; AS.tips = $('#asTips', s).checked; save();
      aiSet(read()); api.closeSheet(); toast('已保存'); syncFab();
      if (panel) $('#asSub', panel).textContent = aiReady() ? `大模型 · ${aiConf().name}` : '本机模式 · 离线可用';
    };
  }

  // ---------------------------------------------------------------- 悬浮按钮显示与页面提示
  function syncFab() {
    const c = ctx(), open = isOpen;
    fab.classList.toggle('hide', !AS.fab || c.mode === 'launch' || open || !!document.querySelector('.age-gate'));
  }
  let tipT = 0, lastTip = 0;
  const seenTips = new Set();
  function hideTip() { tip.classList.add('hide'); }
  // 提示气泡跟着按钮：按钮在右半边时气泡在它左侧，在左半边时在右侧；按钮靠顶部时气泡往下对齐
  function placeTip() {
    const r = fab.getBoundingClientRect(), right = r.left + r.width / 2 > innerWidth / 2, low = r.top > 140;
    Object.assign(tip.style, right ? { right: (innerWidth - r.left + 8) + 'px', left: 'auto' } : { left: (r.right + 8) + 'px', right: 'auto' },
      low ? { bottom: (innerHeight - r.bottom + 4) + 'px', top: 'auto' } : { top: (r.top + 4) + 'px', bottom: 'auto' });
    tip.classList.toggle('left', !right); tip.classList.toggle('top', !low);
  }
  function maybeTip() {
    clearTimeout(tipT); hideTip();
    if (!AS.tips || !AS.fab) return;
    tipT = setTimeout(() => {
      const c = ctx(); if (c.mode === 'launch' || isOpen || document.querySelector('.sheet.show, .age-gate')) return;
      if (Date.now() - lastTip < 60000) return;
      let t = null;
      for (const p of providers) if (p.mode === c.mode && p.tip) { try { t = p.tip(c); } catch (e) { } if (t) break; }
      if (!t || seenTips.has(t.key || t.text)) return;
      seenTips.add(t.key || t.text); lastTip = Date.now();
      tip.innerHTML = `${esc(t.text)}${t.ask ? `<button data-ask="${esc(t.ask)}">${esc(t.btn || '问问 Pine')}</button>` : ''}<button data-x aria-label="关闭提示">×</button>`;
      tip.classList.remove('hide');
      placeTip();
      setTimeout(hideTip, 12000);
    }, 1400);
  }
  tip.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ask) openPanel(b.dataset.ask); else hideTip(); });
  window.addEventListener('hashchange', () => { syncFab(); maybeTip(); });
  new MutationObserver(syncFab).observe(document.body, { childList: true });
  setTimeout(() => { syncFab(); maybeTip(); }, 300);
  // 索引不在启动时预建（手机上会占用 CPU 和内存、拖慢点击）；手指一碰到 Pine 按钮就开始分批建
  fab.addEventListener('pointerdown', () => build(), { passive: true });

  return { open: openPanel, close: closePanel, search, snippet, localAnswer, resetIndex, tokens, md, settings, providers };
};
