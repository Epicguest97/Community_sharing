import { post } from "../api.js";
import { toast } from "../ui.js";
import { state } from "../state.js";
import { accountView } from "../app.js";
const app = document.querySelector("#app");
export function auth(mode) {
  const register = mode === "register";
  app.innerHTML = `<div class="page" style="max-width:520px"><a class="back" href="#/">← Back to explore</a><div class="panel"><span class="eyebrow">Welcome to the neighborhood</span><h1>${register ? "Join the community" : "Welcome back"}</h1><p class="subtle">${register ? "Create an account to start sharing and borrowing." : "Sign in to see what your community is sharing."}</p><form class="form" id="auth" style="margin-top:25px">${register ? '<label>Your name<input name="name" required minlength="2" maxlength="80" autocomplete="name" placeholder="How should we call you?"></label>' : ""}<label>Email address<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label><label>Password<input name="password" type="password" required minlength="8" maxlength="128" autocomplete="${register ? "new-password" : "current-password"}" placeholder="At least 8 characters"></label><div class="error" role="alert"></div><button class="button">${register ? "Create account" : "Sign in"} →</button></form><p class="form-note">${register ? 'Already a member? <a href="#/login"><strong>Sign in</strong></a>' : 'New here? <a href="#/register"><strong>Create an account</strong></a>'}</p></div></div>`;
  document.querySelector("#auth").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const d = await post(
        "/" + mode,
        Object.fromEntries(new FormData(e.target)),
      );
      state.user = d.user;
      accountView();
      location.hash = "#/";
      toast(register ? "Welcome to Commonplace!" : "Welcome back!");
    } catch (err) {
      e.target.querySelector(".error").textContent = err.message;
    }
  };
}
