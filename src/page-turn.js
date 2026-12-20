// A sheet bends continuously from the binding to the free edge. Integrate
// short, equal-length tangents instead of stretching the page at its tip.
// Positions are normalized to one page width so both directions share a path.
export const segments = 8;
export const turnDuration = 460;

export function sheetAt(progress) {
  // Ease both ends without stopping at the vertical midpoint.
  const phase = progress * progress * (3 - 2 * progress);
  const lift = Math.sin(Math.PI * phase);
  let x = 0;
  let z = 0;
  const strips = [];
  for (let i = 0; i < segments; i++) {
    const u = (i + 0.5) / segments;
    const angle = phase * Math.PI + (u - 0.5) * 0.88 * lift;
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
  const samples = Array.from({ length: 25 }, (_, i) => sheetAt(i / 24));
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
  animate(shadow, [
    { opacity: 0, transform: "translateX(" + direction * 35 + "%)" },
    { opacity: 0.65, transform: "translateX(0)", offset: 0.5 },
    { opacity: 0, transform: "translateX(" + -direction * 35 + "%)" },
  ]);
  return settle(tracks, [layer, still, shadow]);
}

// Single-column layouts show just one page, with no centre fold. Reveal
// the next page from the edge the reader swiped toward.
export function turnSingle(book, oldPage, direction) {
  const old = pageCopy(oldPage);
  old.inert = true;
  old.setAttribute("aria-hidden", "true");
  book.append(old);
  const edge = direction === 1 ? "right" : "left";
  const track = old.animate(
    [
      { opacity: 1, transform: "none" },
      {
        opacity: 0,
        transform:
          "translateX(" +
          -direction * 16 +
          "px) rotateY(" +
          direction * 5 +
          "deg)",
      },
    ],
    { duration: 260, easing: "cubic-bezier(.23,.65,.35,1)", fill: "both" },
  );
  old.style.transformOrigin = edge + " center";
  return settle([track], [old]);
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
