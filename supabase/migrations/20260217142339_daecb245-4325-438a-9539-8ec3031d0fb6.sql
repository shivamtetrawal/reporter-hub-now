-- Add new news categories
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'food';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'shops';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'political';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'adhyatm';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'riktiyan';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'tour_and_travels';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'online_services';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'motivation';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'bhakti';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'yatra';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'dharm';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'lok_sanskriti';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'art';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'comedy';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'science';