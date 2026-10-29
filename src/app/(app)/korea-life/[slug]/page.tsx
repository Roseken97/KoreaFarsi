import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LanternIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { CoverMedia } from "@/components/media/CoverMedia";
import { getKoreaLifePost } from "@/lib/korealife/queries";
import { getMessages } from "@/lib/i18n/server";
import { isCreator } from "@/lib/preview";
import { pageMetadata, snippet } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getMessages()]);
  const post = await getKoreaLifePost(slug, await isCreator());
  if (!post) return { title: "Korea Life" };
  const title = locale === "en" ? post.title_en || post.title : post.title;
  const description = (locale === "en" ? post.excerpt_en || post.excerpt : post.excerpt) ?? undefined;
  // The app-shell copy of a magazine post: canonical is the website URL.
  return pageMetadata({ locale, path: `/magazine/${slug}`, title, description: snippet(description), image: post.cover_image_url, imageAlt: title, type: "article" });
}

export default async function KoreaLifePostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ m, locale }, post] = await Promise.all([getMessages(), isCreator().then((preview) => getKoreaLifePost(slug, preview))]);
  if (!post) notFound();
  const t = m.koreaLife;

  const title = locale === "en" ? post.title_en || post.title : post.title;
  const body = locale === "en" ? post.body_en || post.body : post.body;

  return (
    <div className="animate-fade-up max-w-2xl">
      <SubPageHeader title={t.title} backHref="/korea-life" backLabel={t.title} />
      {!post.is_available && <p className="mb-4 inline-block rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">{m.bookstore.shop.hidden}</p>}

      <div className="relative h-52 w-full overflow-hidden rounded-hero bg-blush-soft shadow-soft">
        {post.cover_image_url || post.cover_video_url ? (
          <CoverMedia image={post.cover_image_url} video={post.cover_video_url} sizes="(min-width: 768px) 42rem, 100vw" />
        ) : (
          <span className="grid h-full place-items-center text-blush">
            <LanternIcon width={48} height={48} />
          </span>
        )}
      </div>

      <span className="mt-4 inline-block text-xs font-semibold tracking-wide text-teal-deep uppercase">{t.categories[post.category]}</span>
      <h1 className="mt-1 font-display text-2xl font-bold text-ink" dir="auto">
        {title}
      </h1>

      {body && (
        <p className="mt-4 text-[15px] leading-7 whitespace-pre-line text-ink-soft" dir="auto">
          {body}
        </p>
      )}
    </div>
  );
}
