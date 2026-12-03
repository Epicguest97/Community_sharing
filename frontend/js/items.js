import { esc } from "./ui.js";
export const categories = [
  "Books",
  "Tools",
  "Sports",
  "Electronics",
  "Kitchen",
  "Other",
];
export const icons = {
  Books: "📚",
  Tools: "🛠️",
  Sports: "🏀",
  Electronics: "🎧",
  Kitchen: "☕",
  Other: "🌿",
};
export function itemImage(i) {
  return i.image_url
    ? `<img src="${esc(i.image_url)}" alt="${esc(i.title)}" referrerpolicy="no-referrer" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${icons[i.category] || "🌿"}</span>`
    : icons[i.category] || "🌿";
}
export function card(i) {
  return `<a class="card" href="#/item/${i.id}"><div class="card-art ${esc(i.category.toLowerCase())}"><span class="badge ${i.borrowed || !i.available ? "borrowed" : ""}">${i.borrowed ? "On loan" : !i.available ? "Unavailable" : "Available"}</span>${itemImage(i)}</div><div class="card-body"><span class="eyebrow">${esc(i.category)} · ${esc(i.condition)}</span><h3>${esc(i.title)}</h3><p>${esc(i.description.length > 95 ? i.description.slice(0, 95) + "…" : i.description)}</p><div class="card-bottom"><span>⌁ ${esc(i.location)} · ${esc(i.owner_name)}</span><strong>View item →</strong></div></div></a>`;
}
export function cards(items, empty = "Nothing here yet.") {
  return items.length
    ? items.map(card).join("")
    : `<div class="empty">${esc(empty)}</div>`;
}
