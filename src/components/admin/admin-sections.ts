/**
 * The admin pages in groups, in the order they are shown: the panel lists them under these headings and each page's
 * nav shows its group (breadcrumb + the pages beside it), so settings are easy to find.
 */
export type AdminKey =
  | "products" | "courses" | "practice" | "vocabulary" | "orders" | "discounts"
  | "announcements" | "onboarding" | "cardImages" | "updates"
  | "korealife" | "music" | "podcasts" | "food" | "travel" | "culture" | "life" | "story"
  | "aipractice" | "knowledge" | "aiusage" | "aicredits"
  | "tickets" | "devices" | "storage" | "locks";

export type AdminPage = { key: AdminKey; href: string; label: string; fa: string };
export type AdminGroup = { key: string; label: string; fa: string; pages: AdminPage[] };

export const ADMIN_GROUPS: AdminGroup[] = [
  {
    key: "store",
    label: "Store & courses",
    fa: "فروشگاه و دوره‌ها",
    pages: [
      { key: "products", href: "/admin/products", label: "Products", fa: "محصولات" },
      { key: "courses", href: "/admin/courses", label: "Courses", fa: "دوره‌ها" },
      { key: "practice", href: "/admin/practice", label: "Practice", fa: "تمرین‌ها" },
      { key: "vocabulary", href: "/admin/vocabulary", label: "Vocabulary review", fa: "مرور واژگان" },
      { key: "orders", href: "/admin/orders", label: "Orders", fa: "سفارش‌ها" },
    ],
  },
  {
    key: "discounts",
    label: "Discounts & coupons",
    fa: "تخفیف‌ها و کوپن‌ها",
    pages: [{ key: "discounts", href: "/admin/discounts", label: "Discounts & coupons", fa: "تخفیف‌ها و کوپن‌ها" }],
  },
  {
    key: "content",
    label: "App content",
    fa: "محتوای اپ",
    pages: [
      { key: "announcements", href: "/admin/announcements", label: "Announcements", fa: "اطلاعیه‌ها" },
      { key: "onboarding", href: "/admin/onboarding", label: "Onboarding", fa: "اسلایدهای شروع" },
      { key: "cardImages", href: "/admin/card-images", label: "Card photos", fa: "عکس کارت‌ها" },
      { key: "updates", href: "/admin/updates", label: "Updates", fa: "به‌روزرسانی‌ها" },
    ],
  },
  {
    key: "harukorea",
    label: "HaruKorea",
    fa: "HaruKorea",
    pages: [
      { key: "korealife", href: "/admin/korea-life", label: "Overview", fa: "صفحه‌ی اصلی HaruKorea" },
      { key: "music", href: "/admin/music", label: "Music", fa: "موزیک" },
      { key: "podcasts", href: "/admin/podcasts", label: "Podcasts", fa: "پادکست" },
      { key: "food", href: "/admin/food", label: "Food", fa: "غذا" },
      { key: "travel", href: "/admin/travel", label: "Travel", fa: "سفر" },
      { key: "culture", href: "/admin/culture", label: "Culture", fa: "فرهنگ" },
      { key: "life", href: "/admin/life", label: "Life", fa: "زندگی" },
      { key: "story", href: "/admin/story", label: "Korea Story", fa: "کوریا استوری" },
    ],
  },
  {
    key: "ai",
    label: "AI Hub",
    fa: "هوش مصنوعی",
    pages: [
      { key: "aipractice", href: "/admin/ai-practice", label: "AI practice", fa: "تمرین‌های هوش مصنوعی" },
      { key: "knowledge", href: "/admin/knowledge", label: "Knowledge base (chat)", fa: "دانش‌نامه‌ی چت" },
      { key: "aiusage", href: "/admin/ai-usage", label: "AI usage & tokens", fa: "مصرف توکن هوش مصنوعی" },
      { key: "aicredits", href: "/admin/ai-credits", label: "Chatbot credit plans", fa: "پلن‌های اعتبار چت‌بات" },
    ],
  },
  {
    key: "support",
    label: "Support & system",
    fa: "پشتیبانی و سیستم",
    pages: [
      { key: "tickets", href: "/admin/tickets", label: "Tickets", fa: "تیکت‌ها" },
      { key: "devices", href: "/admin/devices", label: "Licences", fa: "لایسنس‌ها" },
      { key: "storage", href: "/admin/storage", label: "Storage", fa: "فضای ذخیره‌سازی" },
      { key: "locks", href: "/admin/locks", label: "Section locks", fa: "قفل بخش‌ها" },
    ],
  },
];

export function findAdminPage(key: AdminKey) {
  for (const group of ADMIN_GROUPS) {
    const page = group.pages.find((p) => p.key === key);
    if (page) return { group, page };
  }
  return null;
}
