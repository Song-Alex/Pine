/* Pine 图片能力：拍照/图库、压缩、IndexedDB 存图、OCR 文字识别、条码扫描、文字匹配。
   OCR 与条码库体积较大，只在第一次使用时加载，之后由 Service Worker 缓存，离线可用。 */
window.PineVision = (() => {
  'use strict';
  // ---------------------------------------------------------------- IndexedDB 存图
  const DB = 'pine-images', STORE = 'img';
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(STORE, mode); const s = t.objectStore(STORE); const r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
  const urls = {};
  const img = {
    put: (id, blob) => tx('readwrite', s => s.put(blob, id)).then(() => { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } return id; }),
    get: id => tx('readonly', s => s.get(id)),
    del: id => tx('readwrite', s => s.delete(id)).then(() => { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } }),
    keys: () => tx('readonly', s => s.getAllKeys()),
    async url(id) { if (!id) return ''; if (urls[id]) return urls[id]; const b = await img.get(id); return b ? (urls[id] = URL.createObjectURL(b)) : ''; },
    // 把页面里所有 <img data-img="id"> 填上图片
    async hydrate(root = document) { for (const el of root.querySelectorAll('img[data-img]')) { const u = await img.url(el.dataset.img); if (u) { el.src = u; el.classList.add('ok'); } else el.remove(); } },
  };

  // ---------------------------------------------------------------- 选图 / 拍照
  function pick({ camera = false } = {}) {
    return new Promise(ok => {
      const i = document.createElement('input');
      i.type = 'file'; i.accept = 'image/*';
      if (camera) i.setAttribute('capture', 'environment');
      i.style.display = 'none';
      i.onchange = () => { ok(i.files && i.files[0] || null); i.remove(); };
      document.body.appendChild(i); i.click();
      // 用户取消时部分浏览器不触发 change，30 秒后清理
      setTimeout(() => i.remove(), 30000);
    });
  }
  // 用 onload 而不是 decode()：部分浏览器在页面不可见时 decode() 不会完成
  function load(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error('图片无法读取')); };
      im.src = url;
    });
  }
  // 缩放到最长边 max，导出 JPEG
  async function compress(file, max = 720, q = 0.8) {
    const im = file instanceof HTMLImageElement ? file : await load(file);
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
  }
  // OCR 预处理：放大到合适尺寸、灰度、拉伸对比度
  async function prepForOcr(file) {
    const im = await load(file);
    // 长边缩放到约 1800px：太小识别不出，太大手机内存吃紧
    const long = Math.max(im.naturalWidth, im.naturalHeight), k = Math.max(0.4, Math.min(2, 1800 / long));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    let lo = 255, hi = 0; const gray = new Uint8ClampedArray(p.length / 4);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) { const v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; gray[j] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
    const span = Math.max(1, hi - lo);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) { const v = (gray[j] - lo) * 255 / span; p[i] = p[i + 1] = p[i + 2] = v; }
    g.putImageData(d, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------- 脚本按需加载
  const loaded = {};
  const script = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; no(new Error('加载失败：' + src)); }; document.head.appendChild(s); }));
  const base = () => new URL('vendor/', document.baseURI).href;

  // ---------------------------------------------------------------- 识别引擎选择
  // paddle：PaddleOCR PP-OCRv5（中文增强，首次下载约 33MB）；tess：tesseract.js（轻量，约 9MB）
  const PREF = 'pine.ocr';
  const engine = {
    get() { try { return localStorage.getItem(PREF) || 'paddle'; } catch (e) { return 'paddle'; } },
    set(v) { try { localStorage.setItem(PREF, v); } catch (e) { } },
    // 模型是否已下载到本机（缓存里有 rec.onnx 就算已下载）
    async ready(name = 'paddle') {
      if (!('caches' in window)) return false;
      const f = name === 'paddle' ? 'paddle/rec.onnx' : 'tesseract/lang/chi_sim.traineddata.gz';
      try { return !!(await caches.match(base() + f, { ignoreSearch: true })); } catch (e) { return false; }
    },
  };
  async function ocr(file, o = {}) {
    const name = o.engine || engine.get();
    if (name === 'paddle') {
      try { return await paddleOcr(file, o); }
      catch (e) {
        console.error(e);
        o.onProgress && o.onProgress(0, '增强识别不可用，改用轻量识别');
      }
    }
    return tessOcr(file, o);
  }

  // ---------------------------------------------------------------- OCR（PaddleOCR PP-OCRv5，自托管）
  // 库：paddleocr（MIT）+ onnxruntime-web（MIT）；模型：PaddleOCR 官方 PP-OCRv5 mobile（Apache-2.0）
  const PADDLE_SIZES = { 'det.onnx': 4826518, 'rec.onnx': 16560873, 'ort-wasm-simd-threaded.wasm': 11210254 };
  // 带进度的下载
  async function fetchBuf(url, total, onBytes) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('下载失败：' + url);
    const len = +res.headers.get('content-length') || total;
    if (!res.body || !onBytes) return res.arrayBuffer();
    const rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes(Math.min(got, len)); }
    const out = new Uint8Array(got); let p = 0; for (const c of parts) { out.set(c, p); p += c.length; }
    return out.buffer;
  }
  let paddle = null;
  function loadPaddle(onProgress) {
    if (paddle) return paddle;
    return (paddle = (async () => {
      const B = base() + 'paddle/';
      const files = Object.keys(PADDLE_SIZES), total = files.reduce((s, f) => s + PADDLE_SIZES[f], 0), got = {};
      const tick = () => { const n = files.reduce((s, f) => s + (got[f] || 0), 0); onProgress && onProgress(n / total * 0.95, `加载中文增强识别（首次约 ${Math.round(total / 1048576)}MB，之后离线可用）`); };
      const buf = {};
      const [, P, dict] = await Promise.all([
        script(B + 'ort.wasm.min.js'),
        import(B + 'paddleocr.mjs'),
        fetch(B + 'dict.txt').then(r => { if (!r.ok) throw new Error('字典下载失败'); return r.text(); }),
        ...files.map(f => fetchBuf(B + f, PADDLE_SIZES[f], n => { got[f] = n; tick(); }).then(b => { buf[f] = b; })),
      ]);
      const wasm = buf['ort-wasm-simd-threaded.wasm'], det = buf['det.onnx'], rec = buf['rec.onnx'];
      const ort = window.ort;
      // 没有跨源隔离时不能多线程；把已下载的 wasm 直接交给 ORT，避免重复下载
      ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = B; ort.env.wasm.wasmBinary = wasm;
      onProgress && onProgress(0.97, '初始化识别模型');
      // CTC 解码：0 号是空白符，末尾补一个空格（与 PaddleOCR 的 use_space_char 一致）
      const svc = await P.PaddleOcrService.createInstance({
        ort,
        detection: { modelBuffer: det, maxSideLength: 1280 },
        recognition: { modelBuffer: rec, charactersDictionary: ['', ...dict.split('\n'), ' '] },
      });
      // 记下最近一次识别用的图像，语言包要在同样的文字框上再认一遍
      const run0 = svc.recognitionService.run.bind(svc.recognitionService);
      svc.recognitionService.run = (image, det, opts) => { svc.lastImage = image; return run0(image, det, opts); };
      svc.P = P; svc.ort = ort;
      return svc;
    })().catch(e => { paddle = null; throw e; }));
  }

  // ---------------------------------------------------------------- 其他语言的识别包（可选下载）
  // 主模型认简体、繁体、英文、日文，也能认法、西、德等语言的大部分重音字母。
  // 下面这些是 PaddleOCR 官方的 PP-OCRv5 多语言识别模型（Apache-2.0），由官方 Paddle 格式转成 ONNX。
  // 只换“识别”这一步，文字框检测仍用主模型；装了的语言包会在每个没把握的文字框上各认一遍，取置信度最高的结果。
  const PACKS = {
    latin: { name: '欧洲语言', desc: '法、西、葡、意、德、荷及北欧、东欧拉丁字母和越南文', size: 8064539 },
    korean: { name: '韩文', desc: '同时认英文和数字', size: 13441299 },
    eslav: { name: '俄文', desc: '俄、乌克兰、白俄罗斯文', size: 7910143 },
    th: { name: '泰文', desc: '同时认英文和数字', size: 7913531 },
    el: { name: '希腊文', desc: '同时认英文和数字', size: 7831251 },
  };
  const PACK_PREF = 'pine.ocr.packs';
  const packs = {
    list: PACKS,
    on() { try { return (JSON.parse(localStorage.getItem(PACK_PREF)) || []).filter(k => PACKS[k]); } catch (e) { return []; } },
    set(ks) { try { localStorage.setItem(PACK_PREF, JSON.stringify(ks)); } catch (e) { } },
    async ready(k) {
      if (!('caches' in window)) return false;
      try { return !!(await caches.match(base() + `paddle/lang/${k}.onnx`, { ignoreSearch: true })); } catch (e) { return false; }
    },
    // 下载并启用；主模型没下载时一起下载
    async add(k, onProgress) {
      await loadPaddle(p => onProgress && onProgress(p * 0.5, '下载主识别模型'));
      await loadPack(k, (p, t) => onProgress && onProgress(0.5 + p * 0.5, t));
      packs.set([...new Set([...packs.on(), k])]);
    },
    async remove(k) {
      packs.set(packs.on().filter(x => x !== k)); delete packLoaded[k];
      try { const c = await caches.open('pine-vendor-1'); await c.delete(base() + `paddle/lang/${k}.onnx`); await c.delete(base() + `paddle/lang/${k}.txt`); } catch (e) { }
    },
  };
  const packLoaded = {};
  function loadPack(k, onProgress) {
    if (packLoaded[k]) return packLoaded[k];
    return (packLoaded[k] = (async () => {
      const svc = await loadPaddle();
      const B = base() + 'paddle/lang/', P = PACKS[k];
      const [buf, dict] = await Promise.all([
        fetchBuf(B + k + '.onnx', P.size, n => onProgress && onProgress(n / P.size, `下载${P.name}识别包（约 ${Math.round(P.size / 1048576)}MB）`)),
        fetch(B + k + '.txt').then(r => { if (!r.ok) throw new Error('字典下载失败'); return r.text(); }),
      ]);
      const session = await svc.ort.InferenceSession.create(buf);
      const rs = new svc.P.RecognitionService(svc.ort, session, { charactersDictionary: ['', ...dict.split('\n'), ' '] });
      return { k, rs, opts: rs.resolveRuntimeOptions({}) };
    })().catch(e => { delete packLoaded[k]; throw e; }));
  }
  const HAN_KANA = /[぀-ヿ一-鿿]/;
  // 用已启用的语言包重认没把握的文字框：主模型认出汉字/假名且有把握的不动
  async function applyPacks(svc, raw, used, image) {
    const ps = (await Promise.all(packs.on().map(k => loadPack(k).catch(() => null)))).filter(Boolean);
    if (!ps.length || !image) return raw;
    const done = new Set();
    // 只由“俄文里也有”的字母组成的行（CopT、KaTyppa）：俄文包认出西里尔字母、把握差不多时用俄文包的
    const LOOK = /^[ABCEHKMOPTXYaceopxybt0-9\s:.,;\-–()!?'"\/%]+$/;
    const tryOn = async (x, list, margin) => {
      let best = x, win = '';
      for (const p of list) {
        const r = await p.rs.processBox({ image, box: x.box }, p.opts);
        if (!r || !r.text.trim()) continue;
        const cyr = p.k === 'eslav' && !win && LOOK.test(x.text) && /[Ѐ-ӿ]/.test(r.text) && r.confidence > x.confidence - 0.05;
        if (cyr || r.confidence > best.confidence + margin) { best = r; win = p.k; }
      }
      if (win) { x.text = best.text; x.confidence = best.confidence; used.add(win); done.add(x); }
    };
    for (const x of raw) {
      if (HAN_KANA.test(x.text) && x.confidence >= 0.8) continue;
      if (x.confidence >= 0.93 && !/[^\x00-\x7f]/.test(x.text)) continue;
      await tryOn(x, ps, 0.02);
    }
    // 第二遍：图上已经认出某种文字时，其余行也用这个语言包核对一遍。
    // 俄文大写字母很像拉丁字母（“Сорт”会被主模型当成“CopT”且很有把握），韩文也可能被认成像样的汉字
    const won = ps.filter(p => used.has(p.k));
    if (won.length) for (const x of raw) if (!done.has(x)) await tryOn(x, won, HAN_KANA.test(x.text) ? 0.05 : 0.02);
    // 字形完全相同的行（“Сорт”和“CopT”）模型也分不出：图上确认是俄文时，整行都是同形字母的转成西里尔字母
    if (used.has('eslav')) {
      const CY = { A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', K: 'К', M: 'М', O: 'О', P: 'Р', T: 'Т', X: 'Х', Y: 'У', a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у', b: 'ь', t: 'т' };
      for (const x of raw) if (LOOK.test(x.text) && (x.text.match(/[A-Za-z]/g) || []).length >= 3) x.text = x.text.replace(/[A-Za-z]/g, ch => CY[ch] || ch);
    }
    return raw;
  }
  // 画到画布：长边不超过 max，可旋转 0/90/270 度
  async function toCanvas(file, max, rot = 0) {
    const im = file instanceof HTMLCanvasElement ? file : await load(file);
    const w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height;
    const k = Math.min(1, max / Math.max(w0, h0)), w = Math.round(w0 * k), h = Math.round(h0 * k);
    const a = rot * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    const c = document.createElement('canvas'); c.width = Math.round(w * cs + h * sn); c.height = Math.round(w * sn + h * cs);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(im, -w / 2, -h / 2, w, h);
    return c;
  }
  async function paddleOcr(file, { onProgress } = {}) {
    const svc = await loadPaddle(onProgress);
    const summary = (raw, used) => {
      const r = svc.processRecognition(raw.filter(x => x.confidence >= 0.5 && x.text.trim()));
      return { text: r.text.trim(), confidence: Math.round(r.confidence * 100), packs: [...used] };
    };
    const withPacks = async a => {
      if (!packs.on().length || a.packed) return a;
      onProgress && onProgress(0.99, '用其他语言包核对');
      const used = new Set(); await applyPacks(svc, a.raw, used, a.image);
      return Object.assign(a, summary(a.raw, used), { packed: true });
    };
    const run = async rot => {
      const c = await toCanvas(file, 1600, rot), d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      const raw = await svc.recognize({ width: c.width, height: c.height, data: d.data }, {
        onProgress: ev => { if (ev.type === 'rec' && ev.progress && ev.progress.total) onProgress && onProgress(ev.progress.current / ev.progress.total, '识别文字中'); },
      });
      return Object.assign({ raw, image: svc.lastImage }, summary(raw, []));
    };
    onProgress && onProgress(0, '识别文字中');
    // 评分：字数 × 置信度
    const sc = r => r.text.replace(/\s/g, '').length * r.confidence;
    // 正着的那次先用语言包核对（韩文、俄文等核对后置信度才高，免得白白去转方向）；转方向的几次只有胜出时才核对，省时间
    let best = await withPacks(await run(0));
    // 字太少可能是照片横着拍的，转 90°/270° 再试
    if (best.text.replace(/\s/g, '').length < 8) {
      for (const rot of [90, 270]) { const r = await run(rot); if (sc(r) > sc(best)) best = await withPacks(r); }
    }
    // 置信度偏低多半是拍歪了（检测框是水平的，斜的字会被切坏）：左右各转 6° 再试
    if (best.confidence < 90) {
      for (const rot of [-6, 6]) { const r = await run(rot); if (sc(r) > sc(best)) best = await withPacks(r); }
    }
    return { text: best.text, lines: best.text.split(/\n+/).map(s => s.trim()).filter(Boolean), confidence: best.confidence, engine: 'paddle', packs: best.packs };
  }

  // ---------------------------------------------------------------- OCR（tesseract.js，自托管）
  let worker = null, workerLangs = '';
  async function tessOcr(file, { langs = 'chi_sim+eng', onProgress } = {}) {
    await script(base() + 'tesseract/tesseract.min.js');
    if (!worker || workerLangs !== langs) {
      if (worker) { try { await worker.terminate(); } catch (e) { } }
      onProgress && onProgress(0, '加载识别引擎（首次需下载约 10MB，之后离线可用）');
      // OEM 1 = 只用 LSTM 引擎；corePath 指向目录，库会按设备能力选 lstm / simd-lstm / relaxedsimd-lstm 之一
      worker = await window.Tesseract.createWorker(langs.split('+'), 1, {
        workerPath: base() + 'tesseract/worker.min.js',
        corePath: base() + 'tesseract/core/',
        langPath: base() + 'tesseract/lang/',
        gzip: true,
        logger: m => onProgress && m.progress != null && onProgress(m.progress, ({ 'loading tesseract core': '加载识别引擎', 'initializing tesseract': '初始化', 'loading language traineddata': '加载语言包', 'initializing api': '准备中', 'recognizing text': '识别文字中' })[m.status] || m.status),
      });
      workerLangs = langs;
    }
    const canvas = await prepForOcr(file);
    const { data } = await worker.recognize(canvas);
    const text = (data.text || '').replace(/[ \t]+/g, ' ').trim();
    return { text, lines: text.split(/\n+/).map(s => s.trim()).filter(Boolean), confidence: data.confidence, engine: 'tess' };
  }

  // ---------------------------------------------------------------- 条码
  async function barcode(file) {
    const im = await load(file);
    if ('BarcodeDetector' in window) {
      try {
        const det = new window.BarcodeDetector();
        const r = await det.detect(im);
        if (r && r.length) return r[0].rawValue;
      } catch (e) { /* 落到 ZXing */ }
    }
    // 后备：barcode-detector ponyfill（MIT），wasm 自托管在 vendor/barcode/
    await script(base() + 'barcode/ponyfill.js');
    const API = window.BarcodeDetectionAPI;
    API.setZXingModuleOverrides({ locateFile: (path, prefix) => path.endsWith('.wasm') ? base() + 'barcode/zxing_reader.wasm' : prefix + path });
    try {
      const det = new API.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code', 'data_matrix', 'itf'] });
      const r = await det.detect(im);
      return r && r.length ? r[0].rawValue : null;
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------- 文字匹配
  // 去掉重音符号后再合回去：é→e，但韩文、假名的浊音（ガ）拆开后要重新合成，否则和词库对不上
  const deaccent = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[ßẞ]/g, 'SS').replace(/[øØ]/g, 'O').replace(/[łŁ]/g, 'L').replace(/[đĐ]/g, 'D').replace(/[æÆ]/g, 'AE').replace(/[œŒ]/g, 'OE');
  const normEn = s => deaccent(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  // 台港豆袋、酒标常用繁体：只收咖啡与酒标上常见的字，统一转成简体再比对
  const T2S = {}; ('亞亚 曬晒 處处 種种 產产 區区 莊庄 園园 淺浅 風风 蘭兰 達达 爾尔 薩萨 馬马 維维 倫伦 麥麦 鐵铁 藝艺 厭厌 發发 濕湿 淨净 凈净 號号 帶带 蘇苏 門门 臘腊 島岛 國国 雲云 貝贝 紅红 黃黄 長长 東东 華华 灣湾 魯鲁 盧卢 葉叶 羅罗 萊莱 納纳 諾诺 聖圣 瑪玛 買买 藍蓝 緬缅 賓宾 烏乌 臺台 齊齐 剛刚 剝剥 鄉乡 場场 廠厂 農农 處处 業业 級级 濃浓 醬酱 價价 純纯 啤啤 釀酿 酒酒 瓶瓶 歲岁 優优 選选 單单 混混 調调 製制 酸酸 甜甜 莓莓 檸柠 檬檬 橙橙 橘橘 蘋苹 熱热 帶带 葡葡 萄萄 櫻樱 桃桃 薑姜 薄薄 荷荷 黑黑 糖糖 焦焦 堅坚 果果 巧巧 克克 力力 香香 氣气 楓枫 層层 細细 緻致 圓圆 潤润 後后 韻韵 餘余 甘甘 蜂蜂 蜜蜜 處处 理理 法法 度度 烘烘 焙焙 豆豆 啡啡 咖咖 盎盎 磅磅 淨净 量量 拿拿 尼尼 亞亚 哥哥 斯斯 黎黎 加加 瓜瓜 宏宏 都都 秘秘 衣衣 索索 比比 肯肯 盧卢 旺旺 隆隆 迪迪 坦坦 桑桑 爪爪 哇哇 牙牙 夏夏 威威 夷夷 印印 越越 寮寮 菲菲 律律 摩摩 古古 吉吉 西西 墨墨 巴巴 多多 瓦瓦 啟启 劑剂 樂乐 藥药 師师 錄录 隊队 參参 鐘钟 階阶 爐炉 溫温 壓压 粉粉 粒粒 鮮鲜 點点 劃划').split(' ').forEach(p => { if (p[0] !== p[1]) T2S[p[0]] = p[1]; });
  const t2s = s => String(s || '').replace(/[^\x00-\x7f]/g, c => T2S[c] || c);
  // 片假名中间的长音“ー”常被认成“一”或横线
  const normZh = s => t2s(s).replace(/(?<=[ァ-ヶ])[一—－\-](?=[ァ-ヶ]|$)/g, 'ー').replace(/[\s·・\-—_.,，。:：()（）'’"“”\/、|｜«»„]/g, '').toUpperCase();
  // 汉字、假名、韩文、西里尔、泰文、希腊文：按字比对（不能走英文的按词比对）
  const SCRIPT = /[Ͱ-ϿЀ-ӿ฀-๿぀-ヿ㐀-鿿가-힯]/;
  const LATIN = /[A-Za-z]/;
  function lev(a, b, cap = 2) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
      if (best > cap) return cap + 1; prev = cur;
    }
    return prev[b.length];
  }
  // 酒标/豆袋上常见的通用词，不能单凭它们认定品牌
  const STOP = new Set(('THE AND OF LONDON DRY GIN VODKA RUM RON RHUM WHISKY WHISKEY SCOTCH BOURBON RYE SINGLE MALT BLENDED GRAIN ' +
    'TEQUILA MEZCAL BLANCO REPOSADO ANEJO COGNAC BRANDY LIQUEUR LIQUOR AMARO VERMOUTH BITTER BITTERS SHERRY PORT WINE ' +
    'BLACK WHITE GOLD RED BLUE GREEN DARK SPICED AGED YEARS YEAR OLD RESERVE RESERVA SPECIAL ORIGINAL CLASSIC PREMIUM EXTRA ' +
    'LABEL EDITION DISTILLERY DISTILLED COMPANY SINCE ESTD PRODUCT PRODUCE IMPORTED VOL ALC COFFEE ROASTERS ROASTED BEANS').split(/\s+/));
  // candidates: [{key, names:[...], item}]；返回按得分排序的 [{item, score, hit}]
  // taken：可传入一个 Set，在多次 match 之间共享“已被占用的词”（先认品牌，再认材料）
  function match(text, candidates, { min = 3, taken = new Set(), fuzzy = true } = {}) {
    text = deaccent(text);
    const zh = normZh(text), en = normEn(text);
    const words = String(text).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length >= 4);
    const out = [];
    const all3 = words.concat(String(text).toUpperCase().split(/[^A-Z0-9]+/).filter(x => x.length === 3));
    for (const c of candidates) {
      let score = 0, hit = '', used = [];
      // “Russian Standard (Русский Стандарт)”这类名字：括号内外各算一个名称
      const names = c.names.flatMap(n => /[()（）]/.test(n || '') ? [n, ...String(n).split(/[()（）]/).map(x => x.trim()).filter(x => x.length >= 2)] : [n]);
      for (const n0 of names) {
        if (!n0) continue;
        const n = deaccent(n0);
        // 有汉字的走中文比对；没有汉字也没有拉丁字母的（假名、韩文、俄文……）也按字比对
        if (/[一-鿿]/.test(n) || (SCRIPT.test(n) && !LATIN.test(n))) {
          const z = normZh(n);
          if (z.length >= 2 && zh.includes(z)) { const s = z.length * 3; if (s > score) { score = s; hit = n0; used = ['ZH:' + z]; } }
          // 3 个字以上的名字允许 OCR 认错 1 个字（如“耶加雪菲”认成“耶加雪非”）；4 个字以上允许错 1 个且不能错首字
          else if (fuzzy && z.length >= 3 && !/[A-Z0-9]/.test(z)) {
            for (let i = 0; i + z.length <= zh.length; i++) {
              let diff = 0; for (let j = 0; j < z.length && diff <= 1; j++) if (zh[i + j] !== z[j]) diff++;
              if (diff === 1 && (z.length >= 4 || zh[i] === z[0])) { const s = z.length * 3 - 4; if (s > score) { score = s; hit = n0; used = ['ZH:' + z]; } break; }
            }
          }
        } else {
          const e = normEn(n);
          const parts = deaccent(n).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length >= 3 && !STOP.has(w));
          if (e.length >= 4 && en.includes(e)) { const s = e.length * 2 + 4; if (s > score) { score = s; hit = n0; used = parts.length ? parts : [e]; } }
          else if (fuzzy && e.length >= 5 && parts.length) {
            // 单词级模糊匹配：名称里每个非通用词都要在文字里找到近似词（容忍 OCR 把 I 认成 l 之类的错字）
            let tot = 0, ok = true; const u = [];
            for (const p of parts) {
              const cap = p.length >= 10 ? 2 : p.length >= 6 ? 1 : 0;
              let best = 9, bw = ''; for (const w of all3) { const d = lev(w, p, cap); if (d < best) { best = d; bw = w; } if (!best) break; }
              if (best > cap) { ok = false; break; } tot += best; u.push(bw);
            }
            if (ok) { const s = parts.join('').length * 2 - tot * 3; if (s > score) { score = s; hit = n0; used = u; } }
          }
        }
      }
      if (score >= min) out.push({ item: c.item, score, hit, used });
    }
    // 贪心去重：高分匹配先“占用”文字里的词，低分匹配若用的词全被占了就丢掉
    out.sort((a, b) => b.score - a.score);
    return out.filter(m => { if (m.used.length && m.used.every(w => taken.has(w))) return false; m.used.forEach(w => taken.add(w)); return true; });
  }
  // 从文字中提取日期（烘焙日期等）、重量、海拔、酒精度、容量；认中、英、日、韩、西、葡、法、德、意、俄文的常见写法
  // 月份全称（英、西、葡、法、德、意）：文字里的月份词只要是某个全称的开头（至少 3 个字母）且只对应一个月就算（“JUI”可能是 6 月或 7 月，不算）
  const MONTHS = ['JANUARY ENERO JANEIRO JANVIER JANUAR JANNER GENNAIO', 'FEBRUARY FEBRERO FEVEREIRO FEVRIER FEBRUAR FEBBRAIO', 'MARCH MARZO MARCO MARS MARZ',
    'APRIL ABRIL AVRIL APRILE', 'MAY MAYO MAIO MAI MAGGIO', 'JUNE JUNIO JUNHO JUIN JUNI GIUGNO', 'JULY JULIO JULHO JUILLET JULI LUGLIO', 'AUGUST AGOSTO AOUT',
    'SEPTEMBER SEPTIEMBRE SETIEMBRE SETEMBRO SEPTEMBRE SETTEMBRE', 'OCTOBER OCTUBRE OUTUBRO OCTOBRE OKTOBER OTTOBRE', 'NOVEMBER NOVIEMBRE NOVEMBRO NOVEMBRE',
    'DECEMBER DICIEMBRE DEZEMBRO DECEMBRE DEZEMBER DICEMBRE'].map(s => s.split(' '));
  function monthOf(w) {
    w = deaccent(w).toUpperCase();
    if (w.length < 3) return 0;
    const hit = new Set(); MONTHS.forEach((ns, i) => { if (ns.some(n => n.startsWith(w))) hit.add(i + 1); });
    return hit.size === 1 ? [...hit][0] : 0;
  }
  // 日期前面是这些词的，是烘焙日期；是这些词的，是保质期、到期日
  const ROAST_L = /烘焙|烘培|烘豆|焙煎|roast|tost|tuest|torr|röst|rost|로스팅|배전|обжар/i;
  const EXP_L = /保质|到期|有效|赏味|賞味|期限|最佳|best|exp|BB|consum|caduc|venc|valid|DLUO|DDM|haltbar|MHD|entro|scad|소비|유통|годен|срок/i;
  const G = '(?:g|G|gr|克|グラム|그램|г)(?![\\p{L}\\d])';
  function extract(text) {
    // 繁转简、O→0、去掉千位分隔（1,900 masl；西语“1.900 msnm”）
    // 数字旁边的 O/o 多半是 OCR 把 0 认错了（“1,90o masl”），但“12oz”的 o 要保留
    const t = t2s(text).replace(/[Oo](?=\d)|(?<=\d)[Oo](?![zZ])/g, '0').replace(/(\d),(\d{3})(?!\d)/g, '$1$2')
      .replace(/(\d)[.  ](\d{3})(?=\s*(?:[-–~～〜]|a\s|à|bis|até|e\s|y\s|m|M|м|米|メ|미))/g, '$1$2');
    const r = {};
    // 日期：先找所有日期，优先“烘焙/Roast/焙煎/Tostado……”后面的，跳过“保质期/Best before/賞味期限/MHD……”后面的
    const dates = [];
    const pushD = (m, y, mo, d) => {
      if (+mo > 12 && +d <= 12) [mo, d] = [d, mo];   // 美式 月/日/年
      if (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31) dates.push({ i: m.index, v: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
    };
    for (const m of t.matchAll(/(20\d{2})\s*[.\-/年년]\s*(\d{1,2})\s*[.\-/月월]\s*(\d{1,2})/g)) pushD(m, m[1], m[2], m[3]);
    for (const m of t.matchAll(/(?<!\d)(\d{1,2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(20\d{2})/g)) pushD(m, m[3], m[2], m[1]);   // 欧洲写法 日.月.年
    // “15 de marzo de 2026”“15. März 2026”“15 mars 2026”“March 15, 2026”
    for (const m of t.matchAll(/(?<!\d)(\d{1,2})(?:\.|º|°|er)?\s*(?:de\s+)?(\p{L}{3,})\.?\s*(?:de\s+|del\s+)?,?\s*(20\d{2})/gu)) { const mo = monthOf(m[2]); if (mo) pushD(m, m[3], mo, m[1]); }
    for (const m of t.matchAll(/(\p{L}{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?\s*,?\s*(20\d{2})/gu)) { const mo = monthOf(m[1]); if (mo) pushD(m, m[3], mo, m[2]); }
    dates.sort((a, b) => a.i - b.i);
    const before = d => t.slice(Math.max(0, d.i - 24), d.i);
    const dd = dates.find(d => ROAST_L.test(before(d))) || dates.find(d => !EXP_L.test(before(d)));
    if (dd) r.date = dd.v;
    // 重量：优先“净含量/Net Wt/Peso neto/内容量……”后面的；不跨行，避免把“20↵G1”（日期+等级）认成 20g
    const w = t.match(new RegExp('(?:净含量|净重|内容量|正味量|net\\s*w(?:eigh)?t\\.?|peso\\s*(?:neto|netto|l[ií]quido)|poids\\s*net|nettogewicht|f[üu]llmenge|inhalt|중량|내용량|(?:вес|масса)\\s*нетто|нетто)[^\\n\\d]{0,6}(\\d{2,4})[ \\t]*' + G, 'iu'))
      || t.match(new RegExp('(\\d{2,4})[ \\t]*' + G, 'u'));
    if (w) r.weight = +w[1];
    const num = s => +String(s).replace(',', '.');
    const oz = t.match(/(\d{1,2}(?:[.,]\d)?)\s*(?:oz|OZ|盎司|オンス|온스)/), lb = t.match(/(\d(?:[.,]\d+)?)\s*(?:lb|LB|lbs|磅)/);
    if (!r.weight && oz) r.weight = Math.round(num(oz[1]) * 28.35);
    if (!r.weight && lb) r.weight = Math.round(num(lb[1]) * 453.6);
    // OCR 常把“227g”认成“2279”：净含量/净重后面的 4 位数以 9 结尾时去掉末位
    const nw = t.replace(/\s+/g, '').match(/净(?:含量|重)[:：]?(\d{2,4})/);
    if (!r.weight && nw) { let n = nw[1]; if (n.length === 4 && n.endsWith('9') && +n > 1000) n = n.slice(0, 3); r.weight = +n; }
    const kg = t.match(/(\d(?:[.,]\d+)?)\s*(?:kg|KG|Kg|千克|公斤|キロ|킬로그램|кг)/);
    if (!r.weight && kg) r.weight = Math.round(num(kg[1]) * 1000);
    // 海拔：masl / msnm（西语）/ m ü. M.（德语）/ 메터 / м（俄语）
    // 单独的 m 后面不能紧跟字母（“2026 MHD”不是海拔）
    const a = t.match(/(\d{3,4})\s*(?:-|–|~|～|〜|至|到|a|à|bis|até|e|y)?\s*(\d{3,4})?\s*(?:masl|MASL|m\.?s\.?n\.?m|M\.?S\.?N\.?M|米|公尺|メートル|미터|(?:m|M)(?:eters?|etros?|ètres?|eter|etri)?(?!\p{L})|м(?!\p{L}))/u);
    if (a) r.altitude = a[2] ? `${a[1]}–${a[2]}m` : `${a[1]}m`;
    // 酒精度：“40% vol”“37,5 % vol.”“アルコール分 40度”“알코올 17도”
    const abv = t.match(/(?:アルコール分|酒精度|酒精含量|알코올|도수|крепость)[^\d\n]{0,6}(\d{1,2}(?:[.,]\d)?)\s*(?:%|度|도|°)/) || t.match(/(\d{2}(?:[.,]\d)?)\s*%\s*(?:vol|VOL|Vol|alc|ALC|об)?/);
    if (abv && num(abv[1]) >= 10 && num(abv[1]) <= 75) r.abv = num(abv[1]);
    // 容量：ml / cl（欧洲酒标常见“70 cl”）/ L / ㎖ / мл
    const ml = t.match(/(\d{2,4})\s*(?:ml|mL|ML|毫升|㎖|мл)/), cl = t.match(/(?<![\d.,])(\d{1,3}(?:[.,]\d)?)\s*(?:cl|cL|CL)(?![a-z])/),
      L = t.match(/(\d(?:[.,]\d+)?)\s*(?:L|ℓ|升|л|[Ll]it(?:er|re|ro)s?)(?![\p{L}])/u);
    if (ml) r.ml = +ml[1]; else if (cl) r.ml = Math.round(num(cl[1]) * 10); else if (L) r.ml = Math.round(num(L[1]) * 1000);
    return r;
  }

  // 粗略判断文字是哪种语言（只用来在结果里提示，不影响匹配）
  const LANG_WORDS = {
    es: /\b(de|del|el|la|los|las|y|con|origen|variedad|proceso|tueste|tostado|notas|altura|lavado|cosecha|finca|peso|neto)\b/gi,
    pt: /\b(de|do|da|dos|das|e|com|origem|variedade|processo|torra|notas|fazenda|sítio|peso|líquido|safra|não)\b/gi,
    fr: /\b(de|du|des|le|la|les|et|avec|origine|variété|procédé|torréfaction|notes|poids|net|café|grains|fruité)\b/gi,
    de: /\b(der|die|das|und|mit|herkunft|sorte|aufbereitung|röstung|röstgrad|geröstet|kaffee|bohnen|noten|höhe|inhalt)\b/gi,
    it: /\b(di|del|della|il|la|le|e|con|origine|varietà|processo|tostatura|note|caffè|chicchi|peso|netto)\b/gi,
    en: /\b(the|and|of|with|origin|variety|process|roast|roasted|notes|altitude|net|coffee|beans|whole|bean)\b/gi,
    vi: /[ơưđạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi,
  };
  const LANG_ZH = { zh: '中文', ja: '日文', ko: '韩文', ru: '俄文', th: '泰文', el: '希腊文', es: '西班牙文', pt: '葡萄牙文', fr: '法文', de: '德文', it: '意大利文', en: '英文', vi: '越南文' };
  function langs(text) {
    const s = String(text || ''), n = re => (s.match(re) || []).length;
    const c = { ja: n(/[぀-ヿ]/g), ko: n(/[가-힯]/g), ru: n(/[Ѐ-ӿ]/g), th: n(/[฀-๿]/g), el: n(/[Ͱ-Ͽ]/g), zh: n(/[一-鿿]/g) };
    // 日文里有汉字也有假名：假名够多就算日文，汉字不再单算中文
    if (c.ja >= 3) c.zh = 0;
    const out = Object.entries(c).filter(([k, v]) => v >= (k === 'zh' ? 2 : 3)).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    if (n(/[A-Za-z]/g) >= 6) {
      const sc = Object.fromEntries(Object.entries(LANG_WORDS).map(([k, re]) => [k, n(re)]));
      const top = Object.entries(sc).filter(([k, v]) => v >= (k === 'vi' ? 3 : 2)).sort((a, b) => b[1] - a[1]);
      if (top.length) { out.push(top[0][0]); if (top[1] && top[0][0] !== 'en' && top[1][0] === 'en' && top[1][1] >= 3) out.push('en'); }
      else out.push('en');
    }
    return [...new Set(out)].map(k => ({ k, name: LANG_ZH[k] }));
  }

  // ---------------------------------------------------------------- 分享卡片（Canvas 画竖版图片）
  // o: { title, sub, tag, color, rows:[[左,右]], lines:[文字], footer, photo: Blob|null }
  async function card(o) {
    const W = 1080, H = 1440, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const col = o.color || '#5b3a22';
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, shade(col, 0.25)); bg.addColorStop(0.5, col); bg.addColorStop(1, shade(col, -0.6));
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // 没有照片时内容整体下移、字号放大，避免下半张空着
    const rowsN = (o.rows || []).length + (o.lines || []).length;
    let y = o.photo ? 120 : Math.max(180, 560 - rowsN * 34);
    if (o.photo) { try { const im = await load(o.photo); const h = 520, w = Math.min(W - 160, im.naturalWidth * h / im.naturalHeight); g.save(); round(g, (W - w) / 2, y, w, h, 36); g.clip(); const k = Math.max(w / im.naturalWidth, h / im.naturalHeight); g.drawImage(im, (W - im.naturalWidth * k) / 2, y + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); g.restore(); y += h + 70; } catch (e) { } }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '500 34px "PingFang SC","Microsoft YaHei",sans-serif'; if (o.tag) { g.fillText(o.tag, 80, y); y += 70; }
    g.fillStyle = '#fff'; g.font = '700 86px "Songti SC","Noto Serif SC",serif'; y = wrap(g, o.title, 80, y + 20, W - 160, 100);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '400 40px Georgia,serif'; if (o.sub) { y = wrap(g, o.sub, 80, y + 10, W - 160, 52); }
    y += 40; g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(80, y, W - 160, 2); y += 60;
    const big = !o.photo && rowsN <= 8;
    g.font = `400 ${big ? 48 : 40}px "PingFang SC","Microsoft YaHei",sans-serif`;
    for (const [a, b] of (o.rows || [])) { if (y > H - 220) break; g.fillStyle = 'rgba(255,255,255,.95)'; g.fillText(a, 80, y); g.fillStyle = '#f0c987'; g.textAlign = 'right'; g.fillText(b, W - 80, y); g.textAlign = 'left'; y += big ? 78 : 62; }
    g.font = '400 34px "PingFang SC","Microsoft YaHei",sans-serif'; g.fillStyle = 'rgba(255,255,255,.8)';
    for (const l of (o.lines || [])) { if (y > H - 200) break; y = wrap(g, l, 80, y + 10, W - 160, 48); }
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '500 32px "PingFang SC",sans-serif'; g.fillText(o.footer || 'Pine', 80, H - 80);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9));
  }
  function wrap(g, text, x, y, maxW, lh) { let line = ''; for (const ch of String(text)) { if (g.measureText(line + ch).width > maxW) { g.fillText(line, x, y); y += lh; line = ch; } else line += ch; } if (line) { g.fillText(line, x, y); y += lh; } return y; }
  function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function shade(hex, p) { const n = parseInt(String(hex).replace('#', ''), 16); const f = v => Math.max(0, Math.min(255, Math.round(v + (p < 0 ? v : 255 - v) * p))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  async function shareImage(blob, name, title) {
    const file = new File([blob], name, { type: 'image/jpeg' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return 'shared'; } } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    return 'saved';
  }

  // 预先下载增强识别模型（设置页“离线下载”用）
  const prefetch = onProgress => loadPaddle(onProgress).then(() => true);
  return { img, pick, compress, ocr, engine, packs, prefetch, barcode, match, extract, langs, deaccent, normZh, normEn, t2s, card, shareImage };
})();
