import type { ReactNode } from "react";
import Link from "next/link";
import { BellIcon, ChevronIcon, GlobeIcon, PaletteIcon, ShieldIcon, SpeakerIcon, TrashIcon } from "@/components/icons";
import { ApprovedAccountIcon } from "../ApprovedAccountIcon";

const ICONS = {
  language: GlobeIcon,
  sounds: SpeakerIcon,
  notifications: BellIcon,
  appearance: PaletteIcon,
  privacy: ShieldIcon,
  delete: TrashIcon,
};

export type SettingKind = keyof typeof ICONS;

export function SettingsIcon({ kind }: { kind: SettingKind }) {
  const Icon = ICONS[kind];
  return <span className="kf-setting-icon" data-kind={kind} aria-hidden="true"><Icon width={23} height={23} /></span>;
}

export function SettingsIntro({ title, body }: { title: string; body: string }) {
  return (
    <div className="kf-settings-intro">
      <ApprovedAccountIcon name="settings" className="kf-settings-art" />
      <div><strong>{title}</strong><p>{body}</p></div>
    </div>
  );
}

export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section className="kf-setting-section"><h2>{title}</h2><ul className="kf-setting-group">{children}</ul></section>;
}

export function SettingsRowContent({ kind, title, body }: { kind: SettingKind; title: string; body?: string }) {
  return <><SettingsIcon kind={kind} /><span className="kf-setting-copy"><strong>{title}</strong>{body && <small>{body}</small>}</span></>;
}

type RowProps = { kind: SettingKind; title: string; body?: string; badge?: string; href?: string };
export function SettingsRow({ kind, title, body, badge, href }: RowProps) {
  const content = <><SettingsRowContent kind={kind} title={title} body={body} />{badge && <span className="kf-setting-badge">{badge}</span>}{href && <ChevronIcon width={17} height={17} className="kf-setting-chevron" />}</>;
  return <li>{href ? <Link href={href} className="kf-setting-row" data-kind={kind}>{content}</Link> : <div className="kf-setting-row" data-kind={kind}>{content}</div>}</li>;
}
