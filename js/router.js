const routes = new Map();
let notFound = null;
let currentCleanup = null;
const titles = {
  dashboard: "Dashboard",
  profilo: "Profilo sanitario",
  medici: "Medici & specialisti",
  visite: "Visite mediche",
  armadietto: "Armadietto medicinali",
  scadenze: "Scadenze & promemoria",
  farmacia: "Farmacia online",
  impostazioni: "Impostazioni",
};

export function registerRoute(path, handler) {
  routes.set(path, handler);
}
export function setNotFound(handler) {
  notFound = handler;
}

function currentPath() {
  const h = location.hash || "#/dashboard";
  return h.replace(/^#\//, "").split("?")[0].split("/")[0] || "dashboard";
}

async function render() {
  const path = currentPath();
  const handler = routes.get(path) || notFound;
  const main = document.getElementById("main");
  document.getElementById("topbarTitle").textContent =
    titles[path] || "Salus";

  document.querySelectorAll("[data-route]").forEach((a) => {
    a.classList.toggle("active", a.dataset.route === path);
  });

  if (typeof currentCleanup === "function") {
    try {
      currentCleanup();
    } catch {}
    currentCleanup = null;
  }

  main.innerHTML = "";
  if (handler) {
    const res = await handler(main);
    if (typeof res === "function") currentCleanup = res;
  }
  main.focus({ preventScroll: true });
  // close mobile menu after nav
  document.querySelector(".sidebar")?.classList.remove("open");
  document.querySelector(".backdrop")?.classList.remove("open");
}

export function startRouter() {
  window.addEventListener("hashchange", render);
  render();
}

export function go(path) {
  location.hash = "#/" + path;
}
