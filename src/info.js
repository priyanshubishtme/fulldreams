import { revealOnce } from "./controls.js";

function enableCopy(element) {
  const address = element.querySelector("a");
  const button = element.querySelector("button");
  const status = element.querySelector('[role="status"]');
  let reset;
  button.addEventListener("click", async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      status.textContent = "Email copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Address selected. Copy to save it.";
    }
    reset = setTimeout(() => (status.textContent = ""), 3500);
  });
}

// The two stories remain readable in document order without JavaScript.
// Only expose tab semantics once the keyboard controls are ready.
function setupExamples(root) {
  const list = root.querySelector(".practice-tabs");
  const tabs = [...list.querySelectorAll("button")];
  const stories = tabs.map((tab) =>
    document.getElementById(tab.getAttribute("aria-controls")),
  );

  function select(index) {
    tabs.forEach((tab, i) => {
      const active = index === i;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      stories[i].hidden = !active;
    });
  }

  tabs.forEach((tab, index) => {
    const story = stories[index];
    story.setAttribute("role", "tabpanel");
    story.setAttribute("aria-labelledby", tab.id);
    story.tabIndex = 0;
    tab.addEventListener("click", () => select(index));
    tab.addEventListener("keydown", (event) => {
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const next = destinations[event.key];
      select(next);
      tabs[next].focus({ preventScroll: true });
    });
  });
  select(0);
  list.hidden = false;
}

export function setupInfo() {
  setupExamples(document.querySelector(".practice"));
  revealOnce(document.querySelector(".studio"));
  enableCopy(document.querySelector(".email"));
}
