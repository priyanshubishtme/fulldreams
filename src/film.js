const shots = [
  { selector: ".arrival", start: 0, duration: 3450 },
  { selector: ".auditorium", start: 2940, duration: 4720, cue: 3260 },
  { selector: ".rushes", start: 7140, duration: 3730, cue: 7520 },
];
const runtime = shots.at(-1).start + shots.at(-1).duration;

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
function addFrames(container) {
  const images = [
    "webathon",
    "lab",
    "medals",
    "campus",
    "graphite",
    "hall",
    "team",
    "innovista",
  ];
  for (const name of images) {
    const img = new Image();
    img.src = "assets/events/" + name + ".webp";
    img.alt = "";
    container.append(img);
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
    const element = film.querySelector(selector);
    const track = element.animate(frames, {
      duration,
      delay,
      easing,
      fill: "both",
    });
    tracks.push(track);
    return track;
  }

  function run() {
    if (film.open) return;
    if (!built) {
      addLeaves(film.querySelector(".leaves"));
      addFrames(film.querySelector(".filmstrip"));
      built = true;
    }
    film.showModal();
    skip.focus({ preventScroll: true });
    const playId = ++generation;
    for (const { video } of clips) {
      video.preload = "auto";
      video.load();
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
        }, clip.duration - 500);
        timers.add(timer);
      }
      showClip(0);
      return;
    }
    film.classList.remove("still");
    for (const { selector, start, duration } of shots) {
      animate(
        selector,
        [
          { opacity: start ? 0 : 1 },
          { opacity: 1, offset: 0.14 },
          { opacity: 1, offset: 0.87 },
          { opacity: 0 },
        ],
        duration,
        start,
        "linear",
      );
      animate(
        selector + " .titles",
        [
          { transform: "translateY(36px)", opacity: 0 },
          { transform: "none", opacity: 1, offset: 0.23 },
          { transform: "none", opacity: 1, offset: 0.85 },
          { transform: "translateY(-12px)", opacity: 0 },
        ],
        duration - 400,
        start + 160,
      );
    }
    animate(
      ".arrival img",
      [
        { transform: "scale(1.04)" },
        { transform: "scale(1.12)", offset: 0.77 },
        { transform: "scale(1.52)" },
      ],
      3450,
    );

    animate(
      ".auditorium video",
      [
        { transform: "translate(-50%, -47%) scale(.89)" },
        { transform: "translate(-50%, -50%) scale(1)", offset: 0.36 },
        { transform: "translate(-50%, -50%) scale(1.025)" },
      ],
      shots[1].duration,
      shots[1].start,
    );
    animate(
      ".filmstrip",
      [
        { transform: "translate3d(0,0,-430px) rotateX(7deg)" },
        { transform: "translate3d(0,0,0) rotateX(0deg)", offset: 0.8 },
        { transform: "translate3d(0,0,160px)" },
      ],
      shots[2].duration,
      shots[2].start,
    );
    animate(
      ".rushes video",
      [
        { transform: "translate(-50%,-50%) scale(.62)" },
        { transform: "translate(-50%,-50%) scale(1)", offset: 0.5 },
        { transform: "translate(-50%,-50%) scale(1.12)" },
      ],
      shots[2].duration,
      shots[2].start,
    );
    // Both video cues run on the same clock as the image transitions.
    for (const { video, cue, selector, start, duration } of clips) {
      const begin = animate(selector, [], cue, 0, "linear");
      begin.onfinish = () => {
        if (playId === generation && film.open) video.play().catch(() => {});
      };
      const end = animate(selector, [], start + duration - 100, 0, "linear");
      end.onfinish = () => {
        if (playId === generation) video.pause();
      };
    }
    // One continuous veil crosses the cuts to carry the eye into each shot.
    animate(
      ".mist",
      [
        { transform: "translate(0,0)", opacity: 1 },
        { transform: "translate(8%,38%)", opacity: 0, offset: 0.085 },
        { opacity: 0, offset: 0.245 },
        { transform: "translate(0,0)", opacity: 0.68, offset: 0.295 },
        { transform: "translate(-6%,-42%)", opacity: 0, offset: 0.354 },
        { opacity: 0, offset: 0.61 },
        { transform: "translate(0,0)", opacity: 0.34, offset: 0.68 },
        { transform: "translate(6%,51%)", opacity: 0, offset: 0.724 },
        { opacity: 0, offset: 0.93 },
        { opacity: 0.1, transform: "translate(0,0)" },
      ],
      runtime,
      0,
      "linear",
    );
    animate(
      ".progress",
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      runtime,
      0,
      "linear",
    );
    const fade = animate(
      ".sequence",
      [{ opacity: 1 }, { opacity: 0 }],
      430,
      runtime - 430,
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
    if (!reduce.matches) {
      document.querySelector(".poster").animate(
        [
          { opacity: 0, transform: "translate(-50%,-46%)" },
          { opacity: 1, transform: "translate(-50%,-50%)" },
        ],
        { duration: 460, easing: "ease-out" },
      );
    }
  }

  skip.addEventListener("click", close);
  replay.addEventListener("click", run);
  film.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  film.addEventListener(
    "wheel",
    (event) => {
      if (event.deltaY > 10) close();
    },
    { passive: true },
  );
  let start;
  film.addEventListener(
    "touchstart",
    (event) => (start = event.touches[0]?.clientY),
    { passive: true },
  );
  film.addEventListener("touchend", (event) => {
    if (start - event.changedTouches[0].clientY > 48) close();
  });
  reduce.addEventListener("change", close);
  if (!location.hash && !reduce.matches && window.scrollY === 0) run();
}
