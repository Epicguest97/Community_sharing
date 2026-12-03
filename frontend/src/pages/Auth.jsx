import React, { useState } from "react";
import { post } from "../api.js";
export default function Auth({ register, onUser, notify }) {
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      const data = await post(
        register ? "/register" : "/login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      onUser(data.user);
      location.hash = "#/";
      notify(register ? "Welcome to Commonplace!" : "Welcome back!");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <div className="page" style={{ maxWidth: 520 }}>
      <a className="back" href="#/">
        ← Back to explore
      </a>
      <div className="panel">
        <span className="eyebrow">Welcome to the neighborhood</span>
        <h1>{register ? "Join the community" : "Welcome back"}</h1>
        <p className="subtle">
          {register
            ? "Create an account to start sharing and borrowing."
            : "Sign in to see what your community is sharing."}
        </p>
        <form className="form" style={{ marginTop: 25 }} onSubmit={submit}>
          {register && (
            <label>
              Your name
              <input
                name="name"
                required
                minLength="2"
                maxLength="80"
                autoComplete="name"
                placeholder="How should we call you?"
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              required
              maxLength="254"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength="8"
              maxLength="128"
              autoComplete={register ? "new-password" : "current-password"}
              placeholder="At least 8 characters"
            />
          </label>
          <div className="error" role="alert">
            {error}
          </div>
          <button className="button">
            {register ? "Create account" : "Sign in"} →
          </button>
        </form>
        <p className="form-note">
          {register ? (
            <>
              Already a member?{" "}
              <a href="#/login">
                <strong>Sign in</strong>
              </a>
            </>
          ) : (
            <>
              New here?{" "}
              <a href="#/register">
                <strong>Create an account</strong>
              </a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
