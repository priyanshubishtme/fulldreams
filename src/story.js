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
  if (chapter.photo) {
    const print = document.createElement("img");
    print.src = "assets/events/" + chapter.photo + ".webp";
    print.className = "keepsake";
    print.alt = chapter.label;
    print.loading = "lazy";
    spread.append(print);
  }
  spread.append(paragraph, folio);
  return spread;
}

function face(spread, side) {
  const wrapper = document.createElement("div");
  wrapper.className = "leaf " + side;
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.append(spread.cloneNode(true));
  return wrapper;
}

function turn(book, oldPage, newPage, direction) {
  const forward = direction === 1;
  const startSide = forward ? "right" : "left";
  const endSide = forward ? "left" : "right";
  const front = face(oldPage, startSide);
  const back = face(newPage, endSide);
  const still = face(oldPage, endSide);
  book.append(still, front, back);

  const angle = forward ? -90 : 90;
  const start = front.animate(
    [
      { transform: "rotateY(0deg)", filter: "brightness(1)" },
      { transform: "rotateY(" + angle + "deg)", filter: "brightness(.65)" },
    ],
    { duration: 310, easing: "ease-in", fill: "forwards" },
  );
  const finish = back.animate(
    [
      { transform: "rotateY(" + -angle + "deg)", filter: "brightness(.65)" },
      { transform: "rotateY(0deg)", filter: "brightness(1)" },
    ],
    { duration: 310, delay: 310, easing: "ease-out", fill: "both" },
  );
  return finish.finished.finally(() => {
    start.cancel();
    front.remove();
    back.remove();
    still.remove();
  });
}

export function setupStory(section) {
  const book = section.querySelector(".book");
  const spreads = chapters.map(createSpread);
  const canTurn = matchMedia(
    "(min-width:761px) and (prefers-reduced-motion:no-preference)",
  );
  let current = 0;
  let turning = false;
  const update = arrows(section, "chapter", (direction) =>
    go(current + direction),
  );
  setupSearch(section, () => current, go);
  async function go(next) {
    const direction = Math.sign(next - current);
    if (!direction) return;
    if (turning || !spreads[next]) return;
    const oldPage = spreads[current];
    const newPage = spreads[next];
    current = next;
    book.replaceChildren(newPage);
    update(current, spreads.length, false);
    if (canTurn.matches) {
      turning = true;
      try {
        await turn(book, oldPage, newPage, direction);
      } finally {
        turning = false;
      }
    } else if (matchMedia("(prefers-reduced-motion:no-preference)").matches) {
      newPage.animate(
        [
          { opacity: 0.4, translate: direction * 30 + "px 0" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 350 },
      );
    }
  }
  book.append(spreads[0]);
  update(0, spreads.length, false);
  revealOnce(section);
}
