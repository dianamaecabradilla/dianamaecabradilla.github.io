// Portfolio demo only: answers the app's requests in the browser, and tours the app while it is previewed.
const realFetch = window.fetch.bind(window);
window.fetch = async (url, options = {}) => {
  if (!String(url).startsWith(CookbookApi.BASE + "/")) return realFetch(url, options);
  await new Promise((resolve) => setTimeout(resolve, 200));
  const token = (options.headers?.Authorization ?? "").replace(/^Bearer /, "");
  const { status, data } = CookbookApi.request(options.method ?? "GET", url.slice(CookbookApi.BASE.length), token, options.body);
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
};

if (window.parent !== window) {
  const $ = (selector) => document.querySelector(selector);
  const scrollTo = (selector) => {
    const top = selector ? $(selector).getBoundingClientRect().top + scrollY - 16 : 0;
    window.scrollTo({ top, behavior: "smooth" });
  };
  const search = (text) => {
    $("#searchInput").value = text;
    $("#searchBtn").click();
  };
  const steps = [
    () => scrollTo(".search-card"),
    () => search("sinigang"),
    () => $(".food-card")?.click(),
    () => $("#modalClose").click(),
    () => search(""),
    () => $('[data-view="table"]').click(),
    () => $('[data-view="card"]').click(),
    () => scrollTo(),
  ];
  let step = 0;
  let timer = null;
  let used = false;

  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    clearInterval(timer);
    if (event.data === "preview" && !used) {
      timer = setInterval(() => steps[step++ % steps.length](), 2200);
    } else if (event.data === "use" && !used) {
      used = true;
      $("#modalClose").click();
      search("");
    }
  });
}
