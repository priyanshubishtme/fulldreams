import { setupAudio } from "./sound.js";

setupAudio(document.querySelector(".sound"));

const cover = document.querySelector(".cover");
const pointer = matchMedia(
  "(pointer:fine) and (prefers-reduced-motion:no-preference)",
);

cover.addEventListener("pointermove", (event) => {
  if (!pointer.matches) return;
  const offset = event.clientX / window.innerWidth - 0.5;
  cover.style.setProperty("--shift", offset * 16 + "px");
});
cover.addEventListener("pointerleave", () =>
  cover.style.removeProperty("--shift"),
);
import { setupWork } from "./work.js";
setupWork(document.querySelector("#work"));
import { setupStory } from "./story.js";
setupStory(document.querySelector("#story"));
