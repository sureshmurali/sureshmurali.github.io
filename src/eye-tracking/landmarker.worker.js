import { FaceLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url';
import modelAssetPath from './face_landmarker.task?url';
import { createBlinkTracker } from './blink.mjs';

const readEyes = createBlinkTracker();

async function start() {
  const landmarker = await FaceLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath },
      canvas: new OffscreenCanvas(1, 1),
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
    },
  );

  self.onmessage = ({ data: { frame, timestamp } }) => {
    try {
      const result = landmarker.detectForVideo(frame, timestamp);
      const eyes = readEyes(result, frame.width / frame.height);
      self.postMessage({ type: 'eyes', eyes });
    } catch {
      self.postMessage({ type: 'error' });
    } finally {
      frame.close();
    }
  };
  self.postMessage({ type: 'ready' });
}

start().catch(() => self.postMessage({ type: 'error' }));
