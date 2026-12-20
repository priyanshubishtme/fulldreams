import { projects } from "./projects.js";
import { arrows, revealOnce } from "./controls.js";

const tiles = [
  ["town", "links", "night"],
  ["board", "arena", "orders"],
  ["milk", "night", "town"],
  ["links", "town", "zen"],
  ["night", "orders", "arena"],
  ["zen", "milk", "board"],
  ["arena", "links", "town"],
];

function buildWall(wall) {
  tiles.forEach((images, column) => {
    const strip = document.createElement("div");
    strip.className = "strip";
    const offset = column - Math.floor(tiles.length / 2);
    strip.style.setProperty("--angle", offset * -13 + "deg");
    for (const name of images) {
      const tile = document.createElement("img");
      tile.src = "assets/work/" + name + ".webp";
      tile.alt = "";
      tile.loading = "lazy";
      strip.append(tile);
    }
    wall.append(strip);
  });
}

export function setupWork(section) {
  buildWall(section.querySelector(".wall"));
  const detail = section.querySelector(".detail");
  const screen = section.querySelector(".screen");
  const copy = section.querySelector(".description");
  const heading = section.querySelector("h3");
  const git = section.querySelector(".repository");
  const stack = section.querySelector(".stack");
  const category = section.querySelector(".category");
  const caption = section.querySelector("figcaption");
  const preview = screen.querySelector("img");
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  let index = 0;
  const update = arrows(section, "project", (direction) => {
    index = (index + direction + projects.length) % projects.length;
    render();
    if (motion.matches) {
      screen.animate(
        [
          {
            opacity: 0.25,
            transform: "scale(.82) rotateY(" + direction * 12 + "deg)",
          },
          { opacity: 1, transform: "none" },
        ],
        { duration: 450, easing: "cubic-bezier(.17,.88,.3,1)" },
      );
      detail.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 350 });
    }
  });

  function render() {
    const project = projects[index];
    heading.textContent = project.title;
    category.textContent = project.category;
    copy.textContent = project.description;
    stack.textContent = project.stack.join("  ·  ");
    git.href = "https://github.com/priyanshubishtme/" + project.repo;
    git.setAttribute("aria-label", "View " + project.title + " on GitHub");
    preview.src = "assets/work/" + project.image + ".webp";
    preview.alt = project.alt;
    preview.dataset.image = project.image;
    caption.textContent = project.caption;
    update(index, projects.length);
  }
  render();
  revealOnce(section);
}
