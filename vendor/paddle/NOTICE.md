vendor/paddle 中的第三方文件

- paddleocr.mjs：npm 包 paddleocr 1.1.1（https://github.com/X3ZvaWQ/paddleocr.js），MIT 许可证，作者 x3zvawq。
- ort.wasm.min.js、ort-wasm-simd-threaded.mjs、ort-wasm-simd-threaded.wasm：onnxruntime-web 1.22.0，MIT 许可证，见 LICENSE-onnxruntime。
- det.onnx、rec.onnx：PaddleOCR 官方 PP-OCRv5_mobile_det / PP-OCRv5_mobile_rec ONNX 模型（paddle-model-ecology.bj.bcebos.com，paddle3.0.0），Apache-2.0，见 LICENSE-PaddleOCR。
- dict.txt：从 PP-OCRv5_mobile_rec 的 inference.yml 中 character_dict 提取。
- lang/latin、korean、eslav、th、el（.onnx 与 .txt）：PaddleOCR 官方多语言识别模型 latin_ / korean_ / eslav_ / th_ / el_PP-OCRv5_mobile_rec（paddle-model-ecology.bj.bcebos.com，paddle3.0.0 的 *_infer.tar），Apache-2.0，见 LICENSE-PaddleOCR。
  官方只提供 Paddle 推理格式，这里用 paddle2onnx 2.1.0（PaddlePaddle 3.1.1）转成 ONNX（opset 14），未改动权重；.txt 是各模型 inference.yml 中的 character_dict。
  转换脚本见项目 tools/paddle_lang_onnx.py。用同一流程转换官方中文模型，与官方发布的 ONNX 在同一输入上的输出最大差约 1e-6，逐位识别结果一致。
