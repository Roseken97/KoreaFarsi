# Content backup — 2026-11-09

`content.json`: every row of the content tables (courses, course_units, course_lessons, products,
announcements, onboarding_slides, site_copy), exported from Supabase and checksum-verified against the live DB.

Not included (on purpose): personal user data (profiles, licences, progress, purchases, tickets…) and
Supabase Storage files (videos/images). Back those up from the Supabase dashboard.
Schema: `supabase/migrations/` rebuilds every table.
