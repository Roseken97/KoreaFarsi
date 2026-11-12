"use client";

import { useEffect, useState } from "react";

let cached: Promise<boolean> | null = null;
let cachedAt = 0;

/** Whether the AI helpers can run (asked once per few minutes). AI buttons stay hidden until this is true. */
export function useAiReady(): boolean | null {
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    if (!cached || Date.now() - cachedAt > 5 * 60_000) {
      cachedAt = Date.now();
      cached = fetch("/api/coach", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => Boolean(d.ready))
        .catch(() => false);
    }
    let alive = true;
    void cached.then((v) => alive && setReady(v));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}
