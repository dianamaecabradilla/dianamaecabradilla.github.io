/*
  YOUR PROJECTS
  To add one: copy a { ... } block, paste it at the end of the list, and edit the text.
  Keep the comma between blocks.
  - demo: the page shown on the project's PC screen. Leave it as "" to show no PC.
  - use:  the words on the button over the screen.
  - note: a short line under the PC. Leave it as "" for none.
  Each project also ripens one more grape on the home page.
*/
const PROJECTS = [
  {
    id: "cookbook-api",
    name: "Filipino Cookbook API",
    description:
      "A REST API for browsing Filipino dishes by name, category, origin or ingredient. Other apps can use its recipe data without keeping their own copy of the database. Every API route requires a token.",
    tech: ["PHP", "Slim Framework", "MySQL"],
    code: "https://github.com/dianamaecabradilla/filipino-cookbook-api-cabradilla",
    demo: "demos/cookbook-api/index.html",
    use: "Send a request",
    note: "This demo runs in your browser with the project’s sample data."
  },
  {
    id: "cookbook-client",
    name: "Filipino Cookbook Client",
    description:
      "A single-page web app for a cookbook API. You can search dishes, read their ingredients and cooking instructions, switch between card and table views, and add new dishes.",
    tech: ["JavaScript", "HTML", "CSS"],
    code: "https://github.com/dianamaecabradilla/filipino-cookbook-client-cabradilla",
    demo: "demos/cookbook-client/index.html",
    use: "Browse the dishes",
    note: "This demo uses sample data. Dishes you add are gone when it reloads."
  },
  {
    id: "net-breach",
    name: "Net Breach Firewall Runner",
    description:
      "A cyberpunk arcade game that runs in the browser. You dodge firewalls, collect data packets for combos and shoot encrypted nodes while the speed climbs. It works with a keyboard, mouse or touch, and all the sound is generated in code.",
    tech: ["JavaScript", "HTML Canvas", "Web Audio API", "Tailwind CSS"],
    code: "https://github.com/dianamaecabradilla/dianamaecabradilla.github.io/tree/main/games/net-breach",
    demo: "games/net-breach/index.html",
    use: "Play the game",
    note: ""
  }
];
