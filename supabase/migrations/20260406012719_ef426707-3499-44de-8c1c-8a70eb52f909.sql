
-- Create banners storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('banners', 'banners', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view banner files
CREATE POLICY "Public banner access" ON storage.objects FOR SELECT USING (bucket_id = 'banners');

-- Allow authenticated users to upload their own banners
CREATE POLICY "Users can upload banners" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'banners' AND auth.uid() IS NOT NULL);

-- Allow users to update their own banners
CREATE POLICY "Users can update own banners" ON storage.objects FOR UPDATE USING (bucket_id = 'banners' AND auth.uid() IS NOT NULL);

-- Allow users to delete their own banners
CREATE POLICY "Users can delete own banners" ON storage.objects FOR DELETE USING (bucket_id = 'banners' AND auth.uid() IS NOT NULL);
