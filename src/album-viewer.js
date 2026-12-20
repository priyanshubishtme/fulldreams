// Keep controls and the caption in place as differently sized photos load.
// A late decode from a previous swipe must never replace the current photo.
export function createAlbumViewer(dialog) {
  const stage = dialog.querySelector(".album-stage");
  const image = stage.querySelector("img");
  const video = stage.querySelector("video");
  const caption = dialog.querySelector("figcaption");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const animations = new Set();
  let request = 0;
  let outgoing;

  function resetMotion() {
    for (const animation of animations) animation.cancel();
    animations.clear();
    outgoing?.remove();
    outgoing = null;
  }

  function play(target, frames, duration) {
    if (reduce.matches) return;
    const animation = target.animate(frames, {
      duration,
      easing: "cubic-bezier(.2,.7,.3,1)",
    });
    animations.add(animation);
    animation.onfinish = () => {
      animations.delete(animation);
      if (target === outgoing) {
        target.remove();
        outgoing = null;
      }
    };
  }

  function transition(target, direction) {
    if (reduce.matches) return;
    const distance = direction * 14;
    if (outgoing) {
      play(
        outgoing,
        [
          { opacity: 1, translate: "0 0" },
          { opacity: 0, translate: -distance + "px 0" },
        ],
        180,
      );
    }
    play(
      target,
      [
        {
          opacity: 0,
          translate: distance + "px 0",
          scale: direction ? 1 : 0.985,
        },
        { opacity: 1, translate: "0 0", scale: 1 },
      ],
      240,
    );
    play(caption, [{ opacity: 0 }, { opacity: 1 }], 200);
  }

  function keepPreviousPhoto() {
    if (reduce.matches || image.hidden || !image.naturalWidth) return;
    outgoing = image.cloneNode(false);
    outgoing.className = "outgoing";
    outgoing.alt = "";
    outgoing.setAttribute("aria-hidden", "true");
    stage.append(outgoing);
  }

  async function show(item, direction) {
    const token = ++request;
    const opening = !dialog.open;
    resetMotion();
    video.pause();
    if (opening) {
      image.hidden = true;
      video.hidden = true;
      caption.textContent = "";
      dialog.showModal();
    }
    stage.setAttribute("aria-busy", "true");

    if (!item.source && !opening) {
      // Keep the previous picture on screen while the next one decodes.
      const pending = new Image();
      pending.src = item.poster;
      try {
        await pending.decode();
      } catch {
        // The visible image still provides alt text if a file is missing.
      }
      if (token !== request || !dialog.open) return;
    }

    if (!opening) keepPreviousPhoto();
    image.hidden = Boolean(item.source);
    video.hidden = !item.source;
    if (item.source) {
      video.poster = item.poster;
      video.src = item.source;
      video.setAttribute("aria-label", item.alt);
      video.play().catch(() => {
        // Users can start playback from the native controls.
      });
    } else {
      image.alt = item.alt;
      image.src = item.poster;
    }
    caption.textContent = item.caption;
    stage.removeAttribute("aria-busy");
    transition(item.source ? video : image, direction);
  }

  // The browser queues "close" after removing the dialog. Stop media on
  // Escape or form submission too, before restoring focus to the print.
  dialog.addEventListener("cancel", () => video.pause());
  dialog.addEventListener("submit", () => video.pause());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    request++;
    video.pause();
    resetMotion();
    stage.removeAttribute("aria-busy");
  });
  reduce.addEventListener("change", resetMotion);
  return { show };
}
