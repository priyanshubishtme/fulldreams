import { arrows } from "./controls.js";

const moments = [
  [
    "campus",
    "The view from the court",
    "Graphic Era Hill University",
    "The campus seen across the basketball court",
  ],
  [
    "webathon",
    "Web-a-thon 2.0",
    "Haldwani · 1 October 2024",
    "Four students working side by side in the computer lab",
  ],
  [
    "medals",
    "CodeCraft",
    "Bhimtal · 21 April 2025",
    "Two competitors holding medals in front of the event banner",
  ],
  [
    "build",
    "Build For GEHU",
    "Bhimtal · 22–23 April 2025",
    "Teams gathered around laptops in a classroom",
  ],
  [
    "night",
    "After dark",
    "Hack the Spring · Bhimtal",
    "The university lit up at night",
  ],
  [
    "graphite",
    "Zen Coders",
    "Graphite ’26",
    "Two teammates outside the campus building",
  ],
  [
    "lab",
    "A 24-hour hackathon",
    "Graphite ’26",
    "Competitors at tables under the event decorations",
  ],
  [
    "prakuti",
    "A break outside",
    "Prayukti 2.0",
    "A group of students sitting outside",
  ],
  [
    "team",
    "With the team",
    "Innovista 2026",
    "Students gathered on the lawn holding a prize cheque",
  ],
  [
    "innovista",
    "₹2,500 consolation prize",
    "Innovista 2026",
    "Priyanshu holding his Innovista cheque",
  ],
  [
    "presentation",
    "Receiving the award · Play film",
    "Innovista 2026 · Tech Geeks and Balaji Panorama",
    "Award presentation at Innovista",
  ],
  [
    "stage",
    "On stage · Play film",
    "Innovista 2026 · Tech Geeks and Balaji Panorama",
    "Innovista awards presentation",
  ],
];

export function setupAlbum() {
  const album = document.querySelector("#photos");
  const prints = album.querySelector(".prints");
  const dialog = album.querySelector("dialog");
  const image = dialog.querySelector("img");
  const video = dialog.querySelector("video");
  const caption = dialog.querySelector("figcaption");
  let index = 0;
  const update = arrows(dialog, "photo", (direction) => {
    open((index + direction + moments.length) % moments.length);
  });
  function open(next) {
    index = next;
    const [name, title, where, alt] = moments[index];
    const film = name === "stage" || name === "presentation";
    image.hidden = film;
    video.hidden = !film;
    video.pause();
    if (!dialog.open) dialog.showModal();
    if (film) {
      video.src =
        name === "stage"
          ? "assets/events/innovista.mp4"
          : "assets/events/presentation.mp4";
      video.poster = "assets/events/" + name + ".webp";
      video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      image.src = "assets/events/" + name + ".webp";
      image.alt = alt;
    }
    caption.textContent = title.replace(" · Play film", "") + " · " + where;
    update(index, moments.length);
  }
  dialog.addEventListener("close", () => video.pause());
  moments.forEach(([name, title, where, alt], i) => {
    const button = document.createElement("button");
    const photo = document.createElement("img");
    const label = document.createElement("span");
    photo.src = "assets/events/" + name + ".webp";
    photo.alt = alt;
    photo.loading = "lazy";
    label.textContent = title;
    button.append(photo, label);
    button.setAttribute("aria-label", title + " · " + where);
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => open(i));
    prints.append(button);
  });
}
