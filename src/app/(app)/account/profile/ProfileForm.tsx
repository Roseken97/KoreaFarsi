"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { BirthDateField } from "@/components/profile/BirthDateField";
import { normalizePhone, validBirthDate } from "@/lib/profile/contact";
import { authErrorMessage } from "@/lib/auth/errors";
import { AVATAR_KEYS, type AvatarKey } from "@/lib/avatars";
import { useI18n } from "@/lib/i18n/client";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/client";

export function ProfileForm({
  userId,
  initialName,
  email,
  initialAvatarKey,
  initialPhone = "",
  initialBirthDate = "",
}: {
  userId: string;
  initialName: string;
  email: string;
  initialAvatarKey: AvatarKey | null;
  initialPhone?: string;
  initialBirthDate?: string;
}) {
  const router = useRouter();
  const { m, locale } = useI18n();
  const fa = locale !== "en";
  const t = m.account.profile;
  const [phone, setPhone] = useState(initialPhone);
  const [birth, setBirth] = useState(initialBirthDate);
  const [phoneError, setPhoneError] = useState("");
  const [birthError, setBirthError] = useState("");
  const [name, setName] = useState(initialName);
  const [avatarKey, setAvatarKey] = useState<AvatarKey | null>(initialAvatarKey);
  const [nameError, setNameError] = useState("");
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    setNameError(trimmed ? "" : m.errors.validation.nameRequired);
    const cleanPhone = phone.trim() ? normalizePhone(phone) : null;
    const badPhone = !!phone.trim() && !cleanPhone;
    const badBirth = !!birth && !validBirthDate(birth);
    setPhoneError(badPhone ? (fa ? "شماره تماس معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹" : "Enter a valid phone number.") : "");
    setBirthError(badBirth ? (fa ? "تاریخ تولد معتبر نیست." : "Enter a valid birth date.") : "");
    setStatus(null);
    if (!trimmed || badPhone || badBirth) return;

    logger.profileDebug("Profile update started", { userId, nameLength: trimmed.length, avatarKey });
    setLoading(true);

    try {
      const supabase = createClient();
      // profiles is the source of truth; metadata is kept in sync for places that read the session only.
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: userId, name: trimmed, avatar_key: avatarKey, phone: cleanPhone, birth_date: birth || null });

      if (error) {
        logger.profileError("Failed to update profile in database", { error: error.message, code: error.code });
        setStatus({ tone: "error", text: authErrorMessage(m, error) });
        setLoading(false);
        return;
      }

      logger.profileDebug("Profile updated in database successfully");

      const authError = await supabase.auth.updateUser({ data: { name: trimmed } });
      if (authError.error) {
        logger.profileWarn("Failed to sync name to auth metadata", { error: authError.error.message });
      } else {
        logger.profileDebug("Name synced to auth metadata");
      }

      setStatus({ tone: "success", text: t.saved });
      // Saved: back to My account, where the details are shown.
      router.push("/account");
      logger.profileInfo("Profile update completed successfully", { userId });
      router.refresh();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      logger.profileError("Unexpected error during profile update", { error: errorMsg });
      setStatus({ tone: "error", text: "حدث خطأ غير متوقع" });
    } finally {
      setLoading(false);
    }
  }

  async function copyUserId() {
    await navigator.clipboard.writeText(userId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-soft">
      <div className="flex justify-center">
        <Avatar name={name || initialName} email={email} avatarKey={avatarKey} size={88} />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-ink">{t.chooseAvatar}</span>
        <div className="flex flex-wrap justify-center gap-3">
          {AVATAR_KEYS.map((key) => {
            const selected = avatarKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setAvatarKey(selected ? null : key)}
                aria-pressed={selected}
                className={`relative rounded-full transition ${selected ? "ring-2 ring-teal ring-offset-2 ring-offset-surface" : ""}`}
              >
                <Avatar avatarKey={key} size={48} />
                {selected && (
                  <span className="absolute -end-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full bg-teal text-white ring-2 ring-surface">
                    <CheckIcon width={11} height={11} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <Field
        label={m.auth.fields.fullName}
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={nameError}
      />
      <Field
        label={fa ? "شماره تماس" : "Phone number"}
        type="tel"
        ltr
        autoComplete="tel"
        inputMode="tel"
        placeholder={fa ? "۰۹۱۲۳۴۵۶۷۸۹" : "+44 7700 900123"}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={phoneError}
      />
      <BirthDateField fa={fa} label={fa ? "تاریخ تولد" : "Birth date"} value={birth} onChange={setBirth} error={birthError} />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">{m.auth.fields.email}</span>
        <p dir="ltr" className="rounded-field bg-cream px-4 py-3.5 text-start text-[15px] text-ink-soft">
          {email}
        </p>
        <p className="text-xs text-ink-faint">{t.emailNote}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">{t.userId}</span>
        <div className="flex items-center gap-2 rounded-field bg-cream px-4 py-3.5">
          <p dir="ltr" className="min-w-0 flex-1 truncate text-start text-[13px] text-ink-soft">
            {userId}
          </p>
          <button
            type="button"
            onClick={copyUserId}
            aria-label={copied ? t.copied : t.copy}
            title={copied ? t.copied : t.copy}
            className={`grid size-8 shrink-0 place-items-center rounded-full transition active:scale-90 ${copied ? "bg-teal-mist text-teal-deep" : "text-ink-soft hover:text-ink"}`}
          >
            {copied ? <CheckIcon width={16} height={16} /> : <CopyIcon width={16} height={16} />}
          </button>
        </div>
        <p className="text-xs text-ink-faint">{t.userIdNote}</p>
      </div>
      <Button type="submit" loading={loading}>
        {t.save}
      </Button>
    </form>
  );
}
