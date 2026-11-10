-- HaruKorea (formerly Korea Life): three more sections — music, podcast, Korea Story.
alter table public.korea_life_posts drop constraint if exists korea_life_posts_category_check;
alter table public.korea_life_posts
  add constraint korea_life_posts_category_check
  check (category in ('culture', 'travel', 'food', 'life', 'music', 'podcast', 'story'));
