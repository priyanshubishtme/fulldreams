import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { framing } from "../src/cinema.js";

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [760, 654],
  [1440, 860],
  [844, 390],
  [2560, 1080],
]) {
  test("studio window fits the scene at " + width + "x" + height, () => {
    const { fit, through } = framing(width, height);
    const wall = Math.min(
      Math.max(width, 1.55 * height),
      2.05 * width,
      2.17 * height,
    );
    const w = wall * 0.394;
    const h = ((wall * 941) / 1672) * 0.434;
    assert.ok(w * fit <= width * 0.921);
    assert.ok(h * fit <= height * 0.631);
    assert.ok(w * through >= width - 0.01);
    assert.ok(h * through >= height - 0.01);
  });
}

function luminance(color) {
  const channels = color.match(/../g).map((hex) => {
    const c = parseInt(hex, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
const css = readFileSync(
  new URL("../src/horizon.css", import.meta.url),
  "utf8",
);
function token(name) {
  return css.match(new RegExp("--" + name + ":\\s*#([a-f0-9]{6})", "i"))[1];
}
function contrast(text, background) {
  return (luminance(text) + 0.05) / (luminance(background) + 0.05);
}

test("body text and labels remain legible on the closing blues", () => {
  const footer = css.match(
    /footer\s*\{[^}]*?radial-gradient\([^#]*#([a-f0-9]{6})/i,
  )[1];
  for (const ink of ["closing-text", "closing-secondary"]) {
    for (const background of [
      token("night-teal"),
      token("closing-blue"),
      footer,
    ]) {
      const ratio = contrast(token(ink), background);
      assert.ok(
        ratio >= 4.5,
        ink + " against " + background + " measured " + ratio,
      );
    }
  }
});
test("disclosure control outlines stand out from the summary fill", () => {
  const summary = readFileSync(
    new URL("../src/credentials.css", import.meta.url),
    "utf8",
  );
  const start = summary.match(/linear-gradient\(125deg, #([a-f0-9]{6})/i)[1];
  assert.ok(contrast(token("closing-rule"), start) >= 3);
});
