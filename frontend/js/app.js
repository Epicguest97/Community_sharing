import { api, post } from "./api.js";
import { esc, toast } from "./ui.js";
import { state } from "./state.js";
import { explore } from "./pages/explore.js";
import { auth } from "./pages/auth.js";
import { newItem, detail } from "./pages/items.js";
import { dashboard } from "./pages/dashboard.js";
const app = document.querySelector("#app");
const account = document.querySelector("#account");
export function accountView() {
  account.innerHTML = state.user
    ? `<span class="account-name">Hi, ${esc(state.user.name.split(" ")[0])}</span><button class="button light small" id="logout">Sign out</button>`
    : `<a href="#/login" class="button light small">Sign in</a>`;
  document.querySelector("#logout")?.addEventListener("click", async () => {
    await post("/logout");
    state.user = null;
    accountView();
    location.hash = "#/";
    render();
  });
}
async function render() {
  const route = location.hash.slice(1) || "/";
  try {
    if (route === "/" || route === "browse") await explore();
    else if (route === "/login") auth("login");
    else if (route === "/register") auth("register");
    else if (route === "/new") newItem();
    else if (route === "/dashboard") await dashboard();
    else if (/^\/item\/\d+$/.test(route)) await detail(route.split("/").pop());
    else
      app.innerHTML =
        '<div class="page"><h1>Page not found</h1><a href="#/">← Explore items</a></div>';
  } catch (e) {
    app.innerHTML = `<div class="page"><h1>Something went wrong</h1><p>${esc(e.message)}</p><a href="#/">← Back to explore</a></div>`;
  }
  if (route === "browse") document.querySelector("#browse")?.scrollIntoView();
  else window.scrollTo(0, 0);
}
window.addEventListener("hashchange", render);
try {
  state.user = (await api("/me")).user;
} catch {}
accountView();
render();
