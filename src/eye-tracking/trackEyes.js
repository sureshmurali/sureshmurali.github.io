function cameraError(error) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Allow camera access in your browser, then try again.';
    case 'NotFoundError':
      return 'Connect a camera to enable eye tracking.';
    case 'NotReadableError':
      return 'The camera is busy. Close the other camera app and try again.';
    default:
      return 'The camera could not start. Check the camera and try again.';
  }
}

export function startEyeTracking({ onReady, onEyes, onError }) {
  // A detached video supplies frames to the model. Only the eye markers are rendered.
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;

  let worker;
  let stream;
  let callbackId;
  let stopped = false;
  let frameInFlight = false;
  let lastVideoTime = -1;
  const hasVideoCallbacks = typeof video.requestVideoFrameCallback === 'function';

  function stop() {
    if (stopped) return;
    stopped = true;
    if (callbackId !== undefined) {
      if (hasVideoCallbacks) video.cancelVideoFrameCallback(callbackId);
      else cancelAnimationFrame(callbackId);
    }
    worker?.terminate();
    stream?.getTracks().forEach(track => track.stop());
    video.pause();
    video.srcObject = null;
  }

  function fail(message) {
    if (stopped) return;
    stop();
    onError(message);
  }

  function scheduleFrame() {
    callbackId = hasVideoCallbacks
      ? video.requestVideoFrameCallback(captureFrame)
      : requestAnimationFrame(captureFrame);
  }

  async function captureFrame(timestamp) {
    if (stopped) return;
    scheduleFrame();
    if (frameInFlight || video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    frameInFlight = true;
    let frame;
    try {
      frame = await createImageBitmap(video);
      if (stopped) frame.close();
      else worker.postMessage({ frame, timestamp }, [frame]);
    } catch {
      frame?.close();
      fail('Could not read camera frames. Try starting eye tracking again.');
    }
  }

  async function start() {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } },
    });
    if (stopped) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    stream.getVideoTracks()[0].addEventListener('ended', () => fail('Camera disconnected.'), { once: true });
    video.srcObject = stream;
    await video.play();
    if (stopped) return;

    worker = new Worker(new URL('./landmarker.worker.js', import.meta.url), { type: 'module' });
    const modelError = () => fail('Eye tracking could not load. Try again in a current browser with WebGL enabled.');
    worker.onerror = modelError;
    worker.onmessage = ({ data }) => {
      if (stopped) return;
      if (data.type === 'ready') {
        onReady();
        scheduleFrame();
      } else if (data.type === 'eyes') {
        frameInFlight = false;
        onEyes(data.eyes);
      } else {
        modelError();
      }
    };
  }

  start().catch(error => fail(cameraError(error)));
  return stop;
}
