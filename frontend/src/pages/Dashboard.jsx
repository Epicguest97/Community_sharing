import React, { useEffect, useState } from "react";
import { api, post } from "../api.js";
import { ItemCards } from "../components/Items.jsx";
export default function Dashboard({ tab, setTab, notify }) {
  const [data, setData] = useState(null),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      setData(await api("/dashboard"));
    } catch (e) {
      notify(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function action(id, name) {
    setBusy(true);
    try {
      await post(`/requests/${id}/${name}`);
      notify("Request updated.");
      await load();
    } catch (e) {
      notify(e.message);
      await load();
    } finally {
      setBusy(false);
    }
  }
  if (!data) return <div className="page">Loading activity…</div>;
  return (
    <div className="page">
      <span className="eyebrow">Your community hub</span>
      <h1>My activity</h1>
      <p className="subtle">Keep track of the things you share and borrow.</p>
      <div className="tabs">
        {[
          [
            "incoming",
            `Incoming requests (${data.incoming.filter((r) => r.status === "pending").length})`,
          ],
          ["outgoing", "My requests"],
          ["items", "My listings"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab ${tab === key ? "active" : ""}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="panel">
        {tab === "items" ? (
          <>
            <div className="section-head">
              <div>
                <h2>Your listings</h2>
                <p>Things you’ve shared with the community.</p>
              </div>
              <a className="button small" href="#/new">
                + List an item
              </a>
            </div>
            <div
              className="cards"
              style={{
                gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
              }}
            >
              <ItemCards
                items={data.items}
                empty="You haven’t listed anything yet."
              />
            </div>
          </>
        ) : data[tab].length ? (
          data[tab].map((r) => (
            <div className="request" key={r.id}>
              <div>
                <h3>
                  <a href={`#/item/${r.item_id}`}>{r.item_title} ↗</a>
                </h3>
                <p>
                  {tab === "incoming"
                    ? `Requested by ${r.borrower_name}`
                    : `Shared by ${r.owner_name}`}{" "}
                  · {r.start_date} to {r.end_date}
                </p>
                {r.message && <p>“{r.message}”</p>}
                <span className={`badge ${r.status}`}>{r.status}</span>
              </div>
              <div className="actions">
                {tab === "incoming" && r.status === "pending" && (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => action(r.id, "accept")}
                      className="button small"
                    >
                      Accept
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => action(r.id, "decline")}
                      className="button light small"
                    >
                      Decline
                    </button>
                  </>
                )}
                {tab === "incoming" && r.status === "accepted" && (
                  <button
                    disabled={busy}
                    onClick={() => action(r.id, "return")}
                    className="button light small"
                  >
                    Mark returned
                  </button>
                )}
                {tab === "outgoing" && r.status === "pending" && (
                  <button
                    disabled={busy}
                    onClick={() => action(r.id, "cancel")}
                    className="button light small"
                  >
                    Cancel request
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="empty">
            {tab === "incoming"
              ? "No requests on your items yet."
              : "You haven’t requested anything yet."}
          </div>
        )}
      </div>
    </div>
  );
}
