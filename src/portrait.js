// Keep the portrait and its shadow together. Moving the containing layer
// avoids the clipping seam that appeared around the old photo mask.
export function setupPortrait() {
  const cover = document.querySelector(".cover");
  const artwork = cover.querySelector(".portrait");
  const film = document.querySelector(".film");
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const precise = matchMedia("(hover:hover) and (pointer:fine)");
  let frame;
  let entrance;
  let target = 0;

  function paint() {
    frame = undefined;
    cover.style.setProperty("--shift", target + "px");
  }

  function move(value) {
    target = value;
    if (frame === undefined) frame = requestAnimationFrame(paint);
  }

  function settle() {
    if (entrance) entrance.cancel();
    move(0);
  }

  function reveal() {
    if (reduce.matches || film.open || window.scrollY > cover.offsetHeight)
      return;
    entrance?.cancel();
    entrance = artwork.animate(
      [
        { opacity: 0, translate: "0 30px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 360, easing: "cubic-bezier(.19,.78,.33,1)" },
    );
  }

  cover.addEventListener(
    "pointermove",
    (event) => {
      if (reduce.matches || !precise.matches || event.pointerType === "touch")
        return;
      const offset = event.clientX / cover.clientWidth - 0.5;
      move(offset * 20);
    },
    { passive: true },
  );
  cover.addEventListener("pointerleave", () => move(0));
  // Settle the figure without fading out the cover during the hand-off.
  film.addEventListener("close", () => {
    if (reduce.matches || film.open || window.scrollY > cover.offsetHeight)
      return;
    settle();
    entrance = artwork.animate([{ translate: "0 8px" }, { translate: "0 0" }], {
      duration: 320,
      easing: "cubic-bezier(.18,.78,.32,1)",
    });
  });
  reduce.addEventListener("change", settle);
  precise.addEventListener("change", settle);
  if (!film.open) reveal();
}
