import { setupNavigation } from "./navigation.js";
import { setupAlbum } from "./album.js";
import { setupFilm } from "./film.js";
import { setupAudio } from "./sound.js";
import { setupWork } from "./work.js";
import { setupStory } from "./story.js";
import { setupInfo } from "./info.js";
import { setupPortrait } from "./portrait.js";

setupFilm();
setupNavigation();
setupAudio(document.querySelectorAll(".sound"));

setupPortrait();
setupWork(document.querySelector("#work"));
setupStory(document.querySelector("#story"));
setupInfo();

setupAlbum();
