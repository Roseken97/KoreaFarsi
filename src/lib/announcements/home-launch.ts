import type { Announcement } from "./types";

export const homeLaunchCard: Announcement = {
  id: "kf-home-launch",
  placement: "home",
  title: "اپلیکیشن در حال راه‌اندازی است",
  title_en: "The app is getting ready",
  body: "دوره‌ها به‌زودی شروع می‌شوند.",
  body_en: "Courses are starting soon.",
  href: null,
  image_url: "/announcements/home-launch-fa.webp",
  image_url_en: "/announcements/home-launch-en.webp",
  video_url: null,
  is_active: true,
  sort_order: 0,
};

export const homeLaunchNextCard: Announcement = {
  id: "kf-home-launch-next",
  placement: "home",
  title: "تا شروع دوره‌ها",
  title_en: "While courses get ready",
  body: "می‌تونی از دیکشنری کره‌ای برای پیدا کردن معنی واژه‌ها استفاده کنی.",
  body_en: "Look up a word in the Korean dictionary.",
  href: "/dictionary",
  image_url: null,
  video_url: null,
  is_active: true,
  sort_order: 1,
};
