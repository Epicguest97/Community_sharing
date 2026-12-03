import { api, post } from "../api.js";
import { esc, toast } from "../ui.js";
import { state } from "../state.js";
import { categories, itemImage } from "../items.js";
const app = document.querySelector("#app");
export function newItem() {
  if (!state.user) {
    location.hash = "#/login";
    toast("Sign in to share an item.");
    return;
  }
  app.innerHTML = `<div class="page"><a class="back" href="#/">← Back to explore</a><span class="eyebrow" style="display:block;margin-top:25px">Make someone’s day</span><h1>Share an item</h1><p class="subtle">Tell your community a little about what you’re offering.</p><div class="panel"><form class="form" id="itemform"><label>Item name<input name="title" required minlength="3" maxlength="100" placeholder="e.g. Cordless drill"></label><div class="row"><label>Category<select name="category" required><option value="">Choose a category</option>${categories.map((c) => `<option>${c}</option>`).join("")}</select></label><label>Condition<select name="condition" required><option value="">Choose condition</option><option>Like new</option><option>Good</option><option>Well used</option></select></label></div><label>Description<textarea name="description" required minlength="10" maxlength="1000" placeholder="What should a borrower know? Include any lending expectations."></textarea></label><label>Image URL <span class="subtle">Optional — paste a link to a photo</span><input name="image_url" type="url" maxlength="2048" placeholder="https://example.com/item.jpg"></label><label>Availability<select name="available"><option value="true">Available</option><option value="false">Unavailable</option></select></label><label>Pickup area<input name="location" required maxlength="100" placeholder="e.g. North campus or Maple building"></label><div class="error" role="alert"></div><button class="button">Publish listing →</button></form></div></div>`;
  document.querySelector("#itemform").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const values = Object.fromEntries(new FormData(e.target));
      values.available = values.available === "true";
      const d = await post("/items", values);
      location.hash = "#/item/" + d.item.id;
      toast("Your item is ready to share!");
    } catch (err) {
      e.target.querySelector(".error").textContent = err.message;
    }
  };
}
export async function detail(id) {
  const { item: i } = await api("/items/" + id);
  const today = new Date().toISOString().slice(0, 10);
  app.innerHTML = `<div class="page"><a class="back" href="#/">← Back to explore</a><div class="detail-grid" style="margin-top:25px"><div class="detail-art">${itemImage(i)}</div><div><span class="eyebrow">${esc(i.category)}</span><h1>${esc(i.title)}</h1><span class="badge ${i.borrowed || !i.available ? "borrowed" : ""}">${i.borrowed ? "Currently on loan" : !i.available ? "Unavailable" : "Available to borrow"}</span><p class="subtle" style="margin-top:20px;white-space:pre-wrap">${esc(i.description)}</p><div class="facts"><span>Shared by<strong>${esc(i.owner_name)}</strong></span><span>Condition<strong>${esc(i.condition)}</strong></span><span>Pickup area<strong>${esc(i.location)}</strong></span></div></div></div>${i.owner_id === state.user?.id ? `<div class="panel"><p>This is your listing. Manage requests in <a href="#/dashboard"><strong>My activity →</strong></a></p><button id="availability" class="button light">${i.available ? "Mark unavailable" : "Mark available"}</button><p class="form-note">${i.borrowed ? "This item remains on loan until marked returned." : "Unavailable items cannot receive or accept requests."}</p></div>` : i.borrowed || !i.available ? '<div class="panel subtle">This item is currently unavailable. Check back later.</div>' : !state.user ? '<div class="panel"><p>Interested in borrowing this item?</p><a class="button" href="#/login">Sign in to request →</a></div>' : `<div class="panel"><h2>Request to borrow</h2><p class="subtle">Let ${esc(i.owner_name)} know when you need it. They can accept or decline your request.</p><form class="form" id="requestform" style="margin-top:20px"><div class="row"><label>From<input type="date" name="start_date" min="${today}" required></label><label>Return by<input type="date" name="end_date" min="${today}" required></label></div><label>Message to the owner <span class="subtle">Optional</span><textarea name="message" maxlength="500" placeholder="Introduce yourself or share any details."></textarea></label><div class="error" role="alert"></div><button class="button">Send request →</button></form></div>`}</div>`;
  document
    .querySelector("#availability")
    ?.addEventListener("click", async (e) => {
      e.target.disabled = true;
      try {
        await post(`/items/${id}/availability`, { available: !i.available });
        toast("Availability updated.");
        await detail(id);
      } catch (err) {
        toast(err.message);
        e.target.disabled = false;
      }
    });
  const form = document.querySelector("#requestform");
  if (form)
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        await post(
          `/items/${id}/requests`,
          Object.fromEntries(new FormData(form)),
        );
        toast("Request sent!");
        location.hash = "#/dashboard";
        state.dashboardTab = "outgoing";
      } catch (err) {
        form.querySelector(".error").textContent = err.message;
      }
    };
}
