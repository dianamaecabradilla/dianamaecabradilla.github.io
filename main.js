// Draws the project list and the grape cluster from projects.js.
const list = document.getElementById("project-list");
const cluster = document.getElementById("cluster");
const caption = document.getElementById("caption");
const defaultCaption = caption.textContent;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");

// A PC that switches on when it scrolls into view and runs the project on its screen.
// It plays a preview until the visitor clicks the screen, then hands over control.
function makePc(project) {
  const screen = el("div", { className: "screen" });
  const useButton = el("button", { type: "button", className: "use" }, el("span", { textContent: project.use || "Try it" }));
  const power = el("button", { type: "button", className: "power" });
  power.setAttribute("aria-label", `${project.name} screen`);
  const keyboard = svg("svg", { class: "keyboard", viewBox: "0 0 300 34", "aria-hidden": "true" });
  keyboard.append(
    svg("path", { class: "case", d: "M22 1H278L299 27Q300 33 294 33H6Q0 33 1 27Z" }),
    svg("path", { class: "keys", d: "M27 9H273M22 17H278M17 25H70M84 25H216M230 25H283" })
  );
  const pc = el(
    "div",
    { className: "pc" },
    el("div", { className: "monitor" }, screen, power),
    el("div", { className: "stand" }),
    keyboard
  );
  if (project.note) pc.append(el("p", { className: "note", textContent: project.note }));

  let frame = null;
  let visible = false;
  let inUse = false;
  let switchedOff = false;

  const tell = (message) => frame?.contentWindow?.postMessage(message, "*");
  const sync = () => tell(inUse ? "use" : visible && !calm.matches ? "preview" : "rest");

  // Small screens get a wider page, scaled down, so the project keeps its layout.
  function fit() {
    if (!frame) return;
    const { clientWidth: width, clientHeight: height } = screen;
    const scale = width / Math.max(width, Math.min(860, width * (width < 480 ? 1.45 : 1.6)));
    frame.style.width = `${width / scale}px`;
    frame.style.height = `${height / scale}px`;
    frame.style.transform = `scale(${scale})`;
  }

  function release() {
    if (!inUse) return;
    inUse = false;
    pc.classList.remove("in-use");
    frame.inert = true;
    sync();
  }

  function setPower(on) {
    power.setAttribute("aria-pressed", on);
    if (on === Boolean(frame)) return;
    if (on) {
      frame = el("iframe", { src: project.demo, title: `${project.name} demo`, inert: true });
      frame.addEventListener("load", () => {
        pc.classList.add("on");
        sync();
      });
      screen.append(frame, useButton);
      fit();
    } else {
      release();
      pc.classList.remove("on");
      screen.replaceChildren();
      frame = null;
    }
  }

  power.addEventListener("click", () => {
    switchedOff = Boolean(frame);
    setPower(!frame);
  });
  useButton.addEventListener("click", () => {
    inUse = true;
    pc.classList.add("in-use");
    frame.inert = false;
    frame.focus();
    sync();
  });
  // Clicking or tabbing elsewhere hands the mouse wheel and keyboard back to the page.
  document.addEventListener("pointerdown", (event) => screen.contains(event.target) || release());
  document.addEventListener("focusin", (event) => screen.contains(event.target) || release());

  new ResizeObserver(fit).observe(screen);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !switchedOff) setPower(true);
      if (!visible) release();
      sync();
    },
    { threshold: 0.35 }
  ).observe(screen);

  setPower(false);
  return pc;
}

for (const project of PROJECTS) {
  const links = el("p", { className: "links" });
  const addLink = (href, text) => {
    const link = el("a", { href, textContent: text });
    link.setAttribute("aria-label", `${text}: ${project.name}`);
    links.append(link);
  };
  if (project.demo) addLink(project.demo, "Open full size");
  if (project.code) addLink(project.code, "View the code");

  const article = el(
    "article",
    { id: project.id, tabIndex: -1 },
    el(
      "div",
      { className: "details" },
      el("h3", { textContent: project.name }),
      el("p", { textContent: project.description }),
      el("p", { className: "tech", textContent: `Built with ${project.tech.join(", ")}` }),
      links
    )
  );
  if (project.demo) article.append(makePc(project));
  list.append(article);
}

// Grape positions, top row to bottom.
const R = 38;
const grapes = [];
[4, 5, 4, 3, 2, 1].forEach((count, row) => {
  for (let i = 0; i < count; i++) {
    grapes.push({ x: 200 + (i - (count - 1) / 2) * 73, y: 115 + row * 62 });
  }
});
// The order in which grapes ripen, spread across the bunch.
const order = [6, 14, 2, 11, 8, 17, 4, 12, 0, 10, 16, 3, 9, 18, 5, 13, 7, 1, 15];

cluster.append(
  svg("path", { class: "stem", d: "M200 95 C200 60 208 38 236 14" }),
  svg("path", { class: "leaf", d: "M206 58 C160 66 112 52 92 12 C140 -2 190 12 206 58 Z" }),
  svg("path", { class: "vein", d: "M206 58 C176 44 146 30 116 22" })
);

grapes.forEach(({ x, y }, index) => {
  const turn = order.indexOf(index);
  const project = PROJECTS[turn];
  const grape = project ? svg("a", { href: `#${project.id}`, "aria-label": project.name }) : svg("g");
  grape.setAttribute("class", project ? "grape ripe" : "grape");
  grape.style.setProperty("--turn", turn);
  grape.append(
    svg("circle", { cx: x, cy: y, r: R }),
    svg("path", { class: "shine", d: `M${x - 22} ${y - 6} A24 24 0 0 1 ${x - 5} ${y - 23}` })
  );
  if (project) {
    const show = () => (caption.textContent = project.name);
    const reset = () => (caption.textContent = defaultCaption);
    grape.addEventListener("pointerenter", show);
    grape.addEventListener("pointerleave", reset);
    grape.addEventListener("focus", show);
    grape.addEventListener("blur", reset);
  } else {
    grape.addEventListener("pointerenter", () => (caption.textContent = "Still ripening."));
    grape.addEventListener("pointerleave", () => (caption.textContent = defaultCaption));
  }
  // Grapes squash when pressed or brushed past.
  const wobble = () => {
    if (calm.matches) return;
    grape.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.09, 0.92)" }, { transform: "scale(0.96, 1.05)" }, { transform: "scale(1)" }],
      { duration: 420, easing: "ease-out" }
    );
  };
  grape.addEventListener("pointerenter", wobble);
  grape.addEventListener("pointerdown", wobble);
  cluster.append(grape);
});

// Projects are added after load, so jump to one linked directly in the address.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
