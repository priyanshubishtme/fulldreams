export const number = (value) => String(value).padStart(2, "0");

export function arrows(element, label, change) {
  const controls = document.createElement("div");
  controls.className = "arrows";
  const count = document.createElement("span");
  const buttons = [-1, 1].map((direction) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute(
      "aria-label",
      (direction === 1 ? "Next " : "Previous ") + label,
    );
    button.innerHTML = '<svg aria-hidden="true"><use href="#down"/></svg>';
    button.addEventListener("click", () => change(direction));
    return button;
  });
  controls.append(buttons[0], count, buttons[1]);
  element.append(controls);

  element.addEventListener("keydown", (event) => {
    if (event.target.closest(".contents")) return;
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "ArrowLeft") change(-1);
    if (event.key === "ArrowRight") change(1);
  });

  let origin;
  element.addEventListener(
    "touchstart",
    (event) => {
      origin =
        !event.target.closest(".contents") && event.touches.length === 1
          ? event.touches[0]
          : null;
    },
    { passive: true },
  );
  element.addEventListener("touchend", (event) => {
    if (!origin) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - origin.clientX;
    const dy = end.clientY - origin.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      change(dx < 0 ? 1 : -1);
    }
    origin = null;
  });

  return (current, total, loop = true) => {
    count.textContent = number(current + 1) + " / " + number(total);
    const focused = buttons.indexOf(document.activeElement);
    buttons[0].disabled = !loop && current === 0;
    buttons[1].disabled = !loop && current === total - 1;
    if (focused !== -1 && buttons[focused].disabled) {
      buttons[1 - focused].focus({ preventScroll: true });
    }
  };
}

export function revealOnce(element) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        element.classList.add("revealed");
        observer.disconnect();
      }
    },
    { threshold: 0.18 },
  );
  observer.observe(element);
}
