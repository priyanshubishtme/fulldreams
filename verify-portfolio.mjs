// Optional end-to-end checks for a locally served portfolio.
// Run with Playwright installed and the URL as the first argument.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { runtime, shots, playbackWindow } from "./src/timeline.js";

const url = process.argv[2] || "http://127.0.0.1:4173/";
const output = process.env.PREVIEW_DIR || "test-results";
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

async function albumPass() {
  const page = await openPage("reduce");
  await page.locator(".film").waitFor({ state: "hidden" });
  const gallery = page.locator(".lightbox");
  const stage = gallery.locator(".album-stage");
  const caption = gallery.locator("figcaption");
  const next = gallery.getByRole("button", { name: "Next photo" });
  const previous = gallery.getByRole("button", { name: "Previous photo" });
  const firstPrint = page.locator(".prints button").first();
  const video = stage.locator("video");

  async function waitForPhoto(name) {
    await page.waitForFunction(
      (name) => {
        const photo = document.querySelector(".album-stage img:not(.outgoing)");
        return (
          !photo.hidden &&
          photo.src.endsWith(name + ".webp") &&
          photo.naturalWidth > 0
        );
      },
      name,
      { timeout: 5000 },
    );
  }
  for (const [width, height] of [
    [1440, 860],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await firstPrint.click();
    await waitForPhoto("campus");
    const position = await next.boundingBox();
    assert.ok(position.y + position.height <= height);
    await next.click();
    await waitForPhoto("webathon");
    assert.match(await caption.textContent(), /Web-a-thon/);
    assert.equal(await stage.locator(".outgoing").count(), 0);
    await previous.click();
    await waitForPhoto("campus");
    await previous.click();
    assert.ok(await video.isVisible());
    const now = await next.boundingBox();
    assert.ok(
      Math.abs(now.y - position.y) < 2,
      "Keep album controls still at " + width,
    );
    await page.keyboard.press("Escape");
    await gallery.waitFor({ state: "hidden" });
    assert.ok(await video.evaluate((el) => el.paused));
    assert.ok(await firstPrint.evaluate((el) => el === document.activeElement));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await firstPrint.click();
    await waitForPhoto("campus");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await waitForPhoto("build");
    await stage.evaluate((el) => {
      const touch = (type, x) =>
        new TouchEvent(type, {
          bubbles: true,
          [type === "touchstart" ? "touches" : "changedTouches"]: [
            new Touch({ identifier: 1, target: el, clientX: x, clientY: 90 }),
          ],
        });
      el.dispatchEvent(touch("touchstart", 220));
      el.dispatchEvent(touch("touchend", 65));
    });
    await waitForPhoto("night");
    await stage.evaluate((el) =>
      Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
    );
    assert.equal(await stage.locator(".outgoing").count(), 0);
    await page.screenshot({ path: output + "/album" + width + ".jpg" });
    await gallery.getByRole("button", { name: "Close photo" }).click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    console.log("Gallery", width);
  }
  await page.close();
}

async function entryAndStoryPass() {
  const page = await openPage("no-preference");
  const film = page.locator(".film");
  const skip = film.locator(".skip");
  const book = page.locator(".book");
  const next = page.getByRole("button", { name: "Next chapter" });
  const previous = page.getByRole("button", { name: "Previous chapter" });
  page.setDefaultTimeout(5500);
  await skip.click();
  await page.locator('nav a[href="#story"]').click();
  await page.waitForURL("**/#story");
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector("#story").getBoundingClientRect().top) <
      2,
  );
  await page.reload();
  await film.waitFor({ state: "visible" });
  await page.mouse.wheel(0, 160);
  assert.ok(await film.isVisible());
  await skip.click();
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector("#story").getBoundingClientRect().top) <
      2,
  );
  await next.click();
  await book.locator(".turn-layer").waitFor();
  await book.locator(".turn-layer").waitFor({ state: "detached" });
  const folio = book.locator(":scope > .spread > .folio");
  assert.equal(await folio.textContent(), "02");
  await previous.click();
  await book.locator(".turn-layer").waitFor({ state: "detached" });
  assert.equal(await folio.textContent(), "01");
  await next.evaluate((button) => {
    button.click();
    button.click();
    button.click();
  });
  await page.waitForFunction(
    () =>
      document.querySelector(".book > .spread > .folio").textContent === "04",
  );
  await book.locator(".turn-layer").waitFor({ state: "detached" });
  assert.equal(await book.locator(".spread").count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await next.click();
  await book.locator(".spread[inert]").waitFor({ state: "detached" });
  assert.equal(await book.locator(".paper-cast").count(),0);
  assert.equal(await folio.textContent(), "05");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await previous.click();
  assert.equal(await folio.textContent(), "04");
  assert.equal(await book.locator("[inert]").count(), 0);
  await page.goto(url + "?entry=static#info");
  await film.locator(".arrival.current-shot").waitFor();
  assert.ok(
    await film
      .locator("video")
      .evaluateAll((items) => items.every((item) => item.paused)),
  );
  await film.waitFor({ state: "hidden" });
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector("#info").getBoundingClientRect().top) < 2,
  );
  await page.close();
  console.log("Splash, anchors and book turns passed");
}

// Exercise long and short titles, including at the width where text used
// to start behind the viewer's feet. Buttons are repeated around the wall.
async function projectPass() {
  const page = await openPage("reduce");
  await page.locator(".film").waitFor({ state: "hidden" });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [650, 800],
    [651, 800],
    [760, 654],
    [960, 720],
    [1440, 860],
  ]) {
    await page.setViewportSize({ width, height });
    const titles = await page.locator("#work").evaluate((section) => {
      const panels = [...section.querySelectorAll(".panel")];
      const unique = new Map(
        panels.map((button) => [button.textContent, button]),
      );
      const rect = (selector) =>
        section.querySelector(selector).getBoundingClientRect();
      const resume = section.querySelector(".resume-wall");
      for (const [title, button] of unique) {
        button.click();
        const viewer = rect(".viewer");
        const elements = [
          ".category",
          "h3",
          ".description",
          ".stack",
          ".repository",
          ".resume-wall",
        ];
        for (const selector of elements) {
          const area = rect(selector);
          if (
            area.top - viewer.bottom < 12 ||
            area.left < 0 ||
            area.right > innerWidth + 0.5 ||
            area.bottom > section.getBoundingClientRect().bottom + 1
          )
            throw new Error(
              title +
                " overlaps or overflows at " +
                innerWidth +
                "px " +
                selector,
            );
        }
        if (section.querySelector("h3").textContent !== title)
          throw new Error("Stale project " + title);
        resume.click();
      }
      unique.get("AccessFix").click();
      section.scrollIntoView({ block: "end", behavior: "instant" });
      return unique.size;
    });
    assert.ok(titles > 1);
    await page.screenshot({ path: output + "/work" + width + ".jpg" });
    await page.locator(".resume-wall").click();
    console.log(width, titles, "projects checked");
  }
  await page.close();
}

async function layoutPass() {
  const page = await openPage("reduce");
  const film = page.locator(".film");
  await film.waitFor({ state: "hidden" });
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
    await capture(".credentials", "closing");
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
  await projectPass();
  await entryAndStoryPass();
  await albumPass();
  await filmPass();
  await layoutPass();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
