-- Add Germany, Finland and the Republic of Ireland as study destinations.
alter type public.destination add value if not exists 'germany';
alter type public.destination add value if not exists 'finland';
alter type public.destination add value if not exists 'ireland';
