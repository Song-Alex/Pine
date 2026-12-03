/* PaddleOCR 识别流程（ES 模块）。优先在后台线程 ocr-worker.js 里跑，识别时页面不卡；
   浏览器不支持时由 vision.js 在主线程直接调用。
   库：paddleocr（MIT）+ onnxruntime-web（MIT）；模型：PaddleOCR 官方 PP-OCRv5 mobile 及多语言识别模型（Apache-2.0） */

const PADDLE_SIZES = { 'det.onnx': 4826518, 'rec.onnx': 16560873, 'ort-wasm-simd-threaded.wasm': 11210254 };
const HAN_KANA = /[぀-ヿ一-鿿]/;
// 只由“俄文里也有”的字母组成的行（CopT、KaTyppa）
const LOOK = /^[ABCEHKMOPTXYaceopxybt0-9\s:.,;\-–()!?'"\/%]+$/;
const CY = { A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', K: 'К', M: 'М', O: 'О', P: 'Р', T: 'Т', X: 'Х', Y: 'У', a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у', b: 'ь', t: 'т' };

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
const fetchText = url => fetch(url).then(r => { if (!r.ok) throw new Error('下载失败：' + url); return r.text(); });

// onnxruntime-web 是普通脚本（顶层 var ort）：页面里用 <script> 加载；后台线程里没有 importScripts（模块线程），取回源码后全局执行
async function getOrt(B) {
  if (globalThis.ort) return globalThis.ort;
  if (typeof document !== 'undefined') {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = B + 'ort.wasm.min.js'; s.onload = ok; s.onerror = () => no(new Error('加载失败：ort.wasm.min.js')); document.head.appendChild(s); });
  } else {
    // 文件开头是 "use strict"，严格模式的 eval 里 var 不会变成全局变量，所以末尾手动挂到 globalThis
    (0, eval)(await fetchText(B + 'ort.wasm.min.js') + '\n;globalThis.ort = ort;');
  }
  return globalThis.ort;
}

function canvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
// 画到画布并旋转任意角度（src 是已按长边缩好的图）
function rotated(src, rot) {
  const w = src.width, h = src.height, a = rot * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
  const c = canvas(Math.round(w * cs + h * sn), Math.round(w * sn + h * cs));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2); g.rotate(a); g.drawImage(src, -w / 2, -h / 2, w, h);
  return { c, d: g.getImageData(0, 0, c.width, c.height) };
}

export function createPaddle(base) {
  const B = base + 'paddle/';
  let paddle = null;
  const packLoaded = {};

  function load(onProgress) {
    if (paddle) return paddle;
    return (paddle = (async () => {
      const files = Object.keys(PADDLE_SIZES), total = files.reduce((s, f) => s + PADDLE_SIZES[f], 0), got = {};
      const tick = () => { const n = files.reduce((s, f) => s + (got[f] || 0), 0); onProgress && onProgress(n / total * 0.95, `加载中文增强识别（首次约 ${Math.round(total / 1048576)}MB，之后离线可用）`); };
      const buf = {};
      const [ort, P, dict] = await Promise.all([
        getOrt(B),
        import(B + 'paddleocr.mjs'),
        fetchText(B + 'dict.txt'),
        ...files.map(f => fetchBuf(B + f, PADDLE_SIZES[f], n => { got[f] = n; tick(); }).then(b => { buf[f] = b; })),
      ]);
      // 没有跨源隔离时不能多线程；把已下载的 wasm 直接交给 ORT，避免重复下载
      ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = B; ort.env.wasm.wasmBinary = buf['ort-wasm-simd-threaded.wasm'];
      onProgress && onProgress(0.97, '初始化识别模型');
      // CTC 解码：0 号是空白符，末尾补一个空格（与 PaddleOCR 的 use_space_char 一致）
      const svc = await P.PaddleOcrService.createInstance({
        ort,
        detection: { modelBuffer: buf['det.onnx'], maxSideLength: 1280 },
        recognition: { modelBuffer: buf['rec.onnx'], charactersDictionary: ['', ...dict.split('\n'), ' '] },
      });
      // 记下最近一次识别用的图像，语言包要在同样的文字框上再认一遍
      const run0 = svc.recognitionService.run.bind(svc.recognitionService);
      svc.recognitionService.run = (image, det, opts) => { svc.lastImage = image; return run0(image, det, opts); };
      svc.P = P; svc.ort = ort;
      return svc;
    })().catch(e => { paddle = null; throw e; }));
  }

  // 其他语言的识别包：只换“识别”这一步，文字框检测仍用主模型。pack = { k, size, name }
  function loadPack(pack, onProgress) {
    const { k, size, name } = pack;
    if (packLoaded[k]) return packLoaded[k];
    return (packLoaded[k] = (async () => {
      const svc = await load();
      const [buf, dict] = await Promise.all([
        fetchBuf(B + 'lang/' + k + '.onnx', size, n => onProgress && onProgress(n / size, `下载${name}识别包（约 ${Math.round(size / 1048576)}MB）`)),
        fetchText(B + 'lang/' + k + '.txt'),
      ]);
      const session = await svc.ort.InferenceSession.create(buf);
      const rs = new svc.P.RecognitionService(svc.ort, session, { charactersDictionary: ['', ...dict.split('\n'), ' '] });
      return { k, rs, opts: rs.resolveRuntimeOptions({}) };
    })().catch(e => { delete packLoaded[k]; throw e; }));
  }
  const dropPack = k => { delete packLoaded[k]; };

  // 用语言包重认没把握的文字框：主模型认出汉字/假名且有把握的不动
  async function applyPacks(packs, raw, used, image) {
    const ps = (await Promise.all(packs.map(p => loadPack(p).catch(() => null)))).filter(Boolean);
    if (!ps.length || !image) return raw;
    const done = new Set();
    const tryOn = async (x, list, margin) => {
      let best = x, win = '';
      for (const p of list) {
        const r = await p.rs.processBox({ image, box: x.box }, p.opts);
        if (!r || !r.text.trim()) continue;
        // 同形字母的行：俄文包认出西里尔字母、把握差不多时用俄文包的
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
    if (used.has('eslav')) for (const x of raw) if (LOOK.test(x.text) && (x.text.match(/[A-Za-z]/g) || []).length >= 3) x.text = x.text.replace(/[A-Za-z]/g, ch => CY[ch] || ch);
    return raw;
  }

  // src：长边不超过 1600 的图（ImageBitmap 或画布，已按照片方向转正）；packs：启用的语言包 [{k,size,name}]
  async function ocr(src, { packs = [], onProgress } = {}) {
    const svc = await load(onProgress);
    const summary = (raw, used) => {
      const r = svc.processRecognition(raw.filter(x => x.confidence >= 0.5 && x.text.trim()));
      return { text: r.text.trim(), confidence: Math.round(r.confidence * 100), packs: [...used] };
    };
    const withPacks = async a => {
      if (!packs.length || a.packed) return a;
      onProgress && onProgress(0.99, '用其他语言包核对');
      const used = new Set(); await applyPacks(packs, a.raw, used, a.image);
      return Object.assign(a, summary(a.raw, used), { packed: true });
    };
    const run = async rot => {
      const { c, d } = rotated(src, rot);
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
    return { text: best.text, confidence: best.confidence, packs: best.packs };
  }

  return { load, loadPack, dropPack, ocr };
}
