import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { projects } from "../src/projects.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);

test("internal links, section labels and icons have targets", () => {
  assert.equal(ids.length, new Set(ids).size);
  for (const [, hash] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(hash), hash);
  }
  for (const [, id] of html.matchAll(/aria-labelledby="([^"]+)"/g)) {
    assert.ok(ids.includes(id), id);
  }
});

test("page resources are available from the root folder", () => {
  for (const [, path] of html.matchAll(
    /(?:src|srcset|href)="((?:assets|src)\/[^"]+)"/g,
  )) {
    assert.ok(existsSync(new URL("../" + path, import.meta.url)), path);
  }
});

test("all contact links use the same email address", () => {
  const addresses = [...html.matchAll(/mailto:([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.equal(addresses.length, 4);
  assert.equal(new Set(addresses).size, 1);
  assert.equal(addresses[0], "priyanshubisht.dev@gmail.com");
  assert.ok(
    html.includes(">" + addresses[0] + "<") ||
      html.includes(">" + addresses[0] + "\n"),
  );
});

test("project destinations are unique", () => {
  const repos = projects.map((project) => project.repo);
  assert.equal(new Set(repos).size, repos.length);
});

for (const project of projects) {
  test(project.title + " has artwork, a description and a repository", () => {
    assert.match(project.repo, /^[a-z\d_-]+$/i);
    assert.ok(project.alt.length);
    assert.ok(project.caption.length);
    assert.ok(project.description.length);
    assert.ok(project.stack.length);
    const path = new URL(
      "../assets/work/" + project.image + ".webp",
      import.meta.url,
    );
    const file = readFileSync(path);
    assert.equal(file.toString("ascii", 8, 12), "WEBP");
  });
}

test("the intro cuts from the audience to the award and keeps the recap in the album", () => {
  const videos = html.match(/<video\b[^>]*>/g);
  assert.equal(videos.length, 3);
  const [talk, award, recap] = videos;
  assert.ok(talk.includes('src="assets/events/innovista.mp4"'));
  assert.ok(talk.includes('poster="assets/events/talk.webp"'));
  assert.ok(award.includes('src="assets/events/presentation.mp4"'));
  assert.ok(award.includes('poster="assets/events/presentation.webp"'));
  assert.ok(recap.includes('src="assets/events/innovista.mp4"'));
  for (const clip of [talk, award]) {
    assert.ok(clip.includes("muted"));
    assert.ok(clip.includes("playsinline"));
  }
});

test("the film and cover both offer sound as an opt-in", () => {
  const controls = html.match(/<button[^>]*class="sound"[^>]*>/g);
  assert.equal(controls.length, 2);
  for (const button of controls) {
    assert.ok(button.includes('aria-pressed="false"'));
    assert.ok(button.includes('aria-label="Ambient sound"'));
  }
});

test("the contact heading, footer, and résumé agree", () => {
  const address = "priyanshubisht.dev@gmail.com";
  const footer = html.split("<footer>")[1];
  const resume = readFileSync(
    new URL("../resume.html", import.meta.url),
    "utf8",
  );
  for (const text of [html, footer, resume]) {
    assert.ok(text.includes("mailto:" + address));
    assert.ok(!text.includes("priyanshubisht.me@gmail.com"));
  }
  assert.ok(footer.split("</h3>")[0].includes("mailto:" + address));
});
