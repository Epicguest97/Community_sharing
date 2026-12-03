import React, { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api, post } from "./api.js";
import Explore from "./pages/Explore.jsx";
import Auth from "./pages/Auth.jsx";
import ItemForm from "./pages/ItemForm.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import "../styles/main.css";
function App() {
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(false),
    [route, setRoute] = useState(location.hash.slice(1) || "/"),
    [tab, setTab] = useState("incoming"),
    [message, setMessage] = useState("");
  const notify = useCallback((text) => {
    setMessage(text);
  }, []);
  useEffect(() => {
    api("/me")
      .then((d) => setUser(d.user))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    const handler = () => setRoute(location.hash.slice(1) || "/");
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  useEffect(() => {
    if (route === "browse") document.querySelector("#browse")?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  async function logout() {
    try {
      await post("/logout");
      setUser(null);
      location.hash = "#/";
    } catch (e) {
      notify(e.message);
    }
  }
  let page;
  if (!ready) page = <div className="loading">Loading…</div>;
  else if (route === "/" || route === "browse")
    page = <Explore notify={notify} />;
  else if (route === "/login" || route === "/register")
    page = (
      <Auth
        key={route}
        register={route === "/register"}
        onUser={setUser}
        notify={notify}
      />
    );
  else if (route === "/new" || route === "/dashboard")
    page = user ? (
      route === "/new" ? (
        <ItemForm notify={notify} />
      ) : (
        <Dashboard tab={tab} setTab={setTab} notify={notify} />
      )
    ) : (
      <Auth register={false} onUser={setUser} notify={notify} />
    );
  else if (/^\/item\/\d+$/.test(route))
    page = (
      <ItemDetail
        id={route.split("/").pop()}
        user={user}
        notify={notify}
        setTab={setTab}
      />
    );
  else
    page = (
      <div className="page">
        <h1>Page not found</h1>
        <a href="#/">← Explore items</a>
      </div>
    );
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">
          ✳ <span>commonplace</span>
          <small>COMMUNITY SHARING</small>
        </a>
        <nav>
          <a href="#/" className="navlink">
            Explore
          </a>
          <a href="#/dashboard" className="navlink">
            My activity
          </a>
          <div id="account">
            {user ? (
              <>
                <span className="account-name">
                  Hi, {user.name.split(" ")[0]}
                </span>
                <button className="button light small" onClick={logout}>
                  Sign out
                </button>
              </>
            ) : (
              <a href="#/login" className="button light small">
                Sign in
              </a>
            )}
          </div>
        </nav>
      </header>
      <main>{page}</main>
      <footer>
        <span>✳ commonplace</span>
        <span>A little more sharing, a lot more community.</span>
      </footer>
      <div
        id="toast"
        className={message ? "show" : ""}
        role="status"
        aria-live="polite"
      >
        {message}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
