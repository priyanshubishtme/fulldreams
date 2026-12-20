// Edit in milliseconds. Source positions are relative to the bundled clips,
// not the original event recording. The gallery uses the full-length files.
const campus = {
  selector: ".arrival",
  start: 0,
  duration: 2100,
};

// Start each clip during its dissolve. Derive the end from the source
// range so shortening a cut can never speed up a speaker or gesture.
function eventShot(selector, start, cue, sourceStart, sourceEnd) {
  const length = sourceEnd - sourceStart;
  return {
    selector,
    start,
    cue,
    sourceStart,
    sourceEnd,
    duration: cue - start + length + 80,
  };
}

const audience = eventShot(".auditorium", 1720, 1840, 600, 4080);
const handover = eventShot(".rushes", 5020, 5130, 180, 3200);

export const shots = [campus, audience, handover];
export const runtime = handover.start + handover.duration;
export const exitDuration = 380;

export function playbackWindow(shot) {
  const length = shot.sourceEnd - shot.sourceStart;
  return {
    end: shot.cue + length,
    length,
    rate: 1,
    offset: shot.sourceStart / 1000,
  };
}

// Incoming shots are painted above their predecessors. Keep the outgoing
// frame opaque until covered, otherwise the dark dialog flashes at the cut.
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
    frames.push({ opacity: 1, offset: 1 - 1 / shot.duration });
  }
  frames.push({ opacity: next ? 0 : 1, offset: 1 });
  return frames;
}

export function titleFrames(index) {
  const shot = shots[index];
  const previous = shots[index - 1];
  const next = shots[index + 1];
  const enter = previous ? previous.start + previous.duration - shot.start : 0;
  const leave = next ? next.start - shot.start : shot.duration - exitDuration;
  return [
    {
      opacity: 0,
      transform: "translateY(8px)",
      offset: (enter * 0.45) / shot.duration,
    },
    { opacity: 1, transform: "none", offset: (enter + 280) / shot.duration },
    { opacity: 1, transform: "none", offset: leave / shot.duration },
    { opacity: 0, transform: "none", offset: (leave + 220) / shot.duration },
  ];
}

export function mistFrames() {
  const frames = [
    { opacity: 0.24, offset: 0, transform: "translateY(0)" },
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
        opacity: 0.09,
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
