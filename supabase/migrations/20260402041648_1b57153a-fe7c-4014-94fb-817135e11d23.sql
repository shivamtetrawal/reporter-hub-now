
DROP POLICY IF EXISTS "Anyone can log impressions" ON public.ad_impressions;
DROP POLICY IF EXISTS "Anyone can log clicks" ON public.ad_clicks;

CREATE POLICY "Authenticated users can log impressions" ON public.ad_impressions FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can log clicks" ON public.ad_clicks FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
