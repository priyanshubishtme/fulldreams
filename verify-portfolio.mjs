// Optional end-to-end checks for a locally served portfolio.
// Run with Playwright installed and the URL as the first argument.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { runtime, shots, playbackWindow } from "./src/timeline.js";

const url = process.argv[2] || "http://127.0.0.1:4173/";
const output = "test-results";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || undefined,
});
const errors = [];

async function openPage(reducedMotion) {
  const page = await browser.newPage({
    reducedMotion,
    viewport: { width: 1440, height: 860 },
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + " " + response.url());
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function filmPass() {
  const page = await openPage("no-preference");
  const film = page.locator(".film");
  await film.waitFor({ state: "visible" });
  await page.locator(".skip").click();
  await film.waitFor({ state: "hidden" });
  await page.locator(".replay").click();
  const start = Date.now();
  for (const shot of shots.filter((s) => s.cue)) {
    const video = page.locator(shot.selector + " video");
    const window = playbackWindow(shot);
    await page.waitForFunction(
      (selector) => {
        const media = document.querySelector(selector + " video");
        return !media.paused && media.readyState >= 2;
      },
      shot.selector,
      { timeout: runtime },
    );
    const state = await video.evaluate((v) => ({
      time: v.currentTime,
      rate: v.playbackRate,
      duration: v.duration,
      muted: v.muted,
    }));
    assert.ok(state.muted);
    assert.ok(state.time >= window.offset - 0.05);
    assert.ok(Math.abs(state.rate - window.rate) < 0.01);
    assert.ok(shot.sourceEnd <= state.duration * 1000);
    console.log(shot.selector, state);
    // Capture the middle of each action, including both sides of the audience cut.
    const cues = shot.selector === ".auditorium" ? [1.5, 3.3] : [1.75];
    for (const time of cues) {
      await page.waitForFunction(
        ({ selector, time }) =>
          document.querySelector(selector + " video").currentTime >= time,
        { selector: shot.selector, time },
        { timeout: runtime },
      );
      await page.screenshot({
        path: output + "/" + shot.selector.slice(1) + "-" + time + ".jpg",
      });
    }
  }
  await film.waitFor({ state: "hidden", timeout: runtime });
  const elapsed = Date.now() - start;
  console.log("Replay in ms", elapsed);
  assert.ok(Math.abs(elapsed - runtime) < 800);
  assert.ok(
    await film
      .locator("video")
      .evaluateAll((videos) => videos.every((v) => v.paused)),
  );
  await page.locator(".replay").click();
  await page.keyboard.press("Escape");
  await film.waitFor({ state: "hidden" });
  await page.close();
}

async function checkExamples(page, capture) {
  const tabs = page.locator(".practice-tabs");
  const web = tabs.getByRole("tab", { name: "Web development" });
  const ai = tabs.getByRole("tab", { name: "Machine learning" });
  const panel = page.locator(".practice").getByRole("tabpanel");
  assert.equal(await panel.count(), 1);
  assert.equal(await web.getAttribute("aria-selected"), "true");
  await web.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await ai.getAttribute("aria-selected"), "true");
  assert.equal(
    await panel.getAttribute("aria-labelledby"),
    await ai.getAttribute("id"),
  );
  assert.ok(await ai.evaluate((button) => document.activeElement === button));
  assert.match(
    await panel.locator("a").getAttribute("href"),
    /arena-self-driving$/,
  );
  await panel.locator("img").evaluate((img) => img.decode());
  await capture(".bio", "arena");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.keyboard.press("Home");
  assert.equal(await web.getAttribute("aria-selected"), "true");
  assert.match(
    await panel.locator("a").getAttribute("href"),
    /ashapur_customer$/,
  );
  await ai.click();
  assert.equal(await panel.getAttribute("id"), "ai-example");
  await web.click();
  const details = page.locator(".background-notes");
  const summary = details.locator("summary");
  await summary.click();
  assert.ok(await details.locator("dl").isVisible());
  await summary.click();
  assert.ok(await details.locator("dl").isHidden());
}

async function layoutPass() {
  const page = await openPage("reduce");
  const film = page.locator(".film");
  assert.ok(await film.isHidden());
  await page.locator(".replay").click();
  await film.locator(".current-shot").waitFor();
  await film.waitFor({ state: "hidden", timeout: runtime + 1000 });
  for (const [width, height] of [
    [1440, 860],
    [940, 650],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    async function capture(selector, name) {
      const el = page.locator(selector);
      await el.evaluate((element) =>
        element.scrollIntoView({ block: "start" }),
      );
      await page.screenshot({ path: output + "/" + name + width + ".jpg" });
    }
    await page.locator(".studio").scrollIntoViewIfNeeded();
    await page.locator(".backdrop").evaluate((image) => image.decode());
    await capture(".studio", "desk");
    await capture(".bio", "bio");
    await checkExamples(page, capture);
    const panels = page.locator(".records details");
    const heights = await panels.evaluateAll((nodes) =>
      nodes.map((el) => el.offsetHeight),
    );
    assert.ok(
      heights.every((h) => h <= 130),
      "Check summary heights at " + width,
    );
    for (const id of ["certificates", "awards"]) {
      const button = page.locator("#" + id + " summary");
      await button.focus();
      await page.keyboard.press("Enter");
      const first = page.locator("#" + id + " li").first();
      assert.ok(await first.isVisible());
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (id === "certificates") {
        await capture(".credentials", "courses");
        const links = page.locator("#certificates a");
        for (const link of await links.all()) {
          const rect = await link.boundingBox();
          assert.ok(rect.height >= 44);
          assert.ok(rect.x >= 0 && rect.x + rect.width <= width);
        }
      }
      await page.keyboard.press("Space");
      assert.ok(await first.isHidden());
    }
    console.log(width, heights);
  }
  await page.close();
}

try {
  await filmPass();
  await layoutPass();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
