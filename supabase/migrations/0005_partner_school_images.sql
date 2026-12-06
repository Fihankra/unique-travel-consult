-- Front (campus) photo for partner schools, shown on the partner universities page.
alter table public.partner_schools
  add column image_path text,     -- in the public `site-assets` bucket
  add column image_credit text;   -- photographer / licence, when the photo's licence requires attribution
