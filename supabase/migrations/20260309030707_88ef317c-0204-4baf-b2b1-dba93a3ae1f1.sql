
-- Create channel_posts table
CREATE TABLE public.channel_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_type TEXT NOT NULL DEFAULT 'video' CHECK (post_type IN ('video', 'image', 'text')),
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT,
  image_urls TEXT[] DEFAULT '{}',
  content TEXT,
  thumbnail_url TEXT,
  category TEXT,
  tags TEXT[] DEFAULT '{}',
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  status public.approval_status DEFAULT 'pending',
  approved_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create channel_subscriptions table
CREATE TABLE public.channel_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subscriber_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(subscriber_id, channel_id)
);

-- Create channel_post_likes table
CREATE TABLE public.channel_post_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.channel_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id)
);

-- Enable RLS
ALTER TABLE public.channel_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_post_likes ENABLE ROW LEVEL SECURITY;

-- RLS: channel_posts
CREATE POLICY "Approved channel posts viewable by everyone" ON public.channel_posts
  FOR SELECT USING (
    status = 'approved' 
    OR channel_id = auth.uid() 
    OR has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'bureau')
    OR has_role(auth.uid(), 'state_bureau')
  );

CREATE POLICY "Channel owners can insert posts" ON public.channel_posts
  FOR INSERT WITH CHECK (auth.uid() = channel_id AND has_role(auth.uid(), 'channel'));

CREATE POLICY "Channel owners can update own posts" ON public.channel_posts
  FOR UPDATE USING (auth.uid() = channel_id);

CREATE POLICY "Admins can manage all channel posts" ON public.channel_posts
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: channel_subscriptions
CREATE POLICY "Subscriptions viewable by everyone" ON public.channel_subscriptions
  FOR SELECT USING (true);

CREATE POLICY "Users can subscribe" ON public.channel_subscriptions
  FOR INSERT WITH CHECK (auth.uid() = subscriber_id);

CREATE POLICY "Users can unsubscribe" ON public.channel_subscriptions
  FOR DELETE USING (auth.uid() = subscriber_id);

-- RLS: channel_post_likes
CREATE POLICY "Likes viewable by everyone" ON public.channel_post_likes
  FOR SELECT USING (true);

CREATE POLICY "Users can like posts" ON public.channel_post_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike posts" ON public.channel_post_likes
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger to update likes count
CREATE OR REPLACE FUNCTION public.handle_channel_post_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.channel_posts SET likes = likes + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.channel_posts SET likes = likes - 1 WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER on_channel_post_like
  AFTER INSERT OR DELETE ON public.channel_post_likes
  FOR EACH ROW EXECUTE FUNCTION handle_channel_post_like();

-- Trigger to increment views
CREATE OR REPLACE FUNCTION public.increment_channel_post_views(post_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.channel_posts SET views = COALESCE(views, 0) + 1 WHERE id = post_id;
END;
$$;

-- Trigger to update updated_at
CREATE TRIGGER update_channel_posts_updated_at
  BEFORE UPDATE ON public.channel_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Notify admins on new channel post
CREATE OR REPLACE FUNCTION public.notify_admins_on_channel_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  channel_name TEXT;
BEGIN
  IF NEW.status = 'pending' THEN
    SELECT full_name INTO channel_name FROM public.profiles WHERE id = NEW.channel_id;
    
    INSERT INTO public.notifications (user_id, title, message, type, data)
    SELECT p.id, 'New channel post for approval',
      COALESCE(channel_name, 'Channel') || ' posted: ' || NEW.title,
      'new_channel_post',
      jsonb_build_object('post_id', NEW.id, 'channel_id', NEW.channel_id, 'post_type', NEW.post_type)
    FROM public.profiles p WHERE p.role = 'admin';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_new_channel_post
  AFTER INSERT ON public.channel_posts
  FOR EACH ROW EXECUTE FUNCTION notify_admins_on_channel_post();

-- Enable realtime for channel_posts
ALTER PUBLICATION supabase_realtime ADD TABLE public.channel_posts;

-- Create storage bucket for channel content
INSERT INTO storage.buckets (id, name, public) VALUES ('channel-content', 'channel-content', true);

-- Storage RLS for channel-content bucket
CREATE POLICY "Anyone can view channel content" ON storage.objects
  FOR SELECT USING (bucket_id = 'channel-content');

CREATE POLICY "Channel owners can upload content" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'channel-content' AND auth.uid() IS NOT NULL);

CREATE POLICY "Channel owners can delete own content" ON storage.objects
  FOR DELETE USING (bucket_id = 'channel-content' AND auth.uid() IS NOT NULL);
