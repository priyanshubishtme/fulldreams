import { runtime, shots, exitDuration } from "./timeline.js";

// The camera accelerates toward the opening only after the award has
// changed hands. Limit the push on narrow screens to keep both edges visible.
export function framing(viewportWidth, viewportHeight) {
  const ratio = viewportWidth / viewportHeight;
  const width = Math.min(
    Math.max(viewportWidth, 1.55 * viewportHeight),
    2.05 * viewportWidth,
    2.17 * viewportHeight,
  );
  const openingWidth = width * 0.394;
  const openingHeight = ((width * 941) / 1672) * 0.434;
  const fit = Math.min(
    (0.92 * viewportWidth) / openingWidth,
    (0.63 * viewportHeight) / openingHeight,
  );
  const through = Math.max(
    viewportWidth / openingWidth,
    (1.12 * viewportHeight) / openingHeight,
  );
  return { fit, through, portrait: ratio < 0.8 };
}

const cut = shots[1].start;
const final = runtime - exitDuration;
const push = final - 460;

export function cameraFrames(width, height) {
  const { fit, through, portrait } = framing(width, height);
  const zoom = (time, scale, easing = "linear") => ({
    offset: time / runtime,
    transform: "scale(" + scale + ")",
    easing,
  });

  return [
    zoom(0, portrait ? 0.86 : 1),
    zoom(1840, portrait ? 0.86 : 1, "cubic-bezier(.2,.5,.22,1)"),
    zoom(cut + 1150, fit * 0.94),
    zoom(push, fit, "cubic-bezier(.56,.02,.85,.5)"),
    zoom(runtime, Math.min(through * 1.09, fit * 2.65)),
  ];
}

// Replace only the zoom path when the viewport changes. Keeping the animation
// instance preserves its position relative to the film and the audio.
export function followViewport(camera, viewport = window) {
  function reframe() {
    camera.effect.setKeyframes(
      cameraFrames(viewport.innerWidth, viewport.innerHeight),
    );
  }
  viewport.addEventListener("resize", reframe);
  return () => viewport.removeEventListener("resize", reframe);
}

export function directCamera(animate) {
  animate(
    ".projection",
    [
      { offset: 0, opacity: 0 },
      { offset: 0.193, opacity: 0 },
      { offset: 0.234, opacity: 1 },
      { offset: 1, opacity: 1 },
    ],
    runtime,
    0,
    "linear",
  );
  const camera = animate(
    ".camera",
    cameraFrames(innerWidth, innerHeight),
    runtime,
    0,
    "linear",
  );
  animate(
    ".mountains",
    [{ transform: "scale(1.12)" }, { transform: "scale(1)" }],
    1150,
    1800,
  );
  animate(
    ".scene-label",
    [
      { opacity: 0, translate: "0 9px" },
      { opacity: 1, translate: "0 0", offset: 0.065 },
      { opacity: 1, translate: "0 0", offset: 0.91 },
      { opacity: 0, translate: "0 -5px" },
    ],
    push - cut + 160,
    cut,
  );
  // Clear the inside of the window first so the controls never double up.
  animate(
    ".opening-view",
    [
      { opacity: 1, filter: "brightness(1)" },
      { opacity: 1, filter: "brightness(1.08)", offset: 0.45 },
      { opacity: 0, filter: "brightness(1.2)", offset: 0.59 },
      { opacity: 0, filter: "brightness(1.2)", offset: 1 },
    ],
    runtime - push,
    push,
  );
  for (const control of [".credits", ".film-top"]) {
    animate(control, [{ opacity: 1 }, { opacity: 0 }], 230, final - 230);
  }
  animate(
    ".projection",
    [{ backgroundColor: "#061d2f" }, { backgroundColor: "transparent" }],
    190,
    final + 40,
  );
  return followViewport(camera);
}
