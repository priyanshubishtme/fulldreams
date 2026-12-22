import { test } from "node:test";
import assert from "node:assert/strict";
import {
  shots,
  runtime,
  playbackWindow,
  dissolve,
  mistFrames,
  stillDuration,
  titleFade,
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

test("the cloud crosses the campus once and clears before the speaker", () => {
  const frames = mistFrames();
  validTrack(frames);
  const peaks = frames.filter((frame) => frame.offset > 0 && frame.opacity > 0);
  assert.equal(peaks.length, 1);
  for (const [i, peak] of peaks.entries()) {
    const time = peak.offset * runtime;
    assert.ok(time > runtime * 0.18);
    assert.ok(time < shots[i].start + shots[i].duration);
  }
  assert.equal(frames.at(-1).opacity, 0);
  assert.ok(frames.at(-2).offset * runtime < shots[1].cue);
});

test("the campus frame holds still until the first cloud", () => {
  const frames = mistFrames();
  assert.ok(stillDuration >= 1200);
  assert.equal(frames[0].opacity, 0);
  assert.equal(frames[1].opacity, 0);
  assert.equal(frames[0].transform, frames[1].transform);
  near(frames[1].offset * runtime, stillDuration);
  assert.ok(stillDuration + titleFade < shots[1].start);
  assert.equal(dissolve(0)[0].opacity, 1);
  assert.ok(dissolve(0)[1].offset * shots[0].duration > stillDuration);
});
test("the handover remains visible until the cover starts to appear", () => {
  const last = shots.at(-1);
  const fadeStart = runtime - exitDuration;
  const { end } = playbackWindow(last);
  assert.ok(fadeStart - last.cue >= 2500);
  assert.ok(end >= fadeStart);
  assert.ok(exitDuration >= 300 && exitDuration <= 400);
});
