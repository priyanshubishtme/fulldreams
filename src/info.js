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

export function setupInfo() {
  revealOnce(document.querySelector(".studio"));
  enableCopy(document.querySelector(".email"));
}
