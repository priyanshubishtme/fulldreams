import { test } from "node:test";
import assert from "node:assert/strict";
import { pageEdge, sheetAt, segments, turnDuration } from "../src/page-turn.js";

function endpoints({ x, z, angle }) {
  const a = (angle * Math.PI) / 180;
  const half = 0.5 / segments;
  return [-1, 1].map((sign) => [
    x + sign * half * Math.cos(a),
    z + sign * half * Math.sin(a),
  ]);
}

function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-8, a + " differs from " + b);
}

test("the page keeps its width and stays anchored to the binding", () => {
  for (let frame = 0; frame <= 60; frame++) {
    const sheet = sheetAt(frame / 60);
    let previous = [0, 0];
    let width = 0;
    for (const strip of sheet) {
      const [start, end] = endpoints(strip);
      near(start[0], previous[0]);
      near(start[1], previous[1]);
      width += Math.hypot(end[0] - start[0], end[1] - start[1]);
      assert.ok(strip.z >= -1e-8);
      assert.ok(strip.shade >= 0 && strip.shade <= 1);
      previous = end;
    }
    near(width, 1);
  }
});

test("the sheet rests flat without a shadow at both ends", () => {
  for (const t of [0, 1]) {
    const sheet = sheetAt(t);
    for (const strip of sheet) {
      near(strip.z, 0);
      near(strip.shade, 0);
      near(strip.angle, 180 * t);
    }
    const [, edge] = endpoints(sheet.at(-1));
    near(edge[0], t === 0 ? 1 : -1);
  }
});

test("the outside edge leads without snapping through the midpoint", () => {
  const middle = sheetAt(0.5);
  assert.ok(middle[0].angle < 90);
  assert.ok(middle.at(-1).angle > 90);
  const before = sheetAt(0.49);
  const after = sheetAt(0.51);
  for (let i = 0; i < segments; i++) {
    assert.ok(before[i].angle < after[i].angle);
    assert.ok(after[i].angle - before[i].angle < 7);
  }
  assert.ok(turnDuration <= 500);
});

test("the mobile leaf retracts continuously from the right edge", () => {
  let previous = Array(11).fill(100);
  for (let frame = 0; frame <= 20; frame++) {
    const pairs = [
      ...pageEdge(frame / 20).matchAll(/([\d.]+)% [\d.]+%/g),
    ].slice(1, -1);
    assert.equal(pairs.length, 11);
    const edge = pairs.map((m) => Number(m[1]));
    edge.forEach((x, i) => {
      assert.ok(x >= 0 && x <= previous[i]);
      if (frame === 0) near(x, 100);
      if (frame === 20) near(x, 0);
    });
    previous = edge;
  }
});
