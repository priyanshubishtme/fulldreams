import test from "node:test";
import assert from "node:assert/strict";
import { chapters } from "../src/chapters.js";
import { landscape } from "../src/landscape.js";
import { number } from "../src/controls.js";

test("folio numbers retain double digits", () => {
  assert.equal(number(1), "01");
  assert.equal(number(10), "10");
  assert.equal(number(100), "100");
});

test("chapters have distinct titles and illustrations", () => {
  const titles = new Set(chapters.map((chapter) => chapter.title));
  const art = new Set(chapters.map(landscape));
  assert.equal(titles.size, chapters.length);
  assert.equal(art.size, chapters.length);
});

for (const [index, chapter] of chapters.entries()) {
  test(
    chapter.title + " has a complete palette and a visible sun or moon",
    () => {
      assert.equal(chapter.palette.length, 6);
      for (const color of chapter.palette) {
        assert.match(color, /^#[\da-f]{6}$/i);
      }
      const [x, y] = chapter.sun;
      assert.ok(x > 47 && x < 453);
      assert.ok(y > 47 && y < 300);
    },
  );

  test(
    chapter.title + " renders identically on both sides of the spine",
    () => {
      const background = landscape(chapter, index);
      assert.equal(background, landscape(chapter, index));
      const xml = decodeURIComponent(background);
      assert.match(xml, /viewBox="0 0 1000 600"/);
      assert.doesNotMatch(xml, /NaN|undefined|Infinity/);
      for (const color of chapter.palette) {
        assert.ok(xml.includes(color));
      }
      assert.ok(xml.includes('href="#pine"'));
      assert.ok(xml.includes("</svg>"));
    },
  );
}

test("the final page has stars instead of the daytime flock", () => {
  const last = chapters.at(-1);
  const svg = decodeURIComponent(landscape(last, chapters.length - 1));
  assert.ok(last.night);
  assert.ok(svg.match(/<circle /g).length > 100);
  assert.doesNotMatch(svg, /<ellipse/);
});
