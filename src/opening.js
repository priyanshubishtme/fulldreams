// The first paint and the first transition are separate. Keep the native
// dialog dismissible while the image loads. Slow or missing artwork must
// not leave a visitor waiting indefinitely.
export function prepareOpening(image, signal, limit = 1200) {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    let frame;
    let settled = false;

    function finish(ready) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (frame !== undefined) cancelAnimationFrame(frame);
      signal.removeEventListener("abort", cancel);
      resolve(ready);
    }

    function cancel() {
      finish(false);
    }

    function paint() {
      if (settled) return;
      // A single rAF runs before paint. The next frame is the first safe
      // point to begin measuring the visible time of the opening title.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => finish(true));
      });
    }

    const timeout = setTimeout(() => finish(true), limit);
    signal.addEventListener("abort", cancel, { once: true });
    if (typeof image.decode === "function") {
      image.decode().then(paint, paint);
    } else {
      paint();
    }
  });
}
