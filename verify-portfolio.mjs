// Optional end-to-end checks for a locally served portfolio.
// Run with Playwright installed and the URL as the first argument.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { projects } from "./src/projects.js";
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

// Measure a real screen over multiple animation frames. The visitor should
// be able to pause, read a project, then return to the same moving wall.
async function rotationPass() {
  const page = await openPage("no-preference");
  await page.locator(".skip").click();
  await page.locator(".film").waitFor({ state: "hidden" });
  const work = page.locator("#work");
  await work.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant" }),
  );
  const rotation = work.locator(".rotation");
  const screen = await work.locator('.panel[tabindex="0"]').elementHandle();
  async function expectMotion() {
    const initial = await screen.evaluate((panel) => panel.style.transform);
    await page.waitForFunction(
      ({ panel, initial }) => panel.style.transform !== initial,
      { panel: screen, initial },
      { timeout: 3000 },
    );
  }
  await expectMotion();
  await rotation.click();
  assert.equal(await rotation.innerText(), "Start rotation");
  const paused = await screen.evaluate((panel) => panel.style.transform);
  await page.setViewportSize({ width: 760, height: 654 });
  await work.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant" }),
  );
  assert.equal(await screen.evaluate((panel) => panel.style.transform), paused);
  await rotation.click();
  await expectMotion();

  // Click at the visible position while the wall is still moving.
  const box = await screen.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const active = work.locator('.panel[aria-pressed="true"]');
  await page.waitForFunction(
    () => {
      const panel = document.querySelector('.panel[aria-pressed="true"]');
      return panel && Number(panel.style.getPropertyValue("--focus")) > 0.99;
    },
    null,
    { timeout: 3000 },
  );
  const title = await active.innerText();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await active.innerText(), title);
  assert.equal(await work.locator("h3").innerText(), title);
  await work.locator(".resume-wall").click();
  await work.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant" }),
  );
  await expectMotion();
  await page.close();
  console.log("Automatic rotation, pause and resume after resize passed");
}

// Resize a single open page to catch stale camera coordinates and previews
// that only pick up the right dimensions after a reload.
const windowSizes = [
  [1837, 1012],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [320, 568],
  [844, 390],
  [1440, 860],
];

async function verifySplashFrame(page) {
  const film = page.locator(".film");
  await page.waitForSelector(".film[open]:not(.waiting)");
  await film.evaluate((dialog) => {
    for (const animation of dialog.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 500;
    }
  });
  for (const [width, height] of windowSizes) {
    await page.setViewportSize({ width, height });
    const frame = await film.locator(".arrival").boundingBox();
    const title = await film.locator(".titles").boundingBox();
    const controls = await film.locator(".film-top").boundingBox();
    const contacts = await film.locator(".credits").boundingBox();
    assert.ok(Math.abs(frame.x + frame.width / 2 - width / 2) < 1);
    assert.ok(Math.abs(frame.y + frame.height / 2 - height / 2) < 1);
    assert.ok(frame.width <= width * 0.85);
    assert.ok(frame.height <= height * 0.65);
    assert.ok(title.x > frame.x);
    assert.ok(title.y > frame.y);
    assert.ok(title.x + title.width < frame.x + frame.width);
    assert.ok(title.y + title.height < frame.y + frame.height);
    assert.ok(frame.y >= controls.y + controls.height);
    assert.ok(frame.y + frame.height < contacts.y);
    await page.screenshot({ path: output + "/campus" + width + ".jpg" });
  }
  await page.keyboard.press("Escape");
  await film.waitFor({ state: "hidden" });
}

async function measureWall(section) {
  return section.evaluate((element) => {
    const buttons = [...element.querySelectorAll(".panel:not([hidden])")];
    const panel = element.querySelector('.panel[tabindex="0"]');
    const room = element.querySelector(".room").getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const image = panel.querySelector("img");
    const centerColumn = buttons.filter((button) => {
      const rect = button.getBoundingClientRect();
      return Math.abs(rect.x + rect.width / 2 - room.x - room.width / 2) < 1;
    });
    const byHeight = centerColumn
      .map((button) => {
        const rect = button.getBoundingClientRect();
        return { top: rect.top - room.top, bottom: rect.bottom - room.top };
      })
      .sort((a, b) => a.top - b.top);
    return {
      rows: byHeight,
      names: centerColumn.map((button) => button.textContent),
      title: panel.textContent,
      left: box.left - room.left,
      right: room.right - box.right,
      top: box.top - room.top,
      bottom: room.bottom - box.bottom,
      roomHeight: room.height,
      viewerTop:
        element.querySelector(".viewer").getBoundingClientRect().top - room.top,
      fit: getComputedStyle(image).objectFit,
      loaded: image.complete && image.naturalWidth > 0,
      pressed: panel.getAttribute("aria-pressed"),
      horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
}

async function responsiveWallPass() {
  const page = await openPage("no-preference");
  await verifySplashFrame(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const work = page.locator("#work");
  await work.evaluate((element) =>
    element.scrollIntoView({ behavior: "instant" }),
  );
  for (const [width, height] of windowSizes) {
    await page.setViewportSize({ width, height });
    const state = await measureWall(work);
    assert.equal(state.rows.length, 4);
    assert.equal(new Set(state.names).size, 4);
    assert.equal(state.pressed, "false");
    for (const [index, row] of state.rows.entries()) {
      assert.ok(row.top >= 0);
      assert.ok(row.bottom <= state.roomHeight);
      assert.ok(row.bottom - row.top >= 44);
      if (index)
        assert.ok(Math.abs(row.top - state.rows[index - 1].bottom) < 1);
    }
    await page.waitForFunction(
      () =>
        Math.abs(document.querySelector("#work").getBoundingClientRect().top) <
        2,
      null,
      { timeout: 1500 },
    );
    await page.screenshot({ path: output + "/rows" + width + ".jpg" });
  }

  // Exercise the wide puzzle board, tall storefront and a full UI capture.
  for (const name of ["Stardela", "AshaPure", "GitFaces"]) {
    await work.evaluate((element, title) => {
      const buttons = [...element.querySelectorAll(".panel")];
      buttons.find((button) => button.textContent === title).click();
    }, name);
    const active = work.locator('.panel[aria-pressed="true"]');
    await active.locator("img").evaluate((image) => image.decode());
    for (const [width, height] of windowSizes) {
      await page.setViewportSize({ width, height });
      const state = await measureWall(work);
      assert.equal(state.title, name);
      assert.equal(state.pressed, "true");
      assert.equal(state.fit, "contain");
      assert.ok(state.loaded);
      assert.ok(state.left > 0 && state.right > 0 && state.top > 0);
      assert.ok(state.roomHeight - state.bottom < state.viewerTop);
      assert.ok(Math.abs(state.left - state.right) < 1);
      assert.ok(state.horizontalOverflow <= 0);
      assert.equal(await work.locator("h3").innerText(), name);
    }
    await page.keyboard.press("Escape");
    if (await active.count()) await work.locator(".resume-wall").click();
  }
  await page.close();
  console.log("Centered splash, four rows and live window resizing passed");
}

// Compare real rendered pixels rather than just checking CSS durations.
// Pause the clock at deterministic offsets so slow test machines cannot
// accidentally sample the cloud transition during the static interval.
async function openingPass() {
  const page = await openPage("no-preference");
  const film = page.locator(".film");
  await page.waitForSelector(".film[open]:not(.waiting)");
  const sample = async (time) => {
    await film.evaluate((dialog, ms) => {
      const tracks = dialog.getAnimations({ subtree: true });
      for (const track of tracks) {
        track.pause();
        track.currentTime = ms;
      }
    }, time);
    return page.screenshot();
  };
  const first = await sample(0);
  const held = await sample(1400);
  assert.ok(first.equals(held), "The first frame moved during loading");
  const cloud = await sample(2000);
  assert.ok(!cloud.equals(first), "The cloud transition did not start");
  await page.keyboard.press("Escape");
  await film.waitFor({ state: "hidden" });
  await page.close();
  console.log("Opening frame and cloud transition passed");
}

// Stall only the campus decode. Leave fonts, other photos and the
// browser's actual network stack alone so replay remains representative.
async function slowOpeningPass() {
  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      if (!this.closest(".arrival") || window.releaseCampus) {
        return decode.call(this);
      }
      return new Promise((resolve) => (window.releaseCampus = resolve));
    };
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const film = page.locator(".film");
  await page.waitForFunction(() => typeof window.releaseCampus === "function");
  assert.ok(await film.locator(".titles").first().isVisible());
  assert.equal(
    await film.evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await film.locator(".skip").click();
  await page.evaluate(() => window.releaseCampus());
  await film.waitFor({ state: "hidden" });
  assert.ok(
    await film
      .locator("video")
      .evaluateAll((clips) => clips.every((v) => v.paused)),
  );
  await page.locator(".replay").click();
  await page.waitForSelector(".film[open]:not(.waiting)");
  await page.keyboard.press("Escape");
  await film.waitFor({ state: "hidden" });
  await page.close();
  console.log("Skip during loading and immediate replay passed");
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
  assert.equal(await book.locator(".paper-cast").count(), 0);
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

// Key repeat can cross several columns before a single camera move settles.
// Exercise the real motion path as well as the reduced-motion sweep.
async function movingWallPass() {
  const page = await openPage("no-preference");
  await page.locator(".skip").click();
  await page.locator(".film").waitFor({ state: "hidden" });
  const work = page.locator("#work");
  await work.evaluate((section) =>
    section.scrollIntoView({ behavior: "instant" }),
  );
  const pause = work.locator(".rotation");
  await pause.click();
  const first = work.locator('.panel[tabindex="0"]');
  const title = await first.innerText();
  await first.click();
  const active = work.locator('.panel[aria-pressed="true"]');
  assert.equal(await active.innerText(), title);
  const start = projects.findIndex((project) => project.title === title);
  assert.ok(start >= 0);
  for (let step = 1; step <= 6; step++) {
    await page.keyboard.press("ArrowRight");
    const expected = projects[(start + step) % projects.length];
    assert.equal(await active.innerText(), expected.title);
    assert.ok(
      await active.evaluate((button) => button === document.activeElement),
    );
  }
  await page.waitForFunction(
    () => {
      const panel = document.querySelector('.panel[aria-pressed="true"]');
      const room = panel.closest(".room").getBoundingClientRect();
      const rect = panel.getBoundingClientRect();
      return (
        Math.abs(rect.left + rect.width / 2 - room.left - room.width / 2) < 1
      );
    },
    null,
    { timeout: 3000 },
  );
  await active.click();
  assert.equal(await active.count(), 0);
  assert.ok(await pause.isVisible());
  await page.close();
  console.log("Pointer selection and rapid keyboard navigation passed");
}

async function checkWallKeyboard(page, width) {
  const wall = page.locator(".wall");
  const panels = wall.locator(".panel");
  const active = wall.locator('.panel[aria-pressed="true"]');
  const center = wall.locator('.panel[tabindex="0"]');
  const resume = page.locator(".resume-wall");
  const rotation = page.locator("#work .rotation");
  await page.locator("#work").evaluate((section) => {
    section.scrollIntoView({ block: "start", behavior: "instant" });
  });
  assert.equal(await center.count(), 1);
  await center.focus();
  const first = await center.innerText();
  await page.keyboard.press("Enter");
  const visited = new Set();
  for (let step = 0; step < projects.length; step++) {
    const name = await active.innerText();
    const project = projects.find((item) => item.title === name);
    assert.ok(project, name);
    assert.ok(!visited.has(name), "Repeated " + name);
    visited.add(name);
    assert.equal(await active.count(), 1);
    assert.equal(await center.innerText(), name);
    assert.equal(await page.locator("#work h3").innerText(), name);
    const link = page.locator("#work .repository");
    assert.equal(
      await link.getAttribute("href"),
      "https://github.com/priyanshubishtme/" + project.repo,
    );
    assert.equal(
      await link.getAttribute("aria-label"),
      "View " + name + " on GitHub",
    );
    const state = await active.evaluate(async (button) => {
      const image = button.querySelector("img");
      await image.decode();
      const panel = button.getBoundingClientRect();
      const room = button.closest(".room").getBoundingClientRect();
      return {
        focused: document.activeElement === button,
        centerError: Math.abs(
          panel.left + panel.width / 2 - room.left - room.width / 2,
        ),
        width: image.naturalWidth,
        height: image.naturalHeight,
        path: image.getAttribute("src"),
      };
    });
    assert.ok(state.focused, name + " lost focus");
    assert.ok(state.centerError < 1, name + " missed center");
    assert.ok(state.width && state.height, name + " missing artwork");
    assert.equal(state.path, "assets/work/" + project.image + ".webp");
    if (
      [
        "git-faces",
        "warmline",
        "arena-self-driving",
        "inkback",
        "typo",
        "skillbound",
      ].includes(project.repo)
    ) {
      await page.screenshot({
        path: output + "/" + project.repo + width + ".jpg",
      });
    }
    await page.keyboard.press("ArrowRight");
  }
  assert.equal(visited.size, projects.length);
  assert.equal(await active.innerText(), first);
  const rows = new Set();
  for (let step = 0; step < 4; step++) {
    rows.add(await active.innerText());
    await page.keyboard.press("ArrowDown");
  }
  assert.equal(rows.size, 4);
  assert.equal(await active.innerText(), first);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  assert.equal(await active.innerText(), first);
  await page.keyboard.press("Escape");
  assert.equal(await active.count(), 0);
  assert.equal(await resume.isVisible(), false);
  assert.ok(
    await rotation.evaluate((button) => button === document.activeElement),
  );
  assert.equal(await panels.locator("img").count(), await panels.count());
}

async function checkDivider(section) {
  const metrics = await section.evaluate((element) => {
    const bio = element.querySelector(".bio");
    const rule = getComputedStyle(bio, "::before");
    const intro = element.querySelector(".intro h2").getBoundingClientRect();
    const title = bio.querySelector("h3").getBoundingClientRect();
    const start = bio.getBoundingClientRect().top + parseFloat(rule.top);
    return {
      height: parseFloat(rule.height),
      background: rule.backgroundColor,
      left: parseFloat(rule.left),
      right: parseFloat(rule.right),
      titleLeft: title.left,
      introLeft: intro.left,
      spaceAbove: start - intro.bottom,
      spaceBelow: title.top - start,
      border: getComputedStyle(bio.querySelector("dt")).borderTopWidth,
      stacked: matchMedia("(max-width: 760px)").matches,
    };
  });
  assert.equal(metrics.height, 1);
  assert.notEqual(metrics.background, "rgba(0, 0, 0, 0)");
  assert.ok(Math.abs(metrics.left - metrics.titleLeft) < 1);
  assert.ok(Math.abs(metrics.right - metrics.introLeft) < 1);
  assert.ok(metrics.spaceAbove >= 20);
  assert.ok(metrics.spaceBelow >= 20 && metrics.spaceBelow <= 49);
  assert.equal(metrics.border, metrics.stacked ? "1px" : "0px");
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
    if (width === 390 || width === 1440) await checkWallKeyboard(page, width);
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
    assert.equal(titles, projects.length);
    await page.screenshot({ path: output + "/work" + width + ".jpg" });
    await page.locator(".resume-wall").click();
    console.log(width, titles, "projects checked");
  }
  await page.close();
}

async function checkAlbumLayout(page, width) {
  const album = page.locator("#photos .prints");
  const items = album.locator("button");
  const geometry = await items.evaluateAll((buttons) =>
    buttons.map((button) => {
      const photo = button.querySelector("img");
      const box = button.getBoundingClientRect();
      return {
        name: button.getAttribute("aria-label"),
        left: box.left,
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        text: button.textContent,
        source: photo.getAttribute("src"),
        alt: photo.alt,
      };
    }),
  );
  assert.equal(geometry.length, 12);
  assert.equal(new Set(geometry.map((item) => item.source)).size, 12);
  assert.equal(await album.locator("button.movie").count(), 2);
  const columns = width <= 500 ? 2 : width <= 760 ? 3 : width <= 1150 ? 4 : 6;
  for (const [i, box] of geometry.entries()) {
    assert.ok(box.name && box.text && box.alt);
    assert.ok(
      box.left >= 0 && box.right <= width,
      box.name + " exceeds viewport",
    );
    if (i >= columns) {
      const above = geometry[i - columns];
      assert.ok(box.top > above.bottom, box.name + " overlaps " + above.name);
    }
    if (i % columns !== 0) {
      const left = geometry[i - 1];
      assert.ok(box.left > left.right, box.name + " overlaps " + left.name);
    }
  }
  const rect = await album.boundingBox();
  const rowHeight = rect.height / (geometry.length / columns);
  assert.ok(
    rowHeight < rect.width / columns + 40,
    "Album rows exceed thumbnail size",
  );
}

async function checkInfoLayout(page) {
  const section = page.locator("#info");
  const titles = await section.locator("h2,h3").allTextContents();
  assert.deepEqual(
    titles.map((t) => t.trim()),
    ["I’m Priyanshu.", "What I do", "Beyond the classroom", "Let’s talk"],
  );
  assert.equal(await section.locator(".studio,.backdrop").count(), 0);
  const intro = await section.locator(".intro").boundingBox();
  const bio = await section.locator(".bio").boundingBox();
  assert.ok(intro.height < 280, "The introduction should fit above the bio");
  assert.ok(Math.abs(intro.y + intro.height - bio.y) < 1);
  assert.equal(await section.locator("a[download]").count(), 1);
  assert.equal(await section.locator("#certificates, #awards").count(), 2);
  assert.ok(await section.locator("footer .email a").isVisible());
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
    await capture("#photos", "wall");
    await checkAlbumLayout(page, width);
    await capture("#info", "intro");
    await checkInfoLayout(page);
    await checkDivider(page.locator("#info"));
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
  await rotationPass();
  await responsiveWallPass();
  await openingPass();
  await slowOpeningPass();
  await movingWallPass();
  await projectPass();
  await entryAndStoryPass();
  await albumPass();
  await filmPass();
  await layoutPass();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
