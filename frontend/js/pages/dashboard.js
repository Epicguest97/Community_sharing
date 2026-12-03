import { api, post } from "../api.js";
import { esc, toast } from "../ui.js";
import { state } from "../state.js";
import { cards } from "../items.js";
const app = document.querySelector("#app");
function requestRow(r, kind) {
  const actions =
    kind === "incoming"
      ? r.status === "pending"
        ? `<button data-action="accept" data-id="${r.id}" class="button small">Accept</button><button data-action="decline" data-id="${r.id}" class="button light small">Decline</button>`
        : r.status === "accepted"
          ? `<button data-action="return" data-id="${r.id}" class="button light small">Mark returned</button>`
          : ""
      : r.status === "pending"
        ? `<button data-action="cancel" data-id="${r.id}" class="button light small">Cancel request</button>`
        : "";
  return `<div class="request"><div><h3><a href="#/item/${r.item_id}">${esc(r.item_title)} ↗</a></h3><p>${kind === "incoming" ? "Requested by " + esc(r.borrower_name) : "Shared by " + esc(r.owner_name)} · ${esc(r.start_date)} to ${esc(r.end_date)}</p>${r.message ? `<p>“${esc(r.message)}”</p>` : ""}<span class="badge ${esc(r.status)}">${esc(r.status)}</span></div><div class="actions">${actions}</div></div>`;
}
export async function dashboard() {
  if (!state.user) {
    location.hash = "#/login";
    toast("Sign in to view your activity.");
    return;
  }
  const d = await api("/dashboard");
  app.innerHTML = `<div class="page"><span class="eyebrow">Your community hub</span><h1>My activity</h1><p class="subtle">Keep track of the things you share and borrow.</p><div class="tabs"><button class="tab ${state.dashboardTab === "incoming" ? "active" : ""}" data-tab="incoming">Incoming requests (${d.incoming.filter((r) => r.status === "pending").length})</button><button class="tab ${state.dashboardTab === "outgoing" ? "active" : ""}" data-tab="outgoing">My requests</button><button class="tab ${state.dashboardTab === "items" ? "active" : ""}" data-tab="items">My listings</button></div><div class="panel">${state.dashboardTab === "items" ? `<div class="section-head"><div><h2>Your listings</h2><p>Things you’ve shared with the community.</p></div><a class="button small" href="#/new">+ List an item</a></div><div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">${cards(d.items, "You haven’t listed anything yet.")}</div>` : d[state.dashboardTab].length ? d[state.dashboardTab].map((r) => requestRow(r, state.dashboardTab)).join("") : `<div class="empty">${state.dashboardTab === "incoming" ? "No requests on your items yet." : "You haven’t requested anything yet."}</div>`}</div></div>`;
  document.querySelectorAll("[data-tab]").forEach(
    (b) =>
      (b.onclick = () => {
        state.dashboardTab = b.dataset.tab;
        dashboard();
      }),
  );
  document.querySelectorAll("[data-action]").forEach(
    (b) =>
      (b.onclick = async () => {
        b.disabled = true;
        try {
          await post(`/requests/${b.dataset.id}/${b.dataset.action}`);
          toast("Request updated.");
          await dashboard();
        } catch (e) {
          toast(e.message);
          b.disabled = false;
          await dashboard();
        }
      }),
  );
}
