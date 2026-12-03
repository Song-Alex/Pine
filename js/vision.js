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

  // ---------------------------------------------------------------- OCR（tesseract.js，自托管）
  let worker = null, workerLangs = '';
  async function ocr(file, { langs = 'chi_sim+eng', onProgress } = {}) {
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
    return { text, lines: text.split(/\n+/).map(s => s.trim()).filter(Boolean), confidence: data.confidence };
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
  const deaccent = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const normEn = s => deaccent(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const normZh = s => String(s || '').replace(/[\s·・\-—_.,，。:：()（）'’"“”]/g, '');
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
      for (const n of c.names) {
        if (!n) continue;
        if (/[一-鿿]/.test(n)) {
          const z = normZh(n);
          if (z.length >= 2 && zh.includes(z)) { const s = z.length * 3; if (s > score) { score = s; hit = n; used = ['ZH:' + z]; } }
        } else {
          const e = normEn(n);
          const parts = deaccent(n).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length >= 3 && !STOP.has(w));
          if (e.length >= 4 && en.includes(e)) { const s = e.length * 2 + 4; if (s > score) { score = s; hit = n; used = parts.length ? parts : [e]; } }
          else if (fuzzy && e.length >= 5 && parts.length) {
            // 单词级模糊匹配：名称里每个非通用词都要在文字里找到近似词（容忍 OCR 把 I 认成 l 之类的错字）
            let tot = 0, ok = true; const u = [];
            for (const p of parts) {
              const cap = p.length >= 10 ? 2 : p.length >= 6 ? 1 : 0;
              let best = 9, bw = ''; for (const w of all3) { const d = lev(w, p, cap); if (d < best) { best = d; bw = w; } if (!best) break; }
              if (best > cap) { ok = false; break; } tot += best; u.push(bw);
            }
            if (ok) { const s = parts.join('').length * 2 - tot * 3; if (s > score) { score = s; hit = n; used = u; } }
          }
        }
      }
      if (score >= min) out.push({ item: c.item, score, hit, used });
    }
    // 贪心去重：高分匹配先“占用”文字里的词，低分匹配若用的词全被占了就丢掉
    out.sort((a, b) => b.score - a.score);
    return out.filter(m => { if (m.used.length && m.used.every(w => taken.has(w))) return false; m.used.forEach(w => taken.add(w)); return true; });
  }
  // 从文字中提取日期（烘焙日期等）、重量、海拔
  function extract(text) {
    const t = String(text).replace(/[Oo](?=\d)/g, '0');
    const r = {};
    const d = t.match(/(20\d{2})\s*[.\-/年]\s*(\d{1,2})\s*[.\-/月]\s*(\d{1,2})/);
    if (d) r.date = `${d[1]}-${d[2].padStart(2, '0')}-${d[3].padStart(2, '0')}`;
    const w = t.match(/(\d{2,4})\s*(?:g|G|克)(?![a-z])/);
    if (w) r.weight = +w[1];
    // OCR 常把“227g”认成“2279”：净含量/净重后面的 4 位数以 9 结尾时去掉末位
    const nw = t.replace(/\s+/g, '').match(/净(?:含量|重)[:：]?(\d{2,4})/);
    if (!r.weight && nw) { let n = nw[1]; if (n.length === 4 && n.endsWith('9') && +n > 1000) n = n.slice(0, 3); r.weight = +n; }
    const kg = t.match(/(\d(?:\.\d+)?)\s*(?:kg|KG|千克|公斤)/);
    if (!r.weight && kg) r.weight = Math.round(+kg[1] * 1000);
    const a = t.match(/(\d{3,4})\s*(?:-|–|~|至)?\s*(\d{3,4})?\s*(?:masl|MASL|米|m(?![lL])|M(?![lL]))/);
    if (a) r.altitude = a[2] ? `${a[1]}–${a[2]}m` : `${a[1]}m`;
    const abv = t.match(/(\d{2}(?:\.\d)?)\s*%\s*(?:vol|VOL|Vol|alc|ALC)?/);
    if (abv && +abv[1] >= 10 && +abv[1] <= 75) r.abv = +abv[1];
    const ml = t.match(/(\d{2,4})\s*(?:ml|mL|ML|毫升)/) || t.match(/(\d(?:\.\d+)?)\s*(?:L|升)(?![a-z])/);
    if (ml) r.ml = ml[0].match(/ml|mL|ML|毫升/) ? +ml[1] : Math.round(+ml[1] * 1000);
    return r;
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

  return { img, pick, compress, ocr, barcode, match, extract, normZh, normEn, card, shareImage };
})();
