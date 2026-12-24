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

for (const project of PROJECTS) {
  const links = el("p", { className: "links" });
  const addLink = (href, text) => {
    const link = el("a", { href, textContent: text });
    link.setAttribute("aria-label", `${text}: ${project.name}`);
    links.append(link);
  };
  if (project.demo) addLink(project.demo, "Open the live version");
  if (project.code) addLink(project.code, "View the code");

  const article = el(
    "article",
    { id: project.id, tabIndex: -1 },
    el("h3", { textContent: project.name }),
    el(
      "div",
      {},
      el("p", { textContent: project.description }),
      el("p", { className: "tech", textContent: `Built with ${project.tech.join(", ")}` }),
      links
    )
  );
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
  }
  cluster.append(grape);
});

// Projects are added after load, so jump to one linked directly in the address.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
