import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import { ApprovedAccountIcon } from "./ApprovedAccountIcon";

type Stat = { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string; value: string };

/** Approved account card; the real user's avatar and stats remain the source of truth. */
export function ProfileCard({ name, email, avatarKey, fa, editLabel, stats }: { name: string; email?: string | null; avatarKey: AvatarKey | null; fa: boolean; editLabel: string; stats: Stat[] }) {
  return <section className="pane profile-pane acc-raised">
    <div className="row">
      <Link href="/account/profile" aria-label={editLabel} className="avatar account-avatar overflow-hidden">
        <Avatar name={name} email={email} avatarKey={avatarKey} size={48} />
      </Link>
      <span className="row-copy"><strong className="truncate">{name}</strong><small className="quiet">{fa ? "کاربر کوریافارسی" : "KoreaFarsi member"}</small></span>
      <Link href="/account/profile" className="action small-action"><ApprovedAccountIcon name="edit" className="kf-inline-icon" /><span>{editLabel}</span></Link>
    </div>
    <div className="stats">
      {stats.map(({ label, value }, i) => <div key={label}>
        <ApprovedAccountIcon name={i === 0 ? "level" : i === 1 ? "xp" : "streak"} />
        <small className="quiet">{label}</small><strong>{value}</strong>
      </div>)}
    </div>
  </section>;
}
