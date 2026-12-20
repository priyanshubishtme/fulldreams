import { test } from "node:test";
import assert from "node:assert/strict";
import {
  shots,
  runtime,
  playbackWindow,
  dissolve,
  mistFrames,
  titleFrames,
  exitDuration,
} from "../src/timeline.js";

function near(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) < 0.001,
    actual + " should be close to " + expected,
  );
}

function validTrack(frames) {
  let previous = -1;
  for (const frame of frames) {
    assert.ok(frame.offset >= 0 && frame.offset <= 1);
    assert.ok(frame.offset > previous, "Animation offsets must increase");
    assert.ok(frame.opacity >= 0 && frame.opacity <= 1);
    previous = frame.offset;
  }
}

test("the opening stays under ten seconds including the exit fade", () => {
  assert.equal(shots[0].start, 0);
  assert.ok(runtime < 10000);
  for (const shot of shots) {
    assert.ok(shot.duration > 0);
    assert.ok(shot.start + shot.duration <= runtime);
  }
  assert.equal(shots.at(-1).start + shots.at(-1).duration, runtime);
});

test("the first and last frames are visible without a second fade", () => {
  assert.deepEqual(dissolve(0)[0], { opacity: 1, offset: 0 });
  assert.deepEqual(dissolve(shots.length - 1).at(-1), {
    opacity: 1,
    offset: 1,
  });
});

for (const [index, shot] of shots.entries()) {
  test(shot.selector + " uses ordered opacity keyframes", () => {
    validTrack(dissolve(index));
  });

  if (index === 0) continue;
  const previous = shots[index - 1];
  const overlap = previous.start + previous.duration - shot.start;

  test(shot.selector + " covers the outgoing frame before it clears", () => {
    assert.ok(overlap > 0);
    const opening = dissolve(index);
    const closing = dissolve(index - 1);
    near(opening[1].offset * shot.duration, overlap);
    near(
      closing.at(-2).offset * previous.duration + previous.start,
      previous.start + previous.duration - 1,
    );
    assert.equal(opening[0].opacity, 0);
    assert.equal(closing.at(-1).opacity, 0);
  });

  test(shot.selector + " plays the chosen source range within its shot", () => {
    const { end, rate, length, offset } = playbackWindow(shot);
    assert.ok(shot.cue >= shot.start);
    assert.ok(shot.cue < shot.start + overlap);
    assert.ok(end <= shot.start + shot.duration);
    assert.ok(length > 0);
    assert.ok(offset >= 0);
    assert.equal(rate, 1);
    near(offset * 1000 + length * rate, shot.sourceEnd);
    near(shot.cue + length, end);
  });
}

test("both sides of the speaker-to-audience cut have time on screen", () => {
  const audience = shots.find((shot) => shot.selector === ".auditorium");
  const { rate, offset } = playbackWindow(audience);
  // The room comes into view about 2.3 seconds into the bundled excerpt.
  const cut = audience.cue + ((2.3 - offset) * 1000) / rate;
  const campusEnd = shots[0].start + shots[0].duration;
  assert.ok(cut - campusEnd > 1000);
  assert.ok(shots.at(-1).start - cut > 1000);
});

test("the mist clears between transitions and before the exit fade", () => {
  const frames = mistFrames();
  validTrack(frames);
  const peaks = frames.filter((frame) => frame.offset > 0 && frame.opacity > 0);
  assert.equal(peaks.length, shots.length - 1);
  for (const [i, peak] of peaks.entries()) {
    const time = peak.offset * runtime;
    assert.ok(time > shots[i + 1].start);
    assert.ok(time < shots[i].start + shots[i].duration);
  }
  assert.equal(frames.at(-1).opacity, 0);
  assert.ok(frames.at(-1).offset * runtime < runtime - exitDuration);
});

test("each caption gets a readable hold before the next cut", () => {
  for (const [index, shot] of shots.entries()) {
    const frames = titleFrames(index);
    validTrack(frames);
    const [start, visible, leaving, end] = frames;
    assert.equal(start.opacity, 0);
    assert.equal(end.opacity, 0);
    assert.equal(visible.opacity, 1);
    assert.equal(leaving.opacity, 1);
    assert.ok(
      (leaving.offset - visible.offset) * shot.duration > 1300,
      shot.selector,
    );
  }
});
test("the handover remains visible until the cover starts to appear", () => {
  const last = shots.at(-1);
  const fadeStart = runtime - exitDuration;
  const { end } = playbackWindow(last);
  assert.ok(fadeStart - last.cue >= 2500);
  assert.ok(end >= fadeStart);
  assert.ok(exitDuration >= 300 && exitDuration <= 400);
});
