import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareOpening } from "../src/opening.js";

// Drive the paint callbacks manually. This keeps the tests independent
// of refresh rate and makes a cancellation between paints reproducible.
function paints(t) {
  const queue = new Map();
  let id = 0;
  const raf = globalThis.requestAnimationFrame;
  const cancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => {
    queue.set(++id, callback);
    return id;
  };
  globalThis.cancelAnimationFrame = (key) => queue.delete(key);
  t.after(() => {
    if (raf) globalThis.requestAnimationFrame = raf;
    else delete globalThis.requestAnimationFrame;
    if (cancel) globalThis.cancelAnimationFrame = cancel;
    else delete globalThis.cancelAnimationFrame;
  });
  return {
    count: () => queue.size,
    tick() {
      const callbacks = [...queue.values()];
      queue.clear();
      for (const callback of callbacks) callback();
    },
  };
}

test("decoding precedes the first painted frame", async (t) => {
  const frames = paints(t);
  const controller = new AbortController();
  const image = Promise.withResolvers();
  let started = false;
  const opening = prepareOpening(
    { decode: () => image.promise },
    controller.signal,
  );
  opening.then(() => (started = true));
  assert.equal(frames.count(), 0);
  image.resolve();
  await Promise.resolve();
  assert.equal(frames.count(), 1);
  frames.tick();
  await Promise.resolve();
  assert.equal(started, false);
  frames.tick();
  assert.equal(await opening, true);
  assert.equal(frames.count(), 0);
});

test("a closed splash ignores late image decoding", async (t) => {
  const frames = paints(t);
  const controller = new AbortController();
  const image = Promise.withResolvers();
  const ready = prepareOpening(
    { decode: () => image.promise },
    controller.signal,
  );
  controller.abort();
  assert.equal(await ready, false);
  image.resolve();
  await Promise.resolve();
  assert.equal(frames.count(), 0);
});

test("skipping between paint callbacks releases the pending frame", async (t) => {
  const frames = paints(t);
  const controller = new AbortController();
  const ready = prepareOpening({}, controller.signal);
  frames.tick();
  assert.equal(frames.count(), 1);
  controller.abort();
  assert.equal(await ready, false);
  assert.equal(frames.count(), 0);
});

test("a cancelled entry never requests the image", async () => {
  const controller = new AbortController();
  controller.abort();
  const image = {
    decode() {
      assert.fail("unexpected decode");
    },
  };
  assert.equal(await prepareOpening(image, controller.signal), false);
});

test("a corrupt image lets the title continue against its solid background", async (t) => {
  const frames = paints(t);
  const controller = new AbortController();
  const image = {
    decode: async () => {
      throw new Error("Image could not be decoded");
    },
  };
  const ready = prepareOpening(image, controller.signal);
  await Promise.resolve();
  frames.tick();
  frames.tick();
  assert.equal(await ready, true);
});

test("a stalled image cannot block the film indefinitely", async (t) => {
  const frames = paints(t);
  const image = Promise.withResolvers();
  const controller = new AbortController();
  const ready = prepareOpening(
    { decode: () => image.promise },
    controller.signal,
    5,
  );
  assert.equal(await ready, true);
  image.resolve();
  await Promise.resolve();
  assert.equal(frames.count(), 0);
});

test("a new replay has its own paint and cancellation lifecycle", async (t) => {
  const frames = paints(t);
  const first = new AbortController();
  const second = new AbortController();
  const skipped = prepareOpening({}, first.signal);
  first.abort();
  const replay = prepareOpening({}, second.signal);
  frames.tick();
  frames.tick();
  assert.equal(await skipped, false);
  assert.equal(await replay, true);
  assert.equal(frames.count(), 0);
});
