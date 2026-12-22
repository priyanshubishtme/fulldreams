import { restingOffset, rowDistance } from "./wall-layout.js";
import { revealOnce } from "./controls.js";
import {
  makeScreens,
  positionScreens,
  relativeAngle,
  bindDrag,
} from "./theatre.js";

export function setupWork(section) {
  const room = section.querySelector(".room");
  const wall = section.querySelector(".wall");
  const { screens, arc, adjacent } = makeScreens(wall);
  const rotation = section.querySelector(".rotation");
  const resume = section.querySelector(".resume-wall");
  const copy = section.querySelector(".description");
  const heading = section.querySelector("h3");
  const git = section.querySelector(".repository");
  const stack = section.querySelector(".stack");
  const category = section.querySelector(".category");
  const motion = matchMedia("(prefers-reduced-motion:reduce)");
  let angle = 0;
  let progress = 0;
  let offset = restingOffset;
  let selected;
  let paused = motion.matches;
  let visible = false;
  let lastTime;
  let request;
  let waitUntil = 0;
  let dragging = false;

  // A full-height cover sits above this section. When the window gets
  // shorter, its old scroll position can land in the book. Preserve an
  // aligned section entry without pulling readers back from the details.
  let entry = section.getBoundingClientRect().top + scrollY;
  window.addEventListener("resize", () => {
    const aligned = Math.abs(scrollY - entry) < 2;
    entry = section.getBoundingClientRect().top + scrollY;
    if (aligned && Math.abs(scrollY - entry) >= 2) {
      section.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });

  function render() {
    positionScreens(screens, angle, selected, offset);
    const distance = selected
      ? Math.abs(relativeAngle(selected.angle - angle))
      : 0;
    if (selected) {
      const factor = Math.max(
        0,
        1 - distance / arc - Math.abs(rowDistance(selected.row, offset)),
      );
      selected.button.style.setProperty("--focus", String(factor * progress));
    }
  }

  function tick(time) {
    request = null;
    if (!visible) return;
    const elapsed = Math.min(48, time - (lastTime ?? time));
    lastTime = time;
    let moving = false;
    if (selected) {
      const remaining = relativeAngle(selected.angle - angle);
      const factor = motion.matches ? 1 : 1 - Math.exp(-elapsed / 106);
      progress += (1 - progress) * factor;
      angle += remaining * factor;
      offset += rowDistance(selected.row, offset) * factor;
      moving =
        progress < 0.999 ||
        Math.abs(remaining) > 0.02 ||
        Math.abs(rowDistance(selected.row, offset)) > 0.002;
    } else {
      // Return along the shorter path even when rotation is paused.
      const drift = rowDistance(restingOffset, offset);
      if (motion.matches || Math.abs(drift) < 0.002) {
        offset = restingOffset;
      } else {
        offset += drift * (1 - Math.exp(-elapsed / 85));
        moving = true;
      }
      if (!dragging && !paused) {
        if (time > waitUntil) angle = (angle + elapsed * 0.0033) % 360;
        moving = true;
      }
    }
    render();
    if (moving) play();
  }
  function play() {
    if (visible && request == null) request = requestAnimationFrame(tick);
  }

  // Animate the change in available wall height without moving the text
  // back under the figure. The layout itself is always the final size.
  let resize;

  function show(screen) {
    const startingHeight = room.offsetHeight;
    if (selected) {
      selected.button.setAttribute("aria-pressed", "false");
      selected.button.style.removeProperty("--focus");
    }
    progress = motion.matches ? 1 : 0;
    selected = screen;
    section.classList.toggle("chosen", !!screen);
    rotation.hidden = !!screen;
    for (const el of [git, stack, category, resume]) el.hidden = !screen;
    if (screen) {
      const project = screen.project;
      screen.button.setAttribute("aria-pressed", "true");
      heading.textContent = project.title;
      copy.textContent = project.description;
      stack.textContent = project.stack.join(" · ");
      category.textContent = project.category;
      git.href = "https://github.com/priyanshubishtme/" + project.repo;
      git.setAttribute("aria-label", "View " + project.title + " on GitHub");
    } else {
      heading.textContent = "Pick a screen";
      copy.textContent =
        "Drag to look around. Select any project to see what I built.";
      if (motion.matches) offset = restingOffset;
    }
    resize?.cancel();
    const height = room.offsetHeight;
    if (!motion.matches && height && startingHeight !== height) {
      const delta = startingHeight - height;
      resize = wall.animate(
        [
          {
            translate: "0 " + Math.min(24, Math.max(-24, delta * 0.2)) + "px",
            opacity: 0.83,
          },
          { translate: "0 0", opacity: 1 },
        ],
        { duration: 250, easing: "cubic-bezier(.2,.7,.25,1)" },
      );
    }
    // Rapid key repeats can overtake the camera. Bring an offscreen
    // destination into view before the browser transfers focus.
    if (screen && (motion.matches || screen.button.hidden)) {
      progress = 1;
      angle = screen.angle;
      offset = screen.row;
    }
    render();
    play();
  }
  function updateRotation() {
    rotation.textContent = paused ? "Start rotation" : "Pause rotation";
    play();
  }
  rotation.addEventListener("click", () => {
    paused = !paused;
    updateRotation();
  });
  motion.addEventListener("change", () => {
    paused = motion.matches;
    updateRotation();
  });
  resume.addEventListener("click", () => {
    show(null);
    rotation.focus({ preventScroll: true });
  });
  screens.forEach((screen) => {
    screen.button.addEventListener("click", () =>
      show(screen === selected ? null : screen),
    );
  });
  bindDrag(
    room,
    (amount) => {
      dragging = true;
      if (selected) show(null);
      angle += amount * (room.clientWidth > 900 ? 74 : 43);
      render();
    },
    () => {
      dragging = false;
      waitUntil = performance.now() + 1300;
      play();
    },
  );

  room.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) {
      paused = true;
      updateRotation();
    }
  });
  section.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected) {
      show(null);
      rotation.focus({ preventScroll: true });
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = selected ?? screens.find((s) => s.button.tabIndex === 0);
    if (!current) return;
    const location = adjacent(current, event.key);
    if (!location) return;
    event.preventDefault();
    const next = screens.find(
      (s) => s.col === location.col && s.row === location.row,
    );
    show(next);
    next.button.focus({ preventScroll: true });
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastTime = null;
    play();
  }).observe(room);
  show(null);
  updateRotation();
  revealOnce(section);
}
