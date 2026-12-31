"use client";

import { useEffect, useState } from "react";
import { NoticeToast } from "@/components/notifications/NoticeToast";

/**
 * Greys out every link into a locked section, wherever it is (home cards, AI Hub cards, tab bar…), with a black
 * lock on it. Learners can't open them; admins still can (they see the same grey look, so they know it's locked).
 * The section's pages are also closed on the server (SectionGate), so this is only the visible half of the lock.
 */
export function LockedLinks({ paths, admin, fa }: { paths: string[]; admin: boolean; fa: boolean }) {
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (!paths.length) return;
    const matches = (href: string) => {
      let url: URL;
      try {
        url = new URL(href, location.href);
      } catch {
        return false;
      }
      if (url.origin !== location.origin) return false;
      return paths.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
    };
    const mark = () => {
      // Links, and cards that navigate in code but say where (data-kf-href, e.g. MotionSurface's href).
      document.querySelectorAll<HTMLElement>("a[href], [data-kf-href]").forEach((a) => {
        const locked = matches(a.getAttribute("href") ?? a.dataset.kfHref ?? "");
        if (locked && !a.dataset.kfLocked) {
          const small = a.offsetHeight < 64 || a.offsetWidth < 90;
          a.dataset.kfLocked = small ? "sm" : "lg";
          if (getComputedStyle(a).position === "static") a.dataset.kfRel = "1";
          if (!admin) {
            a.setAttribute("aria-disabled", "true");
            a.tabIndex = -1;
          }
        } else if (!locked && a.dataset.kfLocked) {
          delete a.dataset.kfLocked;
          delete a.dataset.kfRel;
          a.removeAttribute("aria-disabled");
          a.removeAttribute("tabindex");
        }
      });
    };
    mark();
    const mo = new MutationObserver(() => mark());
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href", "data-kf-href"] });
    // Learners: the click never reaches the link (capture phase, before Next's router sees it).
    const block = (e: Event) => {
      if (admin) return;
      const a = (e.target as Element | null)?.closest?.("[data-kf-locked]");
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      setToast(true);
    };
    document.addEventListener("click", block, true);
    return () => {
      mo.disconnect();
      document.removeEventListener("click", block, true);
      document.querySelectorAll<HTMLElement>("[data-kf-locked]").forEach((a) => {
        delete a.dataset.kfLocked;
        delete a.dataset.kfRel;
      });
    };
  }, [paths, admin]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  return toast ? (
    <NoticeToast tone="locked" className="fixed inset-x-0 bottom-28 z-[60] mx-auto">
      {fa ? "این بخش فعلاً قفل است" : "This section is locked for now"}
    </NoticeToast>
  ) : null;
}
