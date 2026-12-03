/* 识图后台线程（模块 Worker）：PaddleOCR 在这里跑，识别时页面不卡。消息格式见 vision.js 的 paddleBackend() */
import { createPaddle } from './paddle-core.js';

let P = null;
self.onmessage = async e => {
  const { id, type, base, args = {} } = e.data;
  const onProgress = (p, t) => self.postMessage({ id, progress: [p, t] });
  try {
    P = P || createPaddle(base);
    let result = true;
    // ping：只确认这个线程能用（模块加载、离屏画布），不下载模型
    if (type === 'ping') { const c = new OffscreenCanvas(2, 2); if (!c.getContext('2d')) throw new Error('OffscreenCanvas 不可用'); }
    else if (type === 'load') await P.load(onProgress);
    else if (type === 'pack') await P.loadPack(args.pack, onProgress);
    else if (type === 'drop') P.dropPack(args.k);
    else if (type === 'ocr') { result = await P.ocr(args.src, { packs: args.packs, onProgress }); args.src.close && args.src.close(); }
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
