import { directCamera } from "./cinema.js";
import {
  shots,
  runtime,
  playbackWindow,
  dissolve,
  mistFrames,
  titleFrames,
  exitDuration,
} from "./timeline.js";

function addLeaves(container) {
  for (let i = 0; i < 16; i++) {
    const leaf = document.createElement("i");
    leaf.style.left = ((i * 37) % 100) + "%";
    leaf.style.top = ((i * 19) % 85) - 22 + "%";
    leaf.style.animationDelay = -i * 0.24 + "s";
    leaf.style.animationDuration = 3 + (i % 5) * 0.37 + "s";
    container.append(leaf);
  }
}
export function setupFilm() {
  const film = document.querySelector(".film");
  const replay = document.querySelector(".replay");
  const skip = film.querySelector(".skip");
  const clips = shots
    .filter((shot) => shot.cue)
    .map((shot) => ({
      ...shot,
      ...playbackWindow(shot),
      video: film.querySelector(shot.selector + " video"),
    }));
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const timers = new Set();
  let generation = 0;
  let built = false;
  const tracks = [];

  function animate(
    selector,
    frames,
    duration,
    delay = 0,
    easing = "ease-in-out",
  ) {
    const element = selector === ".film" ? film : film.querySelector(selector);
    const track = element.animate(frames, {
      duration,
      delay,
      easing,
      fill: "both",
    });
    tracks.push(track);
    return track;
  }

  function run(initial = false) {
    if (film.open) return;
    if (!built && !reduce.matches) {
      addLeaves(film.querySelector(".leaves"));
      built = true;
    }
    film.showModal();
    document.documentElement.classList.remove("opening");
    skip.focus({ preventScroll: true });
    const playId = ++generation;
    if (initial && reduce.matches) {
      film.classList.add("still");
      film.querySelector(".arrival").classList.add("current-shot");
      timers.add(setTimeout(close, 1200));
      return;
    }
    for (const { video, offset, rate } of clips) {
      video.preload = "auto";
      if (!video.readyState) video.load();
      video.currentTime = offset;
      video.playbackRate = rate;
    }
    if (reduce.matches) {
      // Manual replay shows the two clips without the moving camera.
      film.classList.add("still");
      function showClip(index) {
        if (playId !== generation) return;
        const clip = clips[index];
        if (!clip) return close();
        const scene = film.querySelector(clip.selector);
        scene.classList.add("current-shot");
        clip.video.play().catch(() => {});
        const timer = setTimeout(() => {
          scene.classList.remove("current-shot");
          clip.video.pause();
          timers.delete(timer);
          showClip(index + 1);
        }, clip.length);
        timers.add(timer);
      }
      showClip(0);
      return;
    }
    film.classList.remove("still");
    directCamera(animate);
    for (const [index, { selector, start, duration }] of shots.entries()) {
      animate(selector, dissolve(index), duration, start, "linear");
      if (index === 0)
        animate(
          selector + " .titles",
          [...titleFrames(index), { opacity: 0, transform: "none", offset: 1 }],
          duration,
          start,
          "linear",
        );
    }
    animate(
      ".arrival img",
      [{ transform: "scale(1)" }, { transform: "scale(1.17)" }],
      shots[0].duration,
      0,
      "linear",
    );

    // Both video cues run on the same clock as the image transitions.
    for (const { video, cue, selector, end: stopAt } of clips) {
      const begin = animate(selector, [], cue, 0, "linear");
      begin.onfinish = () => {
        if (playId === generation && film.open) video.play().catch(() => {});
      };
      const end = animate(selector, [], stopAt, 0, "linear");
      end.onfinish = () => {
        if (playId === generation) video.pause();
      };
    }
    // One continuous veil crosses the cuts to carry the eye into each shot.
    animate(".mist", mistFrames(), runtime, 0, "linear");
    animate(
      ".progress",
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      runtime,
      0,
      "linear",
    );
    const fade = animate(
      ".film",
      [{ opacity: 1 }, { opacity: 0 }],
      exitDuration,
      runtime - exitDuration,
      "ease-in",
    );
    fade.onfinish = () => {
      if (playId === generation) close();
    };
  }

  function close() {
    if (!film.open) return;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    generation++;
    for (const { video } of clips) video.pause();
    film.querySelector(".current-shot")?.classList.remove("current-shot");
    film.close();
    for (const track of tracks) track.cancel();
    tracks.length = 0;
  }

  skip.addEventListener("click", close);
  replay.addEventListener("click", () => run());
  film.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  // Trackpad momentum from the previous page should never skip the film.
  // The explicit skip control and Escape remain available at all times.
  reduce.addEventListener("change", close);
  // A new background tab may stay hidden longer than the entire film.
  // Start the clock only once the visitor can actually see the title.
  let waitingForEntry = true;
  function enterWhenVisible() {
    if (!waitingForEntry || document.hidden) return;
    waitingForEntry = false;
    run(true);
  }
  document.addEventListener("visibilitychange", enterWhenVisible);
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    close();
    waitingForEntry = true;
    enterWhenVisible();
  });
  enterWhenVisible();
}
