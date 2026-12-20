import { projects } from "./projects.js";

// Look down the axis of a cylinder lined with the same projects as the room.
// Adjacent strips meet at the tangent of half a turn between panels.
export function passage(section) {
  const motion = matchMedia("(prefers-reduced-motion:reduce)");
  if (motion.matches) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (motion.matches) return;
      const tunnel = document.createElement("div");
      tunnel.className = "passage";
      tunnel.setAttribute("aria-hidden", "true");
      const barrel = document.createElement("div");
      const sides = 14;
      const radius = 39;
      const width = 2 * radius * Math.tan(Math.PI / sides);
      for (let side = 0; side < sides; side++) {
        const strip = document.createElement("div");
        strip.style.width = width + "vmin";
        strip.style.transform =
          "translate(-50%,-50%) rotateZ(" +
          (side * 360) / sides +
          "deg) translateY(-" +
          radius +
          "vmin) rotateX(90deg)";
        for (let row = 0; row < 6; row++) {
          const poster = document.createElement("img");
          const project = projects[(side * 3 + row) % projects.length];
          poster.src = "assets/work/" + project.image + ".webp";
          poster.alt = "";
          strip.append(poster);
        }
        barrel.append(strip);
      }
      tunnel.append(barrel);
      section.querySelector(".room").prepend(tunnel);
      const flight = barrel.animate(
        [
          { transform: "translateZ(-75vmin) rotateZ(-28deg)" },
          { transform: "translateZ(135vmin) rotateZ(6deg)" },
        ],
        { duration: 1320, easing: "cubic-bezier(.26,.44,.52,.95)" },
      );
      const fade = tunnel.animate(
        [{ opacity: 1 }, { opacity: 1, offset: 0.57 }, { opacity: 0 }],
        { duration: 1190, fill: "forwards" },
      );
      function clear() {
        flight.cancel();
        fade.cancel();
        tunnel.remove();
        section.removeEventListener("pointerdown", clear);
        motion.removeEventListener("change", clear);
      }
      fade.onfinish = clear;
      section.addEventListener("pointerdown", clear);
      motion.addEventListener("change", clear);
    },
    { threshold: 0.32 },
  );
  observer.observe(section);
}
