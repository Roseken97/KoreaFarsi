import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { PencilIcon } from "@/components/icons";
import type { AvatarKey } from "@/lib/avatars";
import { ApprovedAccountIcon } from "./ApprovedAccountIcon";

type Stat = { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string; value: string };

/** Approved account card; the real user's avatar and stats remain the source of truth. */
export function ProfileCard({ name, email, avatarKey, fa, editLabel, stats }: { name: string; email?: string | null; avatarKey: AvatarKey | null; fa: boolean; editLabel: string; stats: Stat[] }) {
  return <section className="pane profile-pane acc-raised">
    <div className="kf-profile-identity">
      <div className="kf-profile-avatar">
        <Avatar name={name} email={email} avatarKey={avatarKey} size={54} />
      </div>
      <div className="kf-profile-name">
        <strong dir="auto">{name}</strong>
        <small dir={fa ? "rtl" : "ltr"}>{fa ? "کاربر کوریافارسی" : "KoreaFarsi member"}</small>
      </div>
      <Link href="/account/profile" aria-label={editLabel} title={editLabel} className="kf-profile-edit">
        <PencilIcon width={19} height={19} aria-hidden="true" />
      </Link>
    </div>
    <div className="stats">
      {stats.map(({ label, value }, i) => <div key={label}>
        <ApprovedAccountIcon name={i === 0 ? "level" : i === 1 ? "xp" : "streak"} />
        <small className="quiet">{label}</small><strong>{value}</strong>
      </div>)}
    </div>
  </section>;
}
