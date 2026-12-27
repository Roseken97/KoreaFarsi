// Versioned so an existing browser cannot skip the current approved carousel
// after a redesign or a change to the entry flow.
const KEY = "kf:onboarded:v2";

// localStorage can throw (private mode, blocked storage); onboarding simply shows again.
export function hasOnboarded() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function markOnboarded() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {}
}

/** Clear the local completion marker when a user signs out. The next session must
 * pass through the intro carousel before reaching the app again. */
export function resetOnboarding() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
