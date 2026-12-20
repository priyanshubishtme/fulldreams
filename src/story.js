import { turnBook, turnSingle } from "./page-turn.js";
import { makePrint, setupPrintViewer } from "./prints.js";
import { setupSearch } from "./search.js";
import { chapters } from "./chapters.js";
import { landscape } from "./landscape.js";
import { arrows, number, revealOnce } from "./controls.js";

function createSpread(chapter, index) {
  const spread = document.createElement("article");
  spread.className = "spread";
  spread.style.backgroundImage = landscape(chapter, index);
  if (chapter.night) spread.classList.add("night");

  const paragraph = document.createElement("div");
  paragraph.className = "prose";
  const label = document.createElement("small");
  label.textContent = chapter.label;
  const heading = document.createElement("h3");
  heading.textContent = chapter.title;
  const body = document.createElement("p");
  body.textContent = chapter.text;
  paragraph.append(label, heading, body);
  const folio = document.createElement("span");
  folio.textContent = number(index + 1);
  folio.className = "folio";
  spread.append(makePrint(chapter, index));
  spread.append(paragraph, folio);
  return spread;
}

export function setupStory(section) {
  const book = section.querySelector(".book");
  const spreads = chapters.map(createSpread);
  const wide = matchMedia("(min-width:761px)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  let current = 0;
  let pending = 0;
  let active;
  const settle = () => active?.finish();
  reduced.addEventListener("change", settle);
  new ResizeObserver(settle).observe(book);
  const update = arrows(section, "chapter", (direction) =>
    go(pending + direction),
  );
  setupSearch(section, () => current, go);
  setupPrintViewer(book);
  async function go(next) {
    if (!spreads[next]) return;
    pending = next;
    if (active) return;
    while (pending !== current) {
      const direction = Math.sign(pending - current);
      const oldPage = spreads[current];
      current = pending;
      const newPage = spreads[current];
      book.replaceChildren(newPage);
      update(current, spreads.length, false);
      if (reduced.matches) continue;
      active = wide.matches
        ? turnBook(book, oldPage, newPage, direction)
        : turnSingle(book, oldPage, direction);
      await active.finished;
      active = null;
    }
  }
  book.append(spreads[0]);
  update(0, spreads.length, false);
  revealOnce(section);
}
