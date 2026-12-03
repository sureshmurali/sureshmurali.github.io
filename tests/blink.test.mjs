import assert from 'node:assert/strict';
import test from 'node:test';
import { createBlinkTracker } from '../src/eye-tracking/blink.mjs';

function face(leftScore = 0, rightScore = 0, opening = 0.3) {
  const points = Array(478);
  function eye(center, iris, inner, outer, top, bottom) {
    points[iris] = { x: center, y: 0.5 };
    points[inner] = { x: center - 0.05, y: 0.5 };
    points[outer] = { x: center + 0.05, y: 0.5 };
    points[top] = { x: center, y: 0.5 - opening * 0.05 };
    points[bottom] = { x: center, y: 0.5 + opening * 0.05 };
  }
  eye(0.625, 473, 362, 263, 386, 374);
  eye(0.375, 468, 133, 33, 159, 145);
  return {
    faceLandmarks: [points],
    faceBlendshapes: [{ categories: [
      { categoryName: 'eyeBlinkLeft', score: leftScore },
      { categoryName: 'eyeBlinkRight', score: rightScore },
    ] }],
  };
}

test('eye positions mirror the full frame around its center', () => {
  const read = createBlinkTracker();
  const { left, right } = read(face(), 1);
  assert.deepEqual(left, { x: 0.375, y: 0.5, closed: false });
  assert.deepEqual(right, { x: 0.625, y: 0.5, closed: false });
});

test('a single closed frame toggles once until both eyes reopen', () => {
  const read = createBlinkTracker();
  read(face(), 1);
  assert.equal(read(face(0.8, 0.8), 1).blink, true);
  assert.equal(read(face(0.8, 0.8), 1).blink, false);
  assert.equal(read(face(0.4, 0.4), 1).blink, false);
  assert.equal(read(face(0.8, 0), 1).blink, false);
  assert.equal(read(face(0.8, 0.8), 1).blink, false);
  assert.equal(read(face(), 1).blink, false);
  assert.equal(read(face(0.8, 0.8), 1).blink, true);
});

test('a wink changes only the corresponding marker', () => {
  const read = createBlinkTracker();
  read(face(), 1);
  const wink = read(face(0.9, 0), 1);
  assert.equal(wink.left.closed, true);
  assert.equal(wink.right.closed, false);
  assert.equal(wink.blink, false);
  assert.equal(read(face(0, 0.9), 1).blink, false);
});

test('landmark closure catches a blink before the expression score settles', () => {
  const read = createBlinkTracker();
  read(face(), 1);
  assert.equal(read(face(0.3, 0.3, 0.10), 1).blink, true);
  assert.equal(read(face(), 1).blink, false);
});

test('tracking loss hides markers and requires open eyes before another toggle', () => {
  const read = createBlinkTracker();
  read(face(), 1);
  assert.equal(read({ faceLandmarks: [], faceBlendshapes: [] }, 1), null);
  assert.equal(read(face(1, 1), 1).blink, false);
  read(face(), 1);
  assert.equal(read(face(1, 1), 1).blink, true);
});
