"use client";

import { useEffect, useState } from "react";

/** Copies a value to the clipboard and briefly shows the copied label. */
export function CopyButton({ value, label, copiedLabel, className = "" }: { value: string; label: string; copiedLabel: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-teal-deep transition hover:bg-cream-deep ${className}`}
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
