import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function source(file) {
  return readFileSync(new URL("../" + file, import.meta.url), "utf8");
}

const portfolio = source("index.html");
const resume = source("resume.html");

function panel(id) {
  const start = portfolio.indexOf('<details id="' + id + '"');
  assert.ok(start >= 0, "Missing disclosure for " + id);
  const end = portfolio.indexOf("</details>", start);
  assert.ok(end > start, "Unclosed disclosure for " + id);
  return portfolio.slice(start, end);
}

function links(markup) {
  return Array.from(
    markup.matchAll(/<a\b[^>]*href="([^"]+)"/g),
    (match) => match[1],
  );
}

for (const id of ["certificates", "awards"]) {
  test(
    id + " has an accessible summary and individually titled entries",
    () => {
      const content = panel(id);
      assert.match(content, /^<details[^>]*>\s*<summary>/);
      const summary = content.split("</summary>")[0];
      assert.ok(summary.toLowerCase().includes(id));
      assert.doesNotMatch(summary, /<(button|a)\b/);
      const rows = content.match(/<li>[\s\S]*?<\/li>/g);
      assert.ok(rows?.length);
      for (const row of rows) {
        assert.match(row, /<h4>[^<]+<\/h4>/);
        assert.match(row, /<p>[^<]+<\/p>/);
      }
    },
  );
}

test("featured credentials use the same issuer links in the printable resume", () => {
  const certificates = panel("certificates");
  const featured = resume
    .split("<h2>Selected certificates</h2>")[1]
    .split("<h2>")[0];
  const destinations = links(certificates);
  assert.ok(destinations.length > 0);
  assert.equal(destinations.length, new Set(destinations).size);
  assert.ok(links(featured).length > 0);
  for (const url of links(featured)) {
    assert.ok(destinations.includes(url), url);
  }
  for (const url of destinations) {
    const { protocol, hostname } = new URL(url);
    assert.equal(protocol, "https:");
    assert.ok(["coursera.org", "media.geeksforgeeks.org"].includes(hostname));
  }
});

test("each Coursera link names the course it verifies", () => {
  const courses = panel("certificates").split("<li>").slice(1);
  const codes = new Map([
    ["Algorithmic Toolbox", "QPTASCOBARGW"],
    ["Data Structures", "AGVPZD51JYZ2"],
  ]);
  for (const [title, code] of codes) {
    const row = courses.find((item) => item.includes("<h4>" + title + "</h4>"));
    assert.ok(row, title);
    assert.deepEqual(links(row), ["https://coursera.org/verify/" + code]);
    assert.ok(row.includes('aria-label="Verify ' + title + ' on Coursera"'));
  }
});

test("published pages do not reference private files on the source machine", () => {
  for (const page of [portfolio, resume]) {
    assert.doesNotMatch(
      page,
      /file:\/\/|[A-Z]:[\\/](?:Certificates|Users|Pictures)/i,
    );
  }
});
