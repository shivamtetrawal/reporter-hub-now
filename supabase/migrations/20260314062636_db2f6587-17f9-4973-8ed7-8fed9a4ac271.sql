-- Add two new news categories: social and administration
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'social';
ALTER TYPE public.news_category ADD VALUE IF NOT EXISTS 'administration';