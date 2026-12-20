// Deterministic scenery so the two faces of a turning page always line up.
function randomSequence(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function trees(random, ground, color, count) {
  let result = "";
  for (let i = 0; i < count; i++) {
    const x = random() * 1000;
    const y = ground(x) + 6;
    const height = (30 + random() * 104) * (x < 150 || x > 870 ? 1 : 0.43);
    result +=
      '<use href="#pine" x="' +
      x +
      '" y="' +
      y +
      '" style="transform-origin:' +
      x +
      "px " +
      y +
      "px;transform:scale(" +
      height / 100 +
      ')" fill="' +
      color +
      '"/>';
  }
  return result;
}

function ridge(random, layer, color) {
  const phase = random() * 6;
  const altitude = 310 + layer * 65;
  const ground = (x) =>
    altitude + Math.sin(x / 123 + phase) * 30 + Math.sin(x / 78) * 10;
  let path = "M0 620";
  for (let x = 0; x <= 1000; x += 5) {
    path +=
      "L" +
      x +
      " " +
      (ground(x) - random() * (layer === 0 ? 13 : 2)).toFixed(1);
  }
  const canopy = layer === 3 ? trees(random, ground, color, 63) : "";
  return '<path d="' + path + ' V620Z" fill="' + color + '"/>' + canopy;
}

function sky(random, night) {
  let details = "";
  if (night) {
    for (let i = 0; i < 170; i++) {
      details +=
        '<circle cx="' +
        random() * 1000 +
        '" cy="' +
        random() * 330 +
        '" r="' +
        (random() * 1.3 + 0.3) +
        '" fill="white" opacity="' +
        random() +
        '"/>';
    }
  } else {
    for (let i = 0; i < 12; i++) {
      details +=
        '<ellipse cx="' +
        random() * 1000 +
        '" cy="' +
        (random() * 196 + 48) +
        '" rx="' +
        (40 + random() * 110) +
        '" ry="' +
        random() * 6 +
        '" opacity=".2" fill="white"/>';
    }
    for (let i = 0; i < 6; i++) {
      details +=
        '<path d="M-10 0Q-3 -2 0 4Q4 -2 10 0" stroke="#183b41" fill="none" stroke-width="1.6" transform="translate(' +
        (260 + random() * 155) +
        " " +
        (128 + random() * 76) +
        ')"/>';
    }
  }
  return details;
}

export function landscape(chapter, index) {
  const random = randomSequence(125 + index * 171);
  const [top, horizon, ...layers] = chapter.palette;
  const [x, y] = chapter.sun;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" preserveAspectRatio="none">
 <defs>
 <linearGradient id="sky" x2="0" y2="1">
 <stop stop-color="${top}"/>
 <stop offset=".62" stop-color="${horizon}"/>
 </linearGradient>
 <radialGradient id="glow">
 <stop stop-color="#fff5bc" stop-opacity=".48"/>
 <stop offset="1" stop-color="#fff5bc" stop-opacity="0"/>
 </radialGradient>
 <path id="pine" d="M0 -100L-12 -62L-7 -65L-19 -37L-12 -41L-24 -9L-3 -13V6H3V-13L24 -9L12 -41L19 -37L7 -65L12 -62Z"/>
 </defs>
 <rect width="1000" height="600" fill="url(#sky)"/>
 ${sky(random, chapter.night)}
 <circle cx="${x}" cy="${y}" r="185" fill="url(#glow)"/>
 <circle cx="${x}" cy="${y}" r="47" fill="#fff5d0"/>
 ${layers.map((color, layer) => ridge(random, layer, color)).join("")}
 </svg>`;
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}
