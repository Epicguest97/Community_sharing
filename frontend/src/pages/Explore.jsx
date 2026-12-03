import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { categories, ItemCards } from "../components/Items.jsx";
export default function Explore({ notify }) {
  const [items, setItems] = useState([]),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState("");
  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () =>
        api(
          `/items?q=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`,
        )
          .then((data) => {
            if (active) setItems(data.items);
          })
          .catch((e) => {
            if (active) notify(e.message);
          }),
      200,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, notify]);
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-copy">
            <span className="eyebrow">✳ A little help goes a long way</span>
            <h1>
              Good things are
              <br />
              <em>better shared.</em>
            </h1>
            <p>
              That thing you need might be just around the corner. Borrow from
              your community, or share something of your own.
            </p>
            <div className="hero-actions">
              <a className="button" href="#browse">
                Explore items ↗
              </a>
              <a className="button light" href="#/new">
                + Share an item
              </a>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="shape">🪴</div>
            <div className="art-label one">✦ Less buying, more sharing</div>
            <div className="art-label two">♡ Made for community</div>
          </div>
        </div>
      </section>
      <div className="benefits">
        <div className="wrap">
          <div className="benefit">
            <i>⌕</i>
            <span>
              Find what you need<small>Discover useful things nearby</small>
            </span>
          </div>
          <div className="benefit">
            <i>↗</i>
            <span>
              Request to borrow<small>Make a simple request</small>
            </span>
          </div>
          <div className="benefit">
            <i>♡</i>
            <span>
              Share the goodness
              <small>Give your things a little more life</small>
            </span>
          </div>
        </div>
      </div>
      <section className="section wrap" id="browse">
        <div className="section-head">
          <div>
            <span className="eyebrow">The community shelf</span>
            <h2>Explore what’s around</h2>
            <p>Useful things, shared by people like you.</p>
          </div>
          <a href="#/new" className="button">
            + List an item
          </a>
        </div>
        <div className="filters">
          <input
            aria-label="Search items"
            placeholder="⌕  Search for books, tools, and more"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="cards">
          <ItemCards
            items={items}
            empty="No items found. Be the first to share something!"
          />
        </div>
      </section>
    </>
  );
}
