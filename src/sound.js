// A four-bar loop in D major. Each chord leaves space for the notes
// that follow, so turning sound on starts with a distinct, audible attack.
const score = [
  { chord: [50, 57, 61, 66], melody: [74, null, 69, 76, null, 78, null, 73] },
  { chord: [47, 54, 62, 66], melody: [71, null, 74, null, 78, 76, null, null] },
  { chord: [43, 50, 59, 62], melody: [67, null, 71, 74, null, 76, 74, null] },
  { chord: [45, 52, 59, 64], melody: [69, null, 73, 76, null, 71, null, 69] },
];
const stepSeconds = 60 / 78 / 2;

function frequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function voice(context, output, note, when, level, attack, length) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.setValueAtTime(frequency(note), when);
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(level, when + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
  oscillator.connect(gain).connect(output);
  oscillator.start(when);
  oscillator.stop(when + length + 0.01);
}

function playStep(context, mix, step, when) {
  const bar = score[Math.floor(step / 8) % score.length];
  const beat = step % 8;
  if (beat === 0) {
    bar.chord.forEach((key, index) => {
      voice(
        context,
        mix,
        key,
        when + index * 0.046,
        0.094 - index * 0.012,
        0.2,
        5.8,
      );
    });
  }
  const key = bar.melody[beat];
  if (!key) return;
  voice(context, mix, key, when, 0.105, 0.026, 2.35);
  voice(context, mix, key + 12, when, 0.021, 0.012, 0.75);
  voice(context, mix, key, when + stepSeconds * 1.5, 0.023, 0.04, 1.82);
}

// Schedule against the audio clock. A delayed browser timer should never
// cause missed notes to be played all at once when the tab is restored.
export function createScore(context) {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  let next;
  let step = 0;
  let ticker;
  let suspendTimer;

  function schedule() {
    const now = context.currentTime;
    if (next < now) next = now + 0.02;
    while (next < now + 0.35) {
      playStep(context, master, step, next);
      next += stepSeconds;
      step = (step + 1) % (score.length * 8);
    }
  }
  function fade(target) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target, now, 0.043);
  }
  function start() {
    clearTimeout(suspendTimer);
    if (ticker !== undefined) return;
    next = context.currentTime + 0.025;
    step = 0;
    fade(0.78);
    schedule();
    ticker = setInterval(schedule, 115);
  }
  function pause() {
    clearInterval(ticker);
    ticker = undefined;
    fade(0);
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => {
      if (context.state === "running") context.suspend().catch(() => {});
    }, 360);
  }
  return { start, pause };
}

export function setupAudio(buttons) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    for (const button of buttons) button.hidden = true;
    return;
  }
  let context;
  let music;
  let enabled = false;
  let revision = 0;
  function display(text) {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(enabled));
      button.querySelector(".sound-label").textContent = text;
    }
  }
  async function sync() {
    const request = ++revision;
    if (!enabled || document.hidden) {
      music?.pause();
      display(enabled ? "Sound on" : "Sound off");
      return;
    }
    try {
      if (!context || context.state === "closed") {
        context = new Audio();
        music = createScore(context);
      }
      if (context.state !== "running") await context.resume();
      if (request !== revision) return;
      if (context.state !== "running") throw new Error("Playback unavailable");
      music.start();
      display("Sound on");
    } catch {
      if (request !== revision) return;
      enabled = false;
      music?.pause();
      display("Retry sound");
    }
  }
  for (const button of buttons) {
    button.addEventListener("click", () => {
      enabled = !enabled;
      sync();
    });
  }
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => music?.pause());
  window.addEventListener("pageshow", () => {
    if (enabled) sync();
  });
}
