import { photoPath } from "./prints.js";
import { chapters } from "./chapters.js";
import { number } from "./controls.js";

export function matches(query) {
  const normalized = query.trim().toLowerCase();
  const page = normalized.match(/^(?:page\s*)?(\d+)$/);
  return chapters.flatMap((chapter, index) => {
    if (page && Number(page[1]) <= chapters.length)
      return Number(page[1]) === index + 1 ? [index] : [];
    const text = [chapter.title, chapter.label, chapter.caption, chapter.text]
      .join(" ")
      .toLowerCase();
    return normalized.split(/\s+/).every((word) => text.includes(word))
      ? [index]
      : [];
  });
}

export function setupSearch(section, current, jump) {
  const dialog = section.querySelector(".contents");
  const input = dialog.querySelector("input");
  const status = dialog.querySelector("[role=status]");
  const results = dialog.querySelector(".results");
  function filter() {
    const pages = matches(input.value);
    status.textContent = pages.length
      ? pages.length + (pages.length === 1 ? " page" : " pages")
      : "No pages found. Try a different word.";
    results.replaceChildren();
    for (const index of pages) {
      const chapter = chapters[index];
      const button = document.createElement("button");
      const folio = document.createElement("span");
      const title = document.createElement("strong");
      const label = document.createElement("small");
      folio.textContent = number(index + 1);
      title.textContent = chapter.title;
      label.textContent = chapter.label;
      if (index === current()) button.setAttribute("aria-current", "page");
      const preview = new Image();
      preview.src = photoPath(chapter);
      preview.alt = "";
      preview.loading = "lazy";
      button.append(folio, title, label, preview);
      button.addEventListener("click", () => {
        dialog.close();
        jump(index);
      });
      results.append(button);
    }
    results.scrollTop = 0;
  }
  input.addEventListener("input", filter);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      results.firstElementChild?.click();
    }
    if (event.key === "ArrowDown") results.firstElementChild?.focus();
  });
  section.querySelector(".search-pages").addEventListener("click", () => {
    input.value = "";
    filter();
    dialog.showModal();
    input.focus();
  });
}
