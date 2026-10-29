import { CoverMedia } from "@/components/media/CoverMedia";
import type { Collection, Product } from "@/lib/bookstore/types";
import { MESH, MESH_SHADOW, type MeshColor } from "@/lib/ui/mesh";

/**
 * Real cover when cover_image_url (or a cover video) is set; otherwise a designed placeholder
 * cover in brand colors (so sample / not-yet-photographed products still look intentional).
 * The two vivid collections get the "polished colorful" mesh+grain treatment;
 * the paler collections stay flat (a mesh/grain over near-white muddies it).
 */
const COVER_STYLE: Record<Collection | "default", { bg: string; mesh?: MeshColor; glyph: string; text: string }> = {
  alphabet: { bg: "bg-violet", mesh: "violet", glyph: "한글", text: "text-ink" },
  four_skills: { bg: "bg-indigo-deep", mesh: "indigo", glyph: "한국어", text: "text-ink" },
  workbook: { bg: "bg-blush-soft", glyph: "연습", text: "text-ink" },
  planner: { bg: "bg-sage-soft", glyph: "계획", text: "text-teal-deep" },
  merch: { bg: "bg-cream-deep", glyph: "굿즈", text: "text-ink" },
  default: { bg: "bg-cream-deep", glyph: "책", text: "text-ink" },
};

export function ProductCover({
  product,
  sizes = "200px",
  className = "",
  mini = false,
}: {
  product: Product;
  sizes?: string;
  className?: string;
  /** Thumbnail for lists (cart, bundle contents): colored block + glyph only. */
  mini?: boolean;
}) {
  if (product.cover_image_url || product.cover_video_url) {
    return (
      <div className={`relative aspect-[3/4] overflow-hidden rounded-2xl bg-cream-deep shadow-soft ${className}`}>
        <CoverMedia image={product.cover_image_url} video={product.cover_video_url} sizes={sizes} still={mini} />
      </div>
    );
  }

  const style = COVER_STYLE[product.collection ?? "default"];

  if (mini) {
    return (
      <div
        className={`grid aspect-[3/4] place-items-center overflow-hidden rounded-lg ${style.bg} ${style.text} ${className}`}
        aria-hidden="true"
      >
        <span lang="ko" className="text-[11px] font-bold">
          {style.glyph}
        </span>
      </div>
    );
  }

  const isBundle = product.category === "bundle";

  return (
    <div
      style={style.mesh ? { backgroundImage: MESH[style.mesh] } : undefined}
      className={`@container relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-2xl p-3 ${style.mesh ? `card-grain ${MESH_SHADOW[style.mesh]}` : `shadow-soft ${style.bg}`} ${style.text} ${className}`}
      aria-hidden="true"
    >
      {/* spine */}
      <span className="absolute inset-y-0 start-0 w-2 bg-black/10" />
      {isBundle && (
        <>
          <span className="absolute -end-3 top-3 h-[85%] w-full rounded-2xl bg-black/5" />
          <span className="absolute -end-1.5 top-1.5 h-[92%] w-full rounded-2xl bg-black/5" />
        </>
      )}
      {/* top row left empty: card badges (Sample / Coming soon / discount) overlay here */}
      <span className="h-4" />
      {/* Glyph scales with the cover width so 3-syllable words never wrap on small covers */}
      <span lang="ko" className="relative text-center text-[20cqw] leading-none font-bold tracking-tight whitespace-nowrap">
        {style.glyph}
      </span>
      <span dir="ltr" className="relative line-clamp-2 ps-2 text-[11px] leading-tight font-semibold">
        {product.title_en ?? product.title}
      </span>
    </div>
  );
}
