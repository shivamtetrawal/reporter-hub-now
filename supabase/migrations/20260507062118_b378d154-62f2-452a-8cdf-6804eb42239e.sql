DROP POLICY IF EXISTS "Users can upload videos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own videos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own videos" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own videos" ON storage.objects;
DROP POLICY IF EXISTS "Users upload reels to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own reels" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own reels" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own reels" ON storage.objects;
DROP POLICY IF EXISTS "Users upload channel-content to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Users update own channel-content" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own channel-content" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own channel-content" ON storage.objects;

CREATE POLICY "Users can view own videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'news-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can upload videos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'news-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update own videos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'news-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'news-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete own videos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'news-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can view own reels"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'reels'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users upload reels to own folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'reels'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update own reels"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'reels'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'reels'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete own reels"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'reels'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can view own channel-content"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'channel-content'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users upload channel-content to own folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'channel-content'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users update own channel-content"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'channel-content'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'channel-content'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users delete own channel-content"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'channel-content'
  AND (storage.foldername(name))[1] = auth.uid()::text
);