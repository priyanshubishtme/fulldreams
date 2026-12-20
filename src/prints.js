import { chapters } from "./chapters.js";
import { number } from "./controls.js";

export function photoPath(chapter) {
  switch (chapter.photo) {
    case "portrait":
      return "assets/priyanshu.webp";
    case "arena":
    case "town":
      return "assets/work/" + chapter.photo + ".webp";
    default:
      return "assets/events/" + chapter.photo + ".webp";
  }
}

export function makePrint(chapter, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "keepsake";
  button.dataset.index = index;
  button.dataset.photo = chapter.photo;
  button.setAttribute("aria-label", "Enlarge image · " + chapter.alt);
  button.setAttribute("aria-haspopup", "dialog");
  const picture = new Image();
  picture.src = photoPath(chapter);
  picture.alt = chapter.alt;
  picture.loading = "lazy";
  picture.decoding = "async";
  const caption = document.createElement("span");
  caption.textContent = chapter.caption;
  button.append(picture, caption);
  return button;
}

export function setupPrintViewer(book) {
  const viewer = document.createElement("dialog");
  viewer.className = "print-viewer";
  viewer.setAttribute("aria-labelledby", "print-label");
  const toolbar = document.createElement("form");
  toolbar.method = "dialog";
  const page = document.createElement("span");
  const close = document.createElement("button");
  close.textContent = "×";
  close.setAttribute("aria-label", "Close enlarged image");
  toolbar.append(page, close);
  const figure = document.createElement("figure");
  const image = new Image();
  const caption = document.createElement("figcaption");
  caption.id = "print-label";
  figure.append(image, caption);
  viewer.append(toolbar, figure);
  document.body.append(viewer);
  let previous;

  book.addEventListener("click", (event) => {
    const print = event.target.closest(".keepsake");
    if (!print || book.querySelector(".leaf")) return;
    previous = print;
    const index = Number(print.dataset.index);
    const chapter = chapters[index];
    page.textContent =
      number(index + 1) +
      " / " +
      number(chapters.length) +
      "  ·  " +
      chapter.title;
    image.src = photoPath(chapter);
    image.alt = chapter.alt;
    caption.textContent = chapter.caption;
    viewer.showModal();
  });
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    previous?.focus({ preventScroll: true });
    previous = null;
  });
}
