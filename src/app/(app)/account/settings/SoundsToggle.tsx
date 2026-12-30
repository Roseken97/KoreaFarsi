"use client";

import { useSyncExternalStore } from "react";
import { SettingsRowContent } from "./SettingsDesign";
import { useI18n } from "@/lib/i18n/client";
import { playSound, setSoundsEnabled, soundsEnabled } from "@/lib/ui/sound";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Settings row with an on/off switch for the UI sounds (saved on this device). */
export function SoundsToggle() {
  const { m } = useI18n();
  const t = m.account.settingsPage.sounds;
  // localStorage is browser-only: the server renders "on", the browser reads the saved choice.
  const on = useSyncExternalStore(subscribe, soundsEnabled, () => true);

  function flip() {
    const next = !on;
    setSoundsEnabled(next);
    listeners.forEach((l) => l());
    if (next) playSound("tick");
  }

  return (
    <li>
      <button type="button" role="switch" aria-checked={on} aria-label={t.title} data-sound="off" onClick={flip} className="kf-setting-row">
        <SettingsRowContent kind="sounds" title={t.title} body={t.body} />
        <span className="kf-setting-switch" data-on={on} aria-hidden="true"><span /></span>
      </button>
    </li>
  );
}
