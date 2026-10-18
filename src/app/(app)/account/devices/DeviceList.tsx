"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldIcon, TrashIcon } from "@/components/icons";
import { ListGroup } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { useI18n } from "@/lib/i18n/client";
import { removeDevice } from "./actions";

type Device = { id: string; label: string; added: string; lastSeen: string; current: boolean };

export function DeviceList({ devices }: { devices: Device[] }) {
  const router = useRouter();
  const { m } = useI18n();
  const t = m.devices.page;
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function onRemove(id: string) {
    if (!window.confirm(t.removeConfirm)) return;
    setBusy(id);
    setNotice(null);
    const result = await removeDevice(id);
    setBusy("");
    if (result === "ok") {
      setNotice({ tone: "success", text: t.removed });
      router.refresh();
    } else {
      setNotice({ tone: "error", text: result === "limit_reached" ? t.limit : result === "current" ? t.current : t.generic });
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <ListGroup>
        {devices.map((d) => (
          <li key={d.id} className="flex items-center gap-3 px-4 py-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-cream-deep text-ink">
              <ShieldIcon width={20} height={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2 font-semibold text-ink">
                {d.label || t.unknown}
                {d.current && <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[11px] text-teal-deep">{t.thisDevice}</span>}
              </span>
              <span className="text-xs text-ink-soft">
                {d.added} · {d.lastSeen}
              </span>
            </span>
            {!d.current && (
              <button
                type="button"
                onClick={() => onRemove(d.id)}
                disabled={Boolean(busy)}
                aria-label={t.remove}
                className="grid size-9 place-items-center rounded-full text-danger transition hover:bg-danger-soft disabled:opacity-50"
              >
                <TrashIcon width={18} height={18} />
              </button>
            )}
          </li>
        ))}
      </ListGroup>
    </div>
  );
}
