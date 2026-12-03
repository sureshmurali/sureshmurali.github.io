// Indices in MediaPipe's 478-point Face Landmarker mesh, in the subject's orientation.
const LEFT = { iris: 473, inner: 362, outer: 263, upper: 386, lower: 374, blendshape: 'eyeBlinkLeft' };
const RIGHT = { iris: 468, inner: 133, outer: 33, upper: 159, lower: 145, blendshape: 'eyeBlinkRight' };

function readEye(points, shapes, indices, wasClosed, aspect) {
  const inner = points[indices.inner];
  const outer = points[indices.outer];
  const upper = points[indices.upper];
  const lower = points[indices.lower];
  const width = Math.hypot((inner.x - outer.x) * aspect, inner.y - outer.y);
  const opening = Math.hypot((upper.x - lower.x) * aspect, upper.y - lower.y) / width;
  const blinkScore = shapes.find(({ categoryName }) => categoryName === indices.blendshape)?.score ?? 0;

  // Separate close/open thresholds stop a half-open eyelid from firing repeatedly.
  const closed = wasClosed
    ? blinkScore > 0.28 || opening < 0.20
    : blinkScore >= 0.50 || opening < 0.14;
  const center = closed
    ? { x: (inner.x + outer.x) / 2, y: (upper.y + lower.y) / 2 }
    : points[indices.iris];

  // Mirror the selfie view and map the full camera frame onto the viewport.
  return { x: 1 - center.x, y: center.y, closed };
}

export function createBlinkTracker() {
  let armed = false;
  let previousLeftClosed = false;
  let previousRightClosed = false;

  return (result, frameAspect) => {
    const points = result.faceLandmarks[0];
    if (!points?.length) {
      armed = false;
      previousLeftClosed = false;
      previousRightClosed = false;
      return null;
    }

    const shapes = result.faceBlendshapes[0]?.categories ?? [];
    const left = readEye(points, shapes, LEFT, previousLeftClosed, frameAspect);
    const right = readEye(points, shapes, RIGHT, previousRightClosed, frameAspect);
    const blink = armed && left.closed && right.closed;
    if (blink) armed = false;
    if (!left.closed && !right.closed) armed = true;
    previousLeftClosed = left.closed;
    previousRightClosed = right.closed;
    return { left, right, blink };
  };
}
