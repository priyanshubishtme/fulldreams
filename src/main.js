import { setupAlbum } from "./album.js";
import { setupFilm } from "./film.js";
import { setupAudio } from "./sound.js";
import { setupWork } from "./work.js";
import { setupStory } from "./story.js";
import { setupInfo } from "./info.js";

setupFilm();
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
setupWork(document.querySelector("#work"));
setupStory(document.querySelector("#story"));
setupInfo();

setupAlbum();
