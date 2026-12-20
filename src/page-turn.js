// A sheet bends continuously from the binding to the free edge. Integrate
// short, equal-length tangents instead of stretching the page at its tip.
// Positions are normalized to one page width so both directions share a path.
export const segments = 8;
export const turnDuration = 460;

export function sheetAt(progress) {
  // Ease both ends without stopping at the vertical midpoint.
  // The leading edge rises promptly and loses speed as the sheet lands.
  const phase =
    progress * progress * (3 - 2 * progress) +
    0.82 * progress * progress * (1 - progress) * (1 - progress);
  const lift = Math.sin(Math.PI * phase);
  let x = 0;
  let z = 0;
  const strips = [];
  for (let i = 0; i < segments; i++) {
    const u = (i + 0.5) / segments;
    const angle = phase * Math.PI + (u - 0.5) * 1.04 * lift;
    const dx = Math.cos(angle) / segments;
    const dz = Math.sin(angle) / segments;
    strips.push({
      x: x + dx / 2,
      z: z + dz / 2,
      angle: (angle * 180) / Math.PI,
      shade: lift,
    });
    x += dx;
    z += dz;
  }
  return strips;
}

function decoration(className) {
  const element = document.createElement("div");
  element.className = className;
  element.setAttribute("aria-hidden", "true");
  element.inert = true;
  return element;
}

function pageCopy(source) {
  const copy = source.cloneNode(true);
  for (const image of copy.querySelectorAll("img")) {
    image.loading = "eager";
  }
  return copy;
}

function addStrip(layer, page, index, side, width) {
  const strip = decoration("paper-strip");
  const copy = pageCopy(page);
  // Crop the same spread at each successive horizontal position. The tiny
  // overlap hides fractional-pixel gaps between neighbouring transforms.
  const size = width / segments;
  const center = width + side * (index + 0.5) * size;
  strip.style.width = size + 1 + "px";
  strip.style.marginLeft = -(size + 1) / 2 + "px";
  copy.style.width = width * 2 + "px";
  copy.style.left = (size + 1) / 2 - center + "px";
  const shade = decoration("paper-shade");
  const from = 0.34 - (0.22 * index) / segments;
  const to = 0.34 - (0.22 * (index + 1)) / segments;
  shade.style.background =
    "linear-gradient(" +
    (side > 0 ? "to right" : "to left") +
    ", rgba(32,20,8," +
    from +
    "),rgba(32,20,8," +
    to +
    "))";
  strip.append(copy, shade);
  layer.append(strip);
  return strip;
}

export function turnBook(book, oldPage, newPage, direction) {
  const layer = decoration("turn-layer");
  const still = decoration("leaf " + (direction === 1 ? "left" : "right"));
  still.append(pageCopy(oldPage));
  const shadow = decoration("paper-shadow");
  const width = newPage.getBoundingClientRect().width / 2;
  book.append(still, shadow, layer);
  const samples = Array.from({ length: 31 }, (_, i) => sheetAt(i / 30));
  const options = { duration: turnDuration, fill: "both" };
  const tracks = [];
  const animate = (element, frames) => {
    tracks.push(element.animate(frames, options));
  };

  for (let i = 0; i < segments; i++) {
    for (const reverse of [false, true]) {
      const side = reverse ? -direction : direction;
      const strip = addStrip(
        layer,
        reverse ? newPage : oldPage,
        i,
        side,
        width,
      );
      animate(
        strip.lastElementChild,
        samples.map((sample) => ({ opacity: sample[i].shade })),
      );
      animate(
        strip,
        samples.map((sample) => {
          const { x, z, angle } = sample[i];
          // Both faces occupy the same physical place. CSS backface culling
          // shows the printed side facing the reader at each point.
          const rotation = direction * ((reverse ? 180 : 0) - angle);
          return {
            transform:
              "translate3d(" +
              direction * x * width +
              "px,0," +
              z * width +
              "px) rotateY(" +
              rotation +
              "deg)",
          };
        }),
      );
    }
  }
  // Project the free edge onto the resting paper. Near the spine the
  // shadow diffuses and spreads as the sheet is further from the surface.
  animate(
    shadow,
    samples.map((sheet) => {
      const edge = sheet.at(-1);
      const radians = (edge.angle * Math.PI) / 180;
      const x = edge.x + Math.cos(radians) / (2 * segments);
      const z = edge.z + Math.sin(radians) / (2 * segments);
      return {
        opacity: Math.max(0, Math.min(0.8, z * 1.15)),
        transform:
          "translateX(" +
          direction * x * 50 +
          "%) scaleX(" +
          (0.24 + 0.8 * z) +
          ")",
      };
    }),
  );
  return settle(tracks, [layer, still, shadow]);
}

// The single-page layout has a binding at the left edge. Use the same
// polygon in reverse for a previous-page turn so the paper returns from
// the side it left. Points are percentages of the actual book, not pixels.
export function pageEdge(t) {
  const lift = t === 1 ? 0 : Math.sin(Math.PI * t);
  const base = 100 * (1 - t);
  const points = [];
  for (let i = 0; i <= 10; i++) {
    const y = i / 10;
    const bend = lift * (5 * Math.sin(Math.PI * y) - 7 * y);
    const x = Math.min(100, Math.max(0, base + bend));
    points.push(x + "% " + y * 100 + "%");
  }
  return "polygon(0% 0%, " + points.join(", ") + ", 0% 100%)";
}

export function turnSingle(book, oldPage, direction) {
  const current = book.firstElementChild;
  const old = pageCopy(oldPage);
  old.inert = true;
  old.setAttribute("aria-hidden", "true");
  const forward = direction === 1;
  if (forward) book.append(old);
  else book.prepend(old);
  const moving = forward ? old : current;
  const cast = decoration("paper-cast");
  moving.before(cast);
  const options = {
    duration: 290,
    fill: "both",
    easing: "cubic-bezier(.28,.56,.27,1)",
  };
  const times = Array.from({ length: 17 }, (_, i) =>
    forward ? i / 16 : 1 - i / 16,
  );
  const track = moving.animate(
    times.map((t) => ({
      clipPath: pageEdge(t),
      filter: "brightness(" + (1 - 0.14 * Math.sin(Math.PI * t)) + ")",
    })),
    options,
  );
  const shade = cast.animate(
    times.map((t) => ({
      transform: "translateX(" + (1 - t) * 100 + "%)",
      opacity: Math.sin(Math.PI * t),
    })),
    options,
  );
  return settle([track, shade], [old, cast]);
}

function settle(tracks, elements) {
  let done = false;
  function finish() {
    if (done) return;
    done = true;
    for (const element of elements) element.remove();
    for (const track of tracks) track.cancel();
  }
  const finished = Promise.allSettled(
    tracks.map((track) => track.finished),
  ).then(finish);
  return { finish, finished };
}
