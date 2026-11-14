/** Admin only: a bright green, softly pulsing dot for a user who is in the app right now. */
export function OnlineDot({ online, label = "آنلاین", size = 10 }: { online: boolean; label?: string; size?: number }) {
  if (!online) return null;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }} title={label} role="img" aria-label={label}>
      <span className="absolute inset-0 animate-ping rounded-full bg-[#22c55e] opacity-60" />
      <span className="relative inline-flex size-full rounded-full bg-[#22c55e] ring-2 ring-white" />
    </span>
  );
}
