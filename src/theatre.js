import { wallLayout, rows, rowDistance } from "./wall-layout.js";
import { projects } from "./projects.js";

// The camera sits inside the cylinder. Each physical screen stays attached
// to its column while the viewer rotates toward a selected project.
export function relativeAngle(angle) {
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}

export function makeScreens(wall) {
  const { columns, arc, widthRatio, projectIndex, adjacent } = wallLayout(
    projects.length,
  );
  wall.style.setProperty("--panel-ratio", String(widthRatio));
  const screens = [];
  for (let col = 0; col < columns; col++) {
    for (const row of rows) {
      const project = projects[projectIndex(col, row)];
      const button = document.createElement("button");
      const image = document.createElement("img");
      const label = document.createElement("span");
      button.type = "button";
      button.className = "panel";
      button.tabIndex = -1;
      button.setAttribute("aria-pressed", "false");
      image.src = "assets/work/" + project.image + ".webp";
      image.alt = "";
      button.style.setProperty("--preview", "url(" + image.src + ")");
      image.draggable = false;
      image.loading = "lazy";
      image.dataset.art = project.image;
      label.textContent = project.title;
      button.append(image, label);
      wall.append(button);
      screens.push({ button, project, row, col, angle: col * arc });
    }
  }
  return { screens, arc, adjacent };
}

export function positionScreens(screens, angle, selected, offset) {
  let closest = Infinity;
  let target;
  for (const screen of screens) {
    const delta = relativeAngle(screen.angle - angle);
    const button = screen.button;
    const visible = Math.abs(delta) < 63;
    button.hidden = !visible;
    button.tabIndex = -1;
    if (!visible) continue;
    const focused = screen === selected;
    const row = rowDistance(screen.row, offset);
    const distance = Math.abs(delta) + Math.abs(row) * 20;
    if (distance < closest) {
      closest = distance;
      target = button;
    }
    button.style.transform =
      "translate(-50%,-50%) translateZ(var(--radius)) rotateY(" +
      -delta +
      "deg) translateZ(calc(-1 * var(--radius))) translateY(calc(" +
      row +
      " * var(--row-height)))";
    button.style.zIndex = focused ? "4" : "1";
  }
  if (target) target.tabIndex = 0;
}

export function bindDrag(room, move, finish) {
  let start;
  let last;
  let dragged = false;
  room.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.target.closest(".panel")?.setPointerCapture(event.pointerId);
    start = last = event.clientX;
    dragged = false;
  });
  room.addEventListener("pointermove", (event) => {
    if (start == null || !event.isPrimary) return;
    if (!dragged && Math.abs(event.clientX - start) < 6) return;
    dragged = true;
    room.setPointerCapture(event.pointerId);
    move((last - event.clientX) / room.clientWidth);
    last = event.clientX;
  });
  function release() {
    if (start == null) return;
    start = null;
    if (dragged) finish();
  }
  room.addEventListener("pointerup", release);
  room.addEventListener("pointercancel", release);
  room.addEventListener("pointerleave", release);
  room.addEventListener(
    "click",
    (event) => {
      if (dragged && event.detail > 0) {
        event.stopPropagation();
        event.preventDefault();
        dragged = false;
      }
    },
    true,
  );
}
