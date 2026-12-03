import React, { useEffect, useState } from "react";
import { api, post } from "../api.js";
import { ItemImage } from "../components/Items.jsx";
export default function ItemDetail({ id, user, notify, setTab }) {
  const [item, setItem] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setItem(null);
    api(`/items/${id}`)
      .then((d) => {
        if (active) setItem(d.item);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function availability() {
    try {
      const d = await post(`/items/${id}/availability`, {
        available: !item.available,
      });
      setItem(d.item);
      notify("Availability updated.");
    } catch (e) {
      notify(e.message);
    }
  }
  async function request(e) {
    e.preventDefault();
    try {
      await post(
        `/items/${id}/requests`,
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      setTab("outgoing");
      location.hash = "#/dashboard";
      notify("Request sent!");
    } catch (err) {
      setError(err.message);
    }
  }
  if (!item) return <div className="page">{error || "Loading item…"}</div>;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="page">
      <a className="back" href="#/">
        ← Back to explore
      </a>
      <div className="detail-grid" style={{ marginTop: 25 }}>
        <div className="detail-art">
          <ItemImage item={item} />
        </div>
        <div>
          <span className="eyebrow">{item.category}</span>
          <h1>{item.title}</h1>
          <span
            className={`badge ${item.borrowed || !item.available ? "borrowed" : ""}`}
          >
            {item.borrowed
              ? "Currently on loan"
              : !item.available
                ? "Unavailable"
                : "Available to borrow"}
          </span>
          <p
            className="subtle"
            style={{ marginTop: 20, whiteSpace: "pre-wrap" }}
          >
            {item.description}
          </p>
          <div className="facts">
            <span>
              Shared by<strong>{item.owner_name}</strong>
            </span>
            <span>
              Condition<strong>{item.condition}</strong>
            </span>
            <span>
              Pickup area<strong>{item.location}</strong>
            </span>
          </div>
        </div>
      </div>
      {item.owner_id === user?.id ? (
        <div className="panel">
          <p>
            This is your listing. Manage requests in{" "}
            <a href="#/dashboard">
              <strong>My activity →</strong>
            </a>
          </p>
          <button className="button light" onClick={availability}>
            {item.available ? "Mark unavailable" : "Mark available"}
          </button>
          <p className="form-note">
            {item.borrowed
              ? "This item remains on loan until marked returned."
              : "Unavailable items cannot receive or accept requests."}
          </p>
        </div>
      ) : item.borrowed || !item.available ? (
        <div className="panel subtle">
          This item is currently unavailable. Check back later.
        </div>
      ) : !user ? (
        <div className="panel">
          <p>Interested in borrowing this item?</p>
          <a className="button" href="#/login">
            Sign in to request →
          </a>
        </div>
      ) : (
        <div className="panel">
          <h2>Request to borrow</h2>
          <p className="subtle">
            Let {item.owner_name} know when you need it. They can accept or
            decline your request.
          </p>
          <form className="form" style={{ marginTop: 20 }} onSubmit={request}>
            <div className="row">
              <label>
                From
                <input type="date" name="start_date" min={today} required />
              </label>
              <label>
                Return by
                <input type="date" name="end_date" min={today} required />
              </label>
            </div>
            <label>
              Message to the owner <span className="subtle">Optional</span>
              <textarea
                name="message"
                maxLength="500"
                placeholder="Introduce yourself or share any details."
              />
            </label>
            <div className="error" role="alert">
              {error}
            </div>
            <button className="button">Send request →</button>
          </form>
        </div>
      )}
    </div>
  );
}
