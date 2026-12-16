import Link from "next/link";
import { SitePage } from "./SitePage";
import { legalCopy, legalLinks, type LegalKind } from "@/lib/legal-copy";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { CONTACT } from "@/config/contact";

export async function legalMetadata(kind: LegalKind) {
  const locale = await getLocale();
  const { title, intro } = legalCopy(locale)[kind];
  return pageMetadata({ locale, path: `/${kind}`, title, description: intro });
}

export async function LegalPage({ kind }: { kind: LegalKind }) {
  const locale = await getLocale();
  const copy = legalCopy(locale);
  const doc = copy[kind];
  return (
    <SitePage>
      <article className="mx-auto max-w-[760px] px-5 pt-14 pb-16 sm:px-6">
        <h1 className="m-0 text-[clamp(30px,6vw,44px)] leading-tight font-extrabold text-white">{doc.title}</h1>
        <p className="mt-4 text-[#C9BEE3]">{doc.intro}</p>
        <div className="mt-8 flex flex-col gap-4">
          {doc.sections.map(({ title, body }) => (
            <section key={title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
              <h2 className="m-0 text-[19px] font-extrabold text-white">{title}</h2>
              <p className="mt-3 mb-0 text-base text-[#DCD3F0]">{body}</p>
            </section>
          ))}
        </div>
        <nav aria-label={locale === "en" ? "Related links" : "پیوندهای مرتبط"} className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-sm text-[#DCD3F0]">
          <Link href="/contact" className="underline underline-offset-4">{locale === "en" ? "Contact us" : "تماس با ما"}</Link>
          <a href={`mailto:${CONTACT.email}`} dir="ltr" className="underline underline-offset-4">{CONTACT.email}</a>
          {legalLinks.filter((link) => link.kind !== kind).map(({ kind, href }) => (
            <Link key={kind} href={href} className="underline underline-offset-4">{copy[kind].title}</Link>
          ))}
        </nav>
      </article>
    </SitePage>
  );
}
