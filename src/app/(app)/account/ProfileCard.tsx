import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { PencilIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";

type Stat = { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string; value: string };

/** My account, top card (per the design): edit button, name and picture on one line, the progress tiles under a divider. */
export function ProfileCard({ name, email, avatarKey, fa, editLabel, stats }: { name: string; email?: string | null; avatarKey: AvatarKey | null; fa: boolean; editLabel: string; stats: Stat[] }) {
  return (
    <section className="rounded-[24px] bg-surface px-4 py-3 shadow-soft">
      {/* Picture and name at the start (right in Persian), the edit button at the end */}
      <div className="flex items-center gap-3">
        <Link href="/account/profile" aria-label={editLabel} className="shrink-0 rounded-full p-1 ring-2 ring-violet/20">
          <Avatar name={name} email={email} avatarKey={avatarKey} size={54} />
        </Link>
        <div className="min-w-0 flex-1 text-start">
          <h1 className="truncate font-display text-xl leading-tight font-bold">{name}</h1>
          <p className="mt-0.5 text-[12.5px] leading-5 text-ink-soft">{fa ? "کاربر KoreaFarsi" : "KoreaFarsi member"}</p>
        </div>
        <Link href="/account/profile" className="flex shrink-0 items-center gap-1 rounded-full bg-[linear-gradient(135deg,#7c4dff,#5b2fd6)] px-3 py-1.5 text-[12.5px] font-semibold text-white shadow-[0_10px_20px_-10px_rgba(91,47,214,0.9)] transition active:scale-95">
          <PencilIcon width={14} height={14} />
          {editLabel}
        </Link>
      </div>
      <ul className="mt-2.5 grid grid-cols-3 border-t border-line/70 pt-2 [&>li+li]:border-s [&>li+li]:border-line/70">
        {stats.map(({ label, Icon, tone, value }) => (
          <li key={label} className="flex flex-col items-center gap-0.5 px-1 text-center">
            <Icon width={17} height={17} className={tone} />
            {fa ? (
              <>
                <span className="text-[12px] text-ink-soft">{label}</span>
                <span className="font-display text-base leading-5 font-bold text-ink">{value}</span>
              </>
            ) : (
              <>
                <span className="font-display text-base leading-5 font-bold text-ink">{value}</span>
                <span className="text-[11.5px] text-ink-soft">{label}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
