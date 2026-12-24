// Draws the project list from projects.js and runs the app-to-API demo at the top of the page.
const list = document.getElementById("project-list");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");

// A PC that switches on when it scrolls into view and runs the project on its screen.
// The project previews itself, and responds to the mouse, touch and keyboard at any time.
function makePc(project) {
  const screen = el("div", { className: "screen" });
  const power = el("button", { type: "button", className: "power" });
  power.setAttribute("aria-label", `${project.name} screen`);
  const pc = el(
    "div",
    { className: "pc" },
    el("div", { className: "monitor" }, screen, power),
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

for (const project of PROJECTS) {
  const links = el("p", { className: "links" });
  const addLink = (href, text) => {
    const link = el("a", { href, textContent: text });
    link.setAttribute("aria-label", `${text}: ${project.name}`);
    links.append(link);
  };
  if (project.demo) addLink(project.demo, "Open full size");
  if (project.code) addLink(project.code, "View code");

  const article = el(
    "article",
    { id: project.id, tabIndex: -1 },
    el(
      "div",
      { className: "details" },
      el("h3", { textContent: project.name }),
      el("p", { textContent: project.description }),
      el("p", { className: "tech", textContent: project.tech.join(", ") }),
      links
    )
  );
  if (project.demo) article.append(makePc(project));
  list.append(article);
}

// Picking a dish sends a request down the wire to the API, and its reply comes back up as a recipe.
{
  const $ = (id) => document.getElementById(id);
  const DISHES = [[1, "Adobo"], [2, "Sinigang"], [5, "Bicol Express"], [15, "Halo-Halo"]];
  let latest = 0;

  const travel = (from, to) =>
    calm.matches
      ? Promise.resolve()
      : $("signal").animate(
          [{ top: from, opacity: 1 }, { top: to, opacity: 1 }],
          { duration: 450, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }
        ).finished;

  async function order(id) {
    const turn = ++latest;
    for (const button of $("dishes").children) button.setAttribute("aria-pressed", button.value === String(id));
    $("request").textContent = `GET /api/foods/${id}`;
    $("code").textContent = "";
    $("reply").textContent = "";
    await travel("0%", "100%");
    if (turn !== latest) return; // another dish was picked meanwhile

    const { status, data } = CookbookApi.request("GET", `/foods/${id}`, CookbookApi.TOKEN);
    $("code").textContent = `${status} OK`;
    $("reply").textContent = JSON.stringify(data, null, 2);
    $("reply").scrollTop = 0;
    await travel("100%", "0%");
    if (turn !== latest) return;

    $("recipe").replaceChildren(
      el("h3", { textContent: data.food_name }),
      el("p", { className: "origin", textContent: `${data.category_name}, ${data.origin_name}` }),
      el("p", { textContent: data.instructions })
    );
  }

  for (const [id, name] of DISHES) {
    const button = el("button", { type: "button", value: id, textContent: name });
    button.addEventListener("click", () => order(id));
    $("dishes").append(button);
  }
  order(1);
}

// Projects are added after load, so jump to one linked directly in the address.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
