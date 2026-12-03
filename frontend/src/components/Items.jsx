import React, { useState } from "react";
export const categories = [
  "Books",
  "Tools",
  "Sports",
  "Electronics",
  "Kitchen",
  "Other",
];
const icons = {
  Books: "📚",
  Tools: "🛠️",
  Sports: "🏀",
  Electronics: "🎧",
  Kitchen: "☕",
  Other: "🌿",
};
export function ItemImage({ item }) {
  const [failed, setFailed] = useState(false);
  return item.image_url && !failed ? (
    <img
      src={item.image_url}
      alt={item.title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  ) : (
    <span>{icons[item.category] || "🌿"}</span>
  );
}
export function ItemCards({ items, empty = "Nothing here yet." }) {
  return items.length ? (
    items.map((item) => (
      <a className="card" href={`#/item/${item.id}`} key={item.id}>
        <div className={`card-art ${item.category.toLowerCase()}`}>
          <span
            className={`badge ${item.borrowed || !item.available ? "borrowed" : ""}`}
          >
            {item.borrowed
              ? "On loan"
              : !item.available
                ? "Unavailable"
                : "Available"}
          </span>
          <ItemImage item={item} />
        </div>
        <div className="card-body">
          <span className="eyebrow">
            {item.category} · {item.condition}
          </span>
          <h3>{item.title}</h3>
          <p>
            {item.description.length > 95
              ? `${item.description.slice(0, 95)}…`
              : item.description}
          </p>
          <div className="card-bottom">
            <span>
              ⌁ {item.location} · {item.owner_name}
            </span>
            <strong>View item →</strong>
          </div>
        </div>
      </a>
    ))
  ) : (
    <div className="empty">{empty}</div>
  );
}
