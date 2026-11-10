"use client";

import { ArrowForwardIcon, SparkleIcon } from "@/components/icons";
import { SocialCoins } from "@/components/bookstore/SocialCoins";
import { useI18n } from "@/lib/i18n/client";

export function CommunityBanner({ href }: { href: string | null }) {
  const { m } = useI18n();
  const t = m.bookstore.community;
  return (
    <section className="mt-10 flex flex-col gap-4 rounded-card bg-gradient-to-br from-sage-soft to-cream-deep p-6">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-blush shadow-soft">
        <SparkleIcon width={24} height={24} />
      </span>
      <div className="flex-1">
        <p className="font-display text-xl font-semibold">{t.title}</p>
        <p className="mt-1 text-sm leading-6 text-ink-soft">{t.body}</p>
      </div>
      <SocialCoins />
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-deep"
        >
          {t.cta}
          <ArrowForwardIcon width={16} height={16} />
        </a>
      )}
    </section>
  );
}
