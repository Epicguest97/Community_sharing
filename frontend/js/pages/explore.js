import { api } from "../api.js";
import { esc, toast } from "../ui.js";
import { categories, cards } from "../items.js";
const app = document.querySelector("#app");
let search = "",
  category = "";
export async function explore() {
  app.innerHTML = `<section class="hero"><div class="wrap"><div class="hero-copy"><span class="eyebrow">✳ A little help goes a long way</span><h1>Good things are<br><em>better shared.</em></h1><p>That thing you need might be just around the corner. Borrow from your community, or share something of your own.</p><div class="hero-actions"><a class="button" href="#browse">Explore items ↗</a><a class="button light" href="#/new">+ Share an item</a></div></div><div class="hero-art" aria-hidden="true"><div class="shape">🪴</div><div class="art-label one">✦ Less buying, more sharing</div><div class="art-label two">♡ Made for community</div></div></div></section><div class="benefits"><div class="wrap"><div class="benefit"><i>⌕</i><span>Find what you need<small>Discover useful things nearby</small></span></div><div class="benefit"><i>↗</i><span>Request to borrow<small>Make a simple request</small></span></div><div class="benefit"><i>♡</i><span>Share the goodness<small>Give your things a little more life</small></span></div></div></div><section class="section wrap" id="browse"><div class="section-head"><div><span class="eyebrow">The community shelf</span><h2>Explore what’s around</h2><p>Useful things, shared by people like you.</p></div><a href="#/new" class="button">+ List an item</a></div><div class="filters"><input id="search" aria-label="Search items" placeholder="⌕  Search for books, tools, and more" value="${esc(search)}"><select id="category" aria-label="Filter by category"><option value="">All categories</option>${categories.map((c) => `<option ${category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div><div class="cards" id="cards"><div class="loading">Loading items…</div></div></section>`;
  const load = async () => {
    try {
      const d = await api(
        `/items?q=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`,
      );
      const el = document.querySelector("#cards");
      if (el)
        el.innerHTML = cards(
          d.items,
          "No items found. Be the first to share something!",
        );
    } catch (e) {
      toast(e.message);
    }
  };
  let timer;
  document.querySelector("#search").addEventListener("input", (e) => {
    search = e.target.value;
    clearTimeout(timer);
    timer = setTimeout(load, 250);
  });
  document.querySelector("#category").addEventListener("change", (e) => {
    category = e.target.value;
    load();
  });
  await load();
}
