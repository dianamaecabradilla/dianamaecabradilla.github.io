// Request explorer for the in-browser copy of the API. {name=value} marks an editable part of a path.
const ROUTES = [
  ["GET", "/foods", "All foods"],
  ["GET", "/foods/{id=1}", "Food by ID"],
  ["GET", "/foods/search/{name=adobo}", "Search foods"],
  ["GET", "/foods/random", "Random food"],
  ["GET", "/categories", "Categories"],
  ["GET", "/categories/counts", "Foods per category"],
  ["GET", "/categories/{id=6}/foods", "Foods in a category"],
  ["GET", "/origins", "Origins"],
  ["GET", "/origins/{id=2}/foods", "Foods from an origin"],
  ["GET", "/ingredients", "Ingredients"],
  ["GET", "/ingredients/{id=17}/foods", "Foods with an ingredient"],
  ["POST", "/foods", "Add a food"],
];
const SAMPLE = {
  food_name: "Ginataang Manok",
  category_id: 4,
  origin_id: 4,
  instructions: "Saute garlic, onion, and ginger. Add chicken and coconut milk, then simmer until tender.",
  ingredient_ids: [13, 17, 26, 27, 40],
};

const $ = (id) => document.getElementById(id);
const buttons = [];
let current = 0;

function select(index) {
  current = index;
  const [method, path] = ROUTES[index];
  buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  $("method").textContent = method;
  $("body-field").hidden = method !== "POST";
  $("path").replaceChildren(
    ...`/api${path}`.split(/(\{.*?\})/).map((part) => {
      const field = part.match(/^\{(.*)=(.*)\}$/);
      if (!field) return part;
      return Object.assign(document.createElement("input"), { value: field[2], ariaLabel: field[1], required: true, spellcheck: false });
    })
  );
}

function highlight(json) {
  const output = $("output");
  output.replaceChildren();
  for (const part of json.split(/("(?:\\.|[^"\\])*"(?:\s*:)?|\b\d+\b)/)) {
    const type = /^"/.test(part) ? (part.endsWith(":") ? "key" : "string") : /^\d/.test(part) ? "number" : "";
    output.append(type ? Object.assign(document.createElement("span"), { className: type, textContent: part }) : part);
  }
  output.scrollTop = 0;
}

function send() {
  const [method] = ROUTES[current];
  const path = [...$("path").childNodes]
    .map((node) => (node.nodeName === "INPUT" ? encodeURIComponent(node.value) : node.textContent))
    .join("")
    .replace("/api", "");
  const { status, data } = CookbookApi.request(method, path, $("token").value.trim(), $("body").value);
  const names = { 200: "OK", 201: "Created", 400: "Bad Request", 401: "Unauthorized", 404: "Not Found", 500: "Server Error" };
  $("status").textContent = `${status} ${names[status]}${Array.isArray(data) ? `, ${data.length} result${data.length === 1 ? "" : "s"}` : ""}`;
  $("status").dataset.ok = status < 400;
  highlight(JSON.stringify(data, null, 2));
}

ROUTES.forEach(([method, , label], index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.append(Object.assign(document.createElement("b"), { textContent: method }), label);
  button.addEventListener("click", () => {
    select(index);
    if (method === "GET") send(); // adding a dish waits for Send
    else {
      $("status").textContent = "Edit the request body, then press Send.";
      delete $("status").dataset.ok;
      $("output").replaceChildren();
    }
  });
  buttons.push(button);
  $("routes").append(button);
});

$("token").value = CookbookApi.TOKEN;
$("body").value = JSON.stringify(SAMPLE, null, 2);
$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  send();
});
select(1);
send();

// On the portfolio, step through a few endpoints until the visitor takes over.
if (window.parent !== window) {
  const tour = [2, 5, 8, 3, 1];
  let step = 0;
  let timer = null;
  let used = false;
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    clearInterval(timer);
    if (event.data === "use") used = true;
    if (event.data === "preview" && !used) {
      timer = setInterval(() => {
        select(tour[step++ % tour.length]);
        send();
      }, 2600);
    }
  });
}
