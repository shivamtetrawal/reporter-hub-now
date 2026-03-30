
-- Create reels table
CREATE TABLE public.reels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT,
  description TEXT,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  tags TEXT[] DEFAULT '{}',
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  status approval_status DEFAULT 'approved',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reels ENABLE ROW LEVEL SECURITY;

-- Everyone can view approved reels
CREATE POLICY "Approved reels viewable by everyone"
  ON public.reels FOR SELECT
  TO public
  USING (status = 'approved' OR user_id = auth.uid() OR has_role(auth.uid(), 'admin'));

-- Allowed roles can insert reels
CREATE POLICY "Allowed roles can insert reels"
  ON public.reels FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND (
      has_role(auth.uid(), 'paid') OR
      has_role(auth.uid(), 'reporter') OR
      has_role(auth.uid(), 'channel') OR
      has_role(auth.uid(), 'bureau') OR
      has_role(auth.uid(), 'state_bureau') OR
      has_role(auth.uid(), 'admin')
    )
  );

-- Users can update own reels
CREATE POLICY "Users can update own reels"
  ON public.reels FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can manage all reels
CREATE POLICY "Admins can manage all reels"
  ON public.reels FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Create reels likes table
CREATE TABLE public.reel_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reel_id UUID NOT NULL REFERENCES public.reels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(reel_id, user_id)
);

ALTER TABLE public.reel_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reel likes viewable by everyone"
  ON public.reel_likes FOR SELECT TO public USING (true);

CREATE POLICY "Users can like reels"
  ON public.reel_likes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike reels"
  ON public.reel_likes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Trigger to auto-increment/decrement likes
CREATE OR REPLACE FUNCTION public.handle_reel_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.reels SET likes = COALESCE(likes, 0) + 1 WHERE id = NEW.reel_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.reels SET likes = COALESCE(likes, 0) - 1 WHERE id = OLD.reel_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER on_reel_like
  AFTER INSERT OR DELETE ON public.reel_likes
  FOR EACH ROW EXECUTE FUNCTION public.handle_reel_like();

-- Increment views function
CREATE OR REPLACE FUNCTION public.increment_reel_views(reel_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.reels SET views = COALESCE(views, 0) + 1 WHERE id = reel_id;
END;
$$;

-- Create storage bucket for reels
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('reels', 'reels', true, 524288000);

-- Storage policies
CREATE POLICY "Anyone can view reels" ON storage.objects FOR SELECT TO public USING (bucket_id = 'reels');
CREATE POLICY "Authenticated users can upload reels" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'reels');
CREATE POLICY "Users can update own reels" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can delete own reels" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.reels;
