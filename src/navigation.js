// Use ordinary section URLs. For distant links, a short dissolve avoids
// accelerating through the book and gallery just to reach the footer.
export function setupNavigation() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let transition;
  function stop() {
    transition?.skipTransition();
    transition = undefined;
  }
  reduced.addEventListener("change", stop);
  window.addEventListener("popstate", stop);
  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.target || link.hasAttribute("download")) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target || reduced.matches || !document.startViewTransition) return;
    if (Math.abs(target.getBoundingClientRect().top) < innerHeight * 0.65)
      return;

    event.preventDefault();
    stop();
    const jump = document.startViewTransition(() => {
      if (transition !== jump) return;
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      target.scrollIntoView({ behavior: "instant", block: "start" });
      if (!target.hasAttribute("tabindex")) {
        target.tabIndex = -1;
        target.addEventListener(
          "blur",
          () => target.removeAttribute("tabindex"),
          { once: true },
        );
      }
      target.focus({ preventScroll: true });
    });
    transition = jump;
    jump.finished.finally(() => {
      if (transition === jump) transition = undefined;
    });
  });
}
