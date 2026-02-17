
-- Create increment_views function for tracking news views
CREATE OR REPLACE FUNCTION public.increment_views(news_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.news SET views = COALESCE(views, 0) + 1 WHERE id = news_id;
END;
$$;
