-- Allow anonymous users to insert ad impressions
CREATE POLICY "Anyone can log impressions"
ON public.ad_impressions
FOR INSERT
TO public
WITH CHECK (true);

-- Allow anonymous users to insert ad clicks  
CREATE POLICY "Anyone can log clicks"
ON public.ad_clicks
FOR INSERT
TO public
WITH CHECK (true);
