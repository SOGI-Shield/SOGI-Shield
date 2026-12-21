"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, Lock, X } from "lucide-react";

const PREF_KEY = "sogi_storage_pref";
const HASH_KEY = "sogi_local_crypto_hash";

async function generateLocalSha256Token() {
  const highResNow =
    typeof performance !== "undefined"
      ? `${performance.timeOrigin}:${performance.now()}`
      : `${Date.now()}`;
  const randomBytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(randomBytes);
  }
  const nonce = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const input = new TextEncoder().encode(`sogi-local:${highResNow}:${nonce}`);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", input);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return nonce;
}

function clearAccessibleCookies() {
  if (typeof document === "undefined" || !document.cookie) return;
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const eqPos = cookie.indexOf("=");
    const name = eqPos > -1 ? cookie.slice(0, eqPos).trim() : cookie.trim();
    if (name) {
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    }
  }
}

export default function SecurityStorageBanner() {
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [modeNote, setModeNote] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    let shouldShow = true;
    try {
      const saved =
        sessionStorage.getItem(PREF_KEY) || localStorage.getItem(PREF_KEY);
      if (saved) shouldShow = false;
    } catch {}
    if (shouldShow) {
      queueMicrotask(() => {
        setVisible(true);
        requestAnimationFrame(() => setEntered(true));
      });
    }
  }, []);

  const dismissSmoothly = (delayMs = 240) => {
    setEntered(false);
    setTimeout(() => setVisible(false), delayMs);
  };

  const handleAgree = () => {
    try {
      localStorage.setItem(PREF_KEY, "agreed");
    } catch {}
    dismissSmoothly();
  };

  const handleTurnOffCookies = async () => {
    setIsWorking(true);
    try {
      clearAccessibleCookies();
      const sha256Hash = await generateLocalSha256Token();
      sessionStorage.setItem(PREF_KEY, "cookies_off");
      sessionStorage.setItem(HASH_KEY, sha256Hash);
      try {
        localStorage.removeItem(PREF_KEY);
      } catch {}
      setModeNote(
        `Cookies disabled. Local SHA-256 token active: ${sha256Hash.slice(0, 16)}…`
      );
      setTimeout(() => dismissSmoothly(), 2400);
    } catch {
      dismissSmoothly();
    } finally {
      setIsWorking(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Security storage and cookie notice"
      className={`fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl transition-all duration-300 ease-out transform ${
        entered
          ? "translate-y-0 opacity-100 scale-100"
          : "translate-y-5 opacity-0 scale-[0.98] pointer-events-none"
      }`}
    >
      <div className="bg-slate-900/90 backdrop-blur-xl border border-white/15 rounded-2xl p-4 sm:p-5 shadow-[0_8px_32px_rgba(0,0,0,0.65)] transition-all duration-300">
        {modeNote ? (
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm text-mint font-medium animate-in fade-in duration-300">
            <div className="flex items-center gap-2">
              <Lock size={16} className="shrink-0" />
              <span className="font-mono break-all">{modeNote}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissSmoothly()}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close notice"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck size={20} className="text-mint shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                <strong className="text-white">Privacy-first storage:</strong>{" "}
                No tracking or ad cookies. Only strictly necessary security storage is used (e.g., Turnstile anti-bot checks). Choose{" "}
                <strong className="text-slate-100">Turn Off Cookies</strong> to use a local{" "}
                <code className="font-mono text-mint text-[11px]">SHA-256</code> token derived from your browser&apos;s high-resolution clock &amp; Web Crypto randomness instead.{" "}
                <Link href="/privacy" className="text-mint underline hover:opacity-80 transition-opacity">
                  Privacy Policy
                </Link>
              </p>
            </div>
            <div className="flex flex-row items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTurnOffCookies}
                disabled={isWorking}
                className="flex-1 sm:flex-none bg-white/10 hover:bg-white/15 active:scale-95 text-slate-200 font-semibold py-2 px-3.5 rounded-xl text-xs border border-white/15 transition-all duration-200 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isWorking ? "Hashing..." : "Turn Off Cookies"}
              </button>
              <button
                type="button"
                onClick={handleAgree}
                className="flex-1 sm:flex-none bg-linear-to-r from-coral via-iris to-mint hover:opacity-95 active:scale-95 text-white font-bold py-2 px-4 rounded-xl text-xs border border-white/20 shadow-[0_0_16px_rgba(88,75,224,0.25)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                I Agree
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
