-- Create storage bucket for news videos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('news-videos', 'news-videos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload videos
CREATE POLICY "Users can upload videos" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'news-videos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow public read access
CREATE POLICY "Public video access" ON storage.objects
FOR SELECT USING (bucket_id = 'news-videos');

-- Allow users to delete their own videos
CREATE POLICY "Users can delete own videos" ON storage.objects
FOR DELETE USING (
  bucket_id = 'news-videos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);