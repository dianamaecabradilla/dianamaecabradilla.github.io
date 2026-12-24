// Runs a short tour of a demo while it sits on a portfolio PC. The demo works normally the whole time:
// the tour waits while the mouse is over it, and ends for good once the visitor clicks, taps or types.
// Until then the mouse wheel and swipes keep scrolling the portfolio (see .previewing in each stylesheet).
function startTour(steps, delay) {
  if (window.parent === window) return;
  const root = document.documentElement;
  let step = 0;
  let playing = false;
  let hovered = false;
  let used = false;

  root.classList.add("previewing");
  setInterval(() => {
    if (playing && !hovered && !used) steps[step++ % steps.length]();
  }, delay);

  window.addEventListener("message", (event) => {
    if (event.source === window.parent) playing = event.data === "preview";
  });
  root.addEventListener("pointerenter", (event) => (hovered = event.pointerType === "mouse"));
  root.addEventListener("pointerleave", () => (hovered = false));

  const takeOver = () => {
    used = true;
    root.classList.remove("previewing");
  };
  // A touch may be the start of a page swipe, so it only counts once it becomes a tap
  window.addEventListener("pointerdown", (event) => event.pointerType === "mouse" && takeOver(), true);
  window.addEventListener("click", (event) => event.isTrusted && takeOver(), true);
  window.addEventListener("focusin", takeOver);
  window.addEventListener("blur", () => root.classList.add("previewing"));
}
