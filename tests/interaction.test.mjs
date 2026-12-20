import { test } from "node:test";
import assert from "node:assert/strict";
import { matches } from "../src/search.js";
import { chapters } from "../src/chapters.js";
import { relativeAngle } from "../src/theatre.js";
import { existsSync } from "node:fs";

test("search supports chapter numbers with or without a prefix", () => {
  for (const [index, chapter] of chapters.entries()) {
    const page = index + 1;
    assert.deepEqual(matches("page " + page), [index]);
    assert.deepEqual(matches("0" + page), [index]);
    assert.ok(matches(chapter.title.toUpperCase()).includes(index));
  }
});

test("search combines words from labels and body copy", () => {
  assert.deepEqual(matches("  CODECRAFT   Bhimtal "), [3]);
  assert.ok(matches("2024").includes(2));
  assert.deepEqual(
    matches("  "),
    chapters.map((_, index) => index),
  );
  assert.deepEqual(matches("unlistedchapter"), []);
});

test("every keepsake has a local image", () => {
  for (const chapter of chapters) {
    if (chapter.photo)
      assert.ok(
        existsSync(
          new URL(
            "../assets/events/" + chapter.photo + ".webp",
            import.meta.url,
          ),
        ),
      );
  }
});

test("the wall takes the short route across zero degrees", () => {
  assert.equal(relativeAngle(359), -1);
  assert.equal(relativeAngle(-359), 1);
  assert.equal(relativeAngle(360 * 91 + 15), 15);
  assert.equal(relativeAngle(-360 * 98 - 20), -20);
});
