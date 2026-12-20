// Edit in milliseconds. Source positions are relative to the bundled clips,
// not the original event recording. The gallery uses the full-length files.
const campus = {
  selector: ".arrival",
  start: 0,
  duration: 1840,
};

const audience = {
  selector: ".auditorium",
  start: 1460,
  duration: 3220,
  cue: 1600,
  sourceStart: 720,
  sourceEnd: 4200,
};

const handover = {
  selector: ".rushes",
  start: 4300,
  duration: 2700,
  cue: 4450,
  sourceStart: 60,
  sourceEnd: 3340,
};

export const shots = [campus, audience, handover];
export const runtime = handover.start + handover.duration;

// Keep the last frame visible for the end of the dissolve. Both normal
// playback and a reduced-motion replay use exactly the same source ranges.
export function playbackWindow(shot) {
  const end = shot.start + shot.duration - 80;
  const length = end - shot.cue;
  return {
    end,
    length,
    rate: (shot.sourceEnd - shot.sourceStart) / length,
    offset: shot.sourceStart / 1000,
  };
}

// Opacity transitions are derived from the actual overlap, so shortening
// a shot never introduces a blank frame before the next one.
export function dissolve(index) {
  const shot = shots[index];
  const previous = shots[index - 1];
  const next = shots[index + 1];
  const frames = [];
  if (previous) {
    const overlap = previous.start + previous.duration - shot.start;
    frames.push(
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: overlap / shot.duration },
    );
  } else {
    frames.push({ opacity: 1, offset: 0 });
  }

  if (next) {
    frames.push(
      { opacity: 1, offset: (next.start - shot.start) / shot.duration },
      { opacity: 0, offset: 1 },
    );
  } else {
    // The sequence fades as a whole after the award.
    frames.push({ opacity: 1, offset: 1 });
  }
  return frames;
}

export function mistFrames() {
  const frames = [
    { opacity: 0.5, offset: 0, transform: "translateY(0)" },
    { opacity: 0, offset: 220 / runtime, transform: "translateY(24%)" },
  ];
  for (const [i, next] of shots.slice(1).entries()) {
    const previous = shots[i];
    const end = previous.start + previous.duration;
    const center = (next.start + end) / 2;
    frames.push(
      {
        offset: (next.start - 80) / runtime,
        opacity: 0,
        transform: "translateY(-20%)",
      },
      {
        offset: center / runtime,
        opacity: 0.26,
        transform: "translateY(0)",
      },
      {
        offset: (end + 80) / runtime,
        opacity: 0,
        transform: "translateY(20%)",
      },
    );
  }
  return frames;
}
