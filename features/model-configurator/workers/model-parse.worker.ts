import { parseModel, type PreviewFormat } from "../model-parser";
import { measureGeometry } from "../pricing";

type ParseRequest = { buffer: ArrayBuffer; format: PreviewFormat };

self.onmessage = (event: MessageEvent<ParseRequest>) => {
  try {
    const result = parseModel(event.data.buffer, event.data.format);
    const geometry = measureGeometry(result);
    self.postMessage({ kind: "success", result, geometry }, {
      transfer: [result.positions.buffer as ArrayBuffer, result.normals.buffer as ArrayBuffer]
    });
  } catch (error) {
    self.postMessage({
      kind: "error",
      message: error instanceof Error ? error.message : "Не удалось прочитать файл модели."
    });
  }
};
