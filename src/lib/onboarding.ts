const KEY = "kf:onboarded";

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
