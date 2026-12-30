import type { Metadata } from "next";
import { ShieldIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { CONTACT, CONTACT_LINKS } from "@/config/contact";
import { describeDevice } from "@/lib/devices/describe";
import { licenceLimitText } from "@/lib/devices/limits";
import { deviceRequestInfo, getMyDevices } from "@/lib/devices/server";
import { fmt } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getMyLicence } from "@/lib/licences/server";
import { CopyButton } from "@/components/ui/CopyButton";
import { DetailEmpty, DetailHero, DetailIcon } from "../AccountDetailDesign";
import "../account-detail.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.page.metaTitle };
}

export default async function LicencePage() {
  const [{ m, locale }, licence, devices, { deviceId }] = await Promise.all([getMessages(), getMyLicence(), getMyDevices(), deviceRequestInfo()]);
  const t = m.devices.page;
  const fa = locale === "fa";
  const dateFmt = (iso: string) => new Date(iso).toLocaleDateString(fa ? "fa-IR" : "en-US");

  return (
    <div className="animate-fade-up kad-page">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <div className="kad-stack">
        {!licence ? (
          <DetailEmpty art="devices" text={t.none} />
        ) : (
          <>
            <DetailHero art="devices" tone="mint" title={fa ? "لایسنس و دسترسی من" : "My licence and access"} body={fmt(t.intro, { limit: licenceLimitText(m, licence.max_devices, licence.platform_mode) })} />
            <dl className="kad-licence">
              <div className="kad-licence-head">
                <div><dt>{t.holder}</dt><dd><bdi>{licence.holder_name}</bdi></dd></div>
                <span className="kad-badge" data-tone={licence.status === "active" ? "mint" : "danger"}>{t.statusLabel[licence.status]}</span>
              </div>
              <div className="kad-licence-code">
                <dt>{t.code}</dt>
                <dd><span dir="ltr">{licence.code}</span><CopyButton value={licence.code} label={m.common.copyText} copiedLabel={m.common.copiedText} className="kad-copy" /></dd>
              </div>
              <div className="kad-licence-meta">
                <div><dt>{fa ? "نوع دسترسی" : "Access type"}</dt><dd>{m.devices.platformMode[licence.platform_mode]}</dd></div>
                <div><dt>{t.issued}</dt><dd>{dateFmt(licence.issued_at)}</dd></div>
              </div>
            </dl>
            <section className="kad-section">
              <h2>{fmt(t.devicesUsed, { used: String(devices.length), max: String(licence.max_devices) })}</h2>
              {devices.length > 0 && <ul className="kad-group">
                {devices.map((device) => <li key={device.id} className="kad-device-row">
                  <DetailIcon Icon={ShieldIcon} tone="mint" />
                  <div className="kad-row-copy">
                    <strong><bdi>{describeDevice(device.user_agent) || t.unknown}</bdi></strong>
                    <div className="kad-device-tags">
                      {device.platform && <span className="kad-badge" data-tone="neutral">{m.devices.platform[device.platform]}</span>}
                      {device.device_id === deviceId && <span className="kad-badge" data-tone="mint">{t.thisDevice}</span>}
                    </div>
                    <small>{fmt(t.added, { date: dateFmt(device.created_at) })} · {fmt(t.lastSeen, { date: dateFmt(device.last_seen_at) })}</small>
                  </div>
                </li>)}
              </ul>}
            </section>
            <div className="kad-contact-note"><p>{t.changeDevice}</p><div>
              {CONTACT.telegram && <a href={CONTACT_LINKS.telegram(CONTACT.telegram)} target="_blank" rel="noreferrer">Telegram</a>}
              {CONTACT.email && <a href={CONTACT_LINKS.email(CONTACT.email)}>{CONTACT.email}</a>}
            </div></div>
          </>
        )}
      </div>
    </div>
  );
}
