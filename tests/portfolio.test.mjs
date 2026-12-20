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

test("both contact links use the same email address", () => {
  const addresses = [...html.matchAll(/mailto:([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.equal(addresses.length, 3);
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
