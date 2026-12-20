// A slow, locally synthesized chord. Audio starts only on a deliberate tap.
function createPad() {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  const pitches = [110, 164.81, 220, 277.18, 329.63, 493.88];
  pitches.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const drift = context.createOscillator();
    const depth = context.createGain();
    gain.gain.value = 0.09 / (index + 1);
    drift.frequency.value = 0.05 + index * 0.013;
    depth.gain.value = gain.gain.value * 0.85;
    drift.connect(depth).connect(gain.gain);
    oscillator.frequency.value = frequency;
    oscillator.connect(gain).connect(master);
    oscillator.start();
    drift.start();
  });
  return { context, master };
}

export function setupAudio(button) {
  if (!window.AudioContext) {
    button.hidden = true;
    return;
  }
  let pad;
  let enabled = false;
  let timer;
  function update() {
    const { context, master } = pad;
    const audible = enabled && !document.hidden;
    clearTimeout(timer);
    if (audible) context.resume();
    master.gain.setTargetAtTime(audible ? 0.55 : 0, context.currentTime, 0.12);
    if (!audible) timer = setTimeout(() => context.suspend(), 750);
    button.setAttribute("aria-pressed", String(enabled));
    button.lastChild.textContent = enabled ? "Sound on" : "Sound off";
  }
  button.addEventListener("click", () => {
    pad ??= createPad();
    enabled = !enabled;
    update();
  });
  document.addEventListener("visibilitychange", () => {
    if (pad) update();
  });
}
