/**
 * The length of a video or audio file, read in the browser from its own metadata before or while it uploads.
 * Resolves to seconds, or null for other files, unreadable files, or after `timeoutMs`.
 */
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg)$/i;
const TIMED_EXT = /\.(mp4|mov|webm|m4v|mp3|wav|m4a|aac|ogg)$/i;

export function readMediaSeconds(file: File, timeoutMs = 20000): Promise<number | null> {
  const isAudio = file.type.startsWith("audio/") || AUDIO_EXT.test(file.name);
  const isTimed = file.type.startsWith("video/") || file.type.startsWith("audio/") || TIMED_EXT.test(file.name);
  if (!isTimed || typeof document === "undefined") return Promise.resolve(null);

  return new Promise((resolve) => {
    const el = document.createElement(isAudio ? "audio" : "video");
    const url = URL.createObjectURL(file);
    let done = false;
    const finish = (seconds: number | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.removeAttribute("src");
      el.load();
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    el.preload = "metadata";
    el.onloadedmetadata = () => finish(Number.isFinite(el.duration) && el.duration > 0 ? el.duration : null);
    el.onerror = () => finish(null);
    el.src = url;
  });
}
