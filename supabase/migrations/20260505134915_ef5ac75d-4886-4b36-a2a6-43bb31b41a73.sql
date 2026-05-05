
-- Harden storage RLS: remove broad listing policies (public URLs still work for public buckets via /object/public endpoint)
DROP POLICY IF EXISTS "Public video access" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view channel content" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view reels" ON storage.objects;
DROP POLICY IF EXISTS "Public banner access" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view ad images" ON storage.objects;
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;

-- Tighten INSERT/UPDATE/DELETE on user-folder buckets
DROP POLICY IF EXISTS "Authenticated users can upload reels" ON storage.objects;
CREATE POLICY "Users upload reels to own folder" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Channel owners can upload content" ON storage.objects;
DROP POLICY IF EXISTS "Channel owners can delete own content" ON storage.objects;
CREATE POLICY "Users upload channel-content to own folder" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'channel-content' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own channel-content" ON storage.objects FOR DELETE
  USING (bucket_id = 'channel-content' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users update own channel-content" ON storage.objects FOR UPDATE
  USING (bucket_id = 'channel-content' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can upload banners" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own banners" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own banners" ON storage.objects;
CREATE POLICY "Users upload banners own folder" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'banners' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users update own banners" ON storage.objects FOR UPDATE
  USING (bucket_id = 'banners' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own banners" ON storage.objects FOR DELETE
  USING (bucket_id = 'banners' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Comments table for channel posts and reels (universal)
CREATE TABLE IF NOT EXISTS public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id uuid NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('channel_post','news','reel')),
  user_id uuid NOT NULL,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_post_comments_content ON public.post_comments(content_type, content_id, created_at DESC);
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comments viewable by everyone" ON public.post_comments FOR SELECT USING (true);
CREATE POLICY "Users can create comments" ON public.post_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON public.post_comments FOR DELETE USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.post_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.channel_post_likes;

-- Tighten ad logging: remove anonymous inserts (keep authenticated)
DROP POLICY IF EXISTS "Anyone can log clicks" ON public.ad_clicks;
DROP POLICY IF EXISTS "Anyone can log impressions" ON public.ad_impressions;
