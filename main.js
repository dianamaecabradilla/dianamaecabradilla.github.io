// Draws the project list from projects.js.
const list = document.getElementById("project-list");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");

// The satin bow tied on top of each PC, drawn once in index.html.
function topBow() {
  const bow = el("div", { className: "top-bow", innerHTML: '<svg class="bow"><use href="#bow-satin"/></svg>' });
  bow.setAttribute("aria-hidden", "true");
  return bow;
}

// A PC that switches on when it scrolls into view and runs the project on its screen.
// The project previews itself, and responds to the mouse, touch and keyboard at any time.
function makePc(project) {
  const screen = el("div", { className: "screen" });
  const power = el("button", { type: "button", className: "power" });
  power.setAttribute("aria-label", `${project.name} screen`);
  const pc = el(
    "div",
    { className: "pc" },
    el("div", { className: "monitor" }, topBow(), screen, power),
    el("div", { className: "stand" })
  );
  if (project.note) pc.append(el("p", { className: "note", textContent: project.note }));

  let frame = null;
  let visible = false;
  let switchedOff = false;

  const tell = (message) => frame?.contentWindow?.postMessage(message, "*");
  const sync = () => tell(visible && !calm.matches ? "preview" : "rest");

  // Small screens get a wider page, scaled down, so the project keeps its layout.
  function fit() {
    if (!frame) return;
    const { clientWidth: width, clientHeight: height } = screen;
    const scale = width / Math.max(width, Math.min(860, width * (width < 480 ? 1.45 : 1.6)));
    frame.style.width = `${width / scale}px`;
    frame.style.height = `${height / scale}px`;
    frame.style.transform = `scale(${scale})`;
  }

  function setPower(on) {
    power.setAttribute("aria-pressed", on);
    if (on === Boolean(frame)) return;
    if (on) {
      frame = el("iframe", { src: project.demo, title: `${project.name} demo` });
      frame.addEventListener("load", () => {
        pc.classList.add("on");
        sync();
      });
      screen.append(frame);
      fit();
    } else {
      pc.classList.remove("on");
      screen.replaceChildren();
      frame = null;
    }
  }

  power.addEventListener("click", () => {
    switchedOff = Boolean(frame);
    setPower(!frame);
  });
  new ResizeObserver(fit).observe(screen);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !switchedOff) setPower(true);
      sync();
    },
    { threshold: 0.35 }
  ).observe(screen);

  setPower(false);
  return pc;
}

// A short how-to: one small picture and one line per step.
function makeSteps(steps) {
  const items = steps.map(([picture, text]) => {
    const icon = el("span", { className: "step-icon", innerHTML: `<svg><use href="#step-${picture}"/></svg>` });
    icon.setAttribute("aria-hidden", "true");
    return el("li", {}, icon, text);
  });
  return el("ol", { className: "steps" }, ...items);
}

for (const project of PROJECTS) {
  const article = el(
    "article",
    { id: project.id, tabIndex: -1 },
    el(
      "div",
      { className: "details" },
      el("h3", { textContent: project.name }),
      project.steps ? makeSteps(project.steps) : el("p", { textContent: project.description })
    )
  );
  if (project.demo) {
    const link = el("a", { href: project.demo, textContent: "Open full size" });
    link.setAttribute("aria-label", `Open full size: ${project.name}`);
    article.firstChild.append(el("p", { className: "links" }, link));
    article.append(makePc(project));
  }
  list.append(article);
}

// Projects are added after load, so jump to one linked directly in the address.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
