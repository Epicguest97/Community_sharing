import React, { useState } from "react";
import { post } from "../api.js";
import { categories } from "../components/Items.jsx";
export default function ItemForm({ notify }) {
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    values.available = values.available === "true";
    try {
      const { item } = await post("/items", values);
      location.hash = `#/item/${item.id}`;
      notify("Your item is ready to share!");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <div className="page">
      <a className="back" href="#/">
        ← Back to explore
      </a>
      <span className="eyebrow" style={{ display: "block", marginTop: 25 }}>
        Make someone’s day
      </span>
      <h1>Share an item</h1>
      <p className="subtle">
        Tell your community a little about what you’re offering.
      </p>
      <div className="panel">
        <form className="form" onSubmit={submit}>
          <label>
            Item name
            <input
              name="title"
              required
              minLength="3"
              maxLength="100"
              placeholder="e.g. Cordless drill"
            />
          </label>
          <div className="row">
            <label>
              Category
              <select name="category" required defaultValue="">
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Condition
              <select name="condition" required defaultValue="">
                <option value="">Choose condition</option>
                <option>Like new</option>
                <option>Good</option>
                <option>Well used</option>
              </select>
            </label>
          </div>
          <label>
            Description
            <textarea
              name="description"
              required
              minLength="10"
              maxLength="1000"
              placeholder="What should a borrower know? Include any lending expectations."
            />
          </label>
          <label>
            Image URL{" "}
            <span className="subtle">Optional — paste a link to a photo</span>
            <input
              name="image_url"
              type="url"
              maxLength="2048"
              placeholder="https://example.com/item.jpg"
            />
          </label>
          <label>
            Availability
            <select name="available">
              <option value="true">Available</option>
              <option value="false">Unavailable</option>
            </select>
          </label>
          <label>
            Pickup area
            <input
              name="location"
              required
              maxLength="100"
              placeholder="e.g. North campus or Maple building"
            />
          </label>
          <div className="error" role="alert">
            {error}
          </div>
          <button className="button">Publish listing →</button>
        </form>
      </div>
    </div>
  );
}
