"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setAdminRole } from "../actions";
import type { AdminRole } from "@/lib/admin";

const roles: { value: AdminRole | ""; fa: string; en: string }[] = [
  { value: "", fa: "بدون نقش مدیریتی", en: "No admin role" },
  { value: "admin", fa: "مدیر کامل", en: "Admin" },
  { value: "editor", fa: "مدیر محتوا", en: "Editor" },
  { value: "support", fa: "پشتیبانی", en: "Support" },
  { value: "creator", fa: "سازنده / Preview", en: "Creator / Preview" },
];

export function AdminRoleControl({ userId, currentRole, canManage, fa }: { userId: string; currentRole: AdminRole | null; canManage: boolean; fa: boolean }) {
  const [role, setRole] = useState<AdminRole | "">(currentRole ?? "");
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const router = useRouter();
  if (!canManage) return null;

  return (
    <section className="mt-4 rounded-card border border-violet/20 bg-violet-soft/30 p-5 shadow-soft">
      <h3 className="text-sm font-semibold text-ink">{fa ? "نقش دسترسی پنل" : "Admin panel role"}</h3>
      <p className="mt-1 text-[13px] leading-6 text-ink-soft">{fa ? "این نقش با دسترسی Creator/Preview جداست و تغییر آن ثبت می‌شود." : "This role is separate from Creator/Preview access and every change is audited."}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select value={role} disabled={pending} onChange={(e) => setRole(e.target.value as AdminRole | "")} className="min-w-0 flex-1 rounded-field border border-line bg-white px-3 py-2.5 text-sm">
          {roles.map((r) => <option key={r.value} value={r.value}>{fa ? r.fa : r.en}</option>)}
        </select>
        <button
          type="button"
          disabled={pending || role === (currentRole ?? "")}
          className="rounded-full bg-violet px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          onClick={() => {
            if (!window.confirm(fa ? "نقش این کاربر تغییر کند؟" : "Change this user's admin role?")) return;
            startTransition(async () => {
              const result = await setAdminRole(userId, role || null, reason);
              setMessage(result.ok ? (fa ? "ذخیره شد" : "Saved") : (fa ? "دسترسی رد شد یا خطایی رخ داد" : "Permission denied or save failed"));
              if (result.ok) { setReason(""); router.refresh(); }
            });
          }}
        >
          {fa ? "ذخیره نقش" : "Save role"}
        </button>
      </div>
      <input value={reason} disabled={pending} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder={fa ? "دلیل تغییر (اختیاری)" : "Reason (optional)"} className="mt-2 w-full rounded-field border border-line bg-white px-3 py-2.5 text-sm" />
      {message && <p className="mt-2 text-xs text-ink-soft">{message}</p>}
    </section>
  );
}
