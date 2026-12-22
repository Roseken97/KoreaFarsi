import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { StarIcon } from "@/components/icons";
import { isAvatarKey } from "@/lib/avatars";

/** Shared review/comment card, styled after the user's testimonial reference. */
export function CommentCard({
  author,
  body,
  date,
  rating,
  avatarKey,
  trailing,
  accent = false,
}: {
  author: string | null;
  body: string | null;
  date?: string;
  rating?: number;
  avatarKey?: string | null;
  trailing?: ReactNode;
  accent?: boolean;
}) {
  const safeAvatarKey = isAvatarKey(avatarKey) ? avatarKey : null;
  return (
    <article className={`rounded-[22px] border border-white/70 p-4 shadow-[0_12px_24px_-16px_rgba(34,29,20,0.4)] sm:p-5 ${accent ? "bg-[#dcffd5]" : "bg-white"}`}>
      <div className="flex items-center gap-3">
        <Avatar name={author} avatarKey={safeAvatarKey} size={42} className="ring-2 ring-white shadow-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-ink sm:text-[15px]" dir="auto">{author || "—"}</p>
          {date && <p className="mt-0.5 text-[11px] text-ink-faint">{date}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {typeof rating === "number" && <span className="flex items-center gap-0.5 rounded-full bg-white/90 px-2.5 py-1.5 shadow-sm" aria-label={`${rating} از ۵`}>
            {[1, 2, 3, 4, 5].map((n) => <StarIcon key={n} width={15} height={15} fill={n <= rating ? "currentColor" : "none"} className={n <= rating ? "text-[#e6b62d]" : "text-[#d8d4c9]"} />)}
          </span>}
          {trailing}
        </div>
      </div>
      {body && <p className="mt-3 text-[13.5px] leading-6 text-ink-soft sm:text-[14px]" dir="auto">{body}</p>}
    </article>
  );
}
