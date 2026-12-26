"use client";
import { useEffect, useState } from "react";
export default function TokenBox() {
  const [token, setToken] = useState(""), [saved, setSaved] = useState(false);
  useEffect(() => { try { setSaved(!!localStorage.getItem("twiggy_token")); } catch {} }, []);
  if (process.env.NEXT_PUBLIC_USE_MOCK === "true") return null;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    try { token.trim() ? localStorage.setItem("twiggy_token", token.trim()) : localStorage.removeItem("twiggy_token"); } catch {}
    window.location.reload(); // a new user must not inherit the chat or a pending approval
  };
  return <details className="fixed left-2 top-2 z-10 max-w-[90vw] rounded-control border border-control bg-surface px-3 text-sm">
    <summary className="min-h-11 cursor-pointer py-3">{saved ? "Token saved" : "Add access token"}</summary>
    <form onSubmit={save} className="flex gap-2 pb-3">
      <input type="password" aria-label="Access token" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" className="min-h-11 min-w-0 rounded-control border border-control bg-canvas px-3" />
      <button className="min-h-11 rounded-control border border-control px-4">{token.trim() ? "Save" : "Clear"}</button>
    </form>
  </details>;
}
