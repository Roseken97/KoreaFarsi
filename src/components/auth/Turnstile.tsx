"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (element: HTMLElement, options: { sitekey: string; theme?: "light" | "dark" | "auto"; callback?: (token: string) => void; "expired-callback"?: () => void; "error-callback"?: () => void }) => string;
  remove?: (widgetId: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileApi }
}

let loader: Promise<TurnstileApi> | null = null;
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loader ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile"));
    script.onerror = () => { loader = null; reject(new Error("turnstile")); };
    document.head.appendChild(script);
  });
  return loader;
}

export function Turnstile({ onToken, onError }: { onToken: (token: string) => void; onError?: () => void }) {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey || !slot.current) return;
    let cancelled = false;
    let widgetId: string | undefined;
    loadTurnstile().then((api) => {
      if (cancelled || !slot.current) return;
      widgetId = api.render(slot.current, {
        sitekey: siteKey,
        theme: "light",
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => { onToken(""); onError?.(); },
      });
    }).catch(() => { if (!cancelled) onError?.(); });
    return () => {
      cancelled = true;
      if (widgetId && window.turnstile?.remove) window.turnstile.remove(widgetId);
    };
  }, [onError, onToken]);
  return siteKey ? <div ref={slot} className="min-h-[65px]" aria-label="Captcha" /> : null;
}

export const hasTurnstile = Boolean(siteKey);
