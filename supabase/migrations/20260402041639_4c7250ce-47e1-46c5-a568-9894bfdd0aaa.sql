
-- Ads table
CREATE TABLE public.ads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  target_url TEXT NOT NULL,
  cta_label TEXT DEFAULT 'Learn More',
  placement TEXT[] DEFAULT '{feed}'::text[],
  audience_type TEXT DEFAULT 'free_only',
  is_free_users_only BOOLEAN DEFAULT true,
  start_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE,
  active BOOLEAN DEFAULT true,
  impressions INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Ad impressions tracking
CREATE TABLE public.ad_impressions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ad_id UUID REFERENCES public.ads(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Ad clicks tracking
CREATE TABLE public.ad_clicks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ad_id UUID REFERENCES public.ads(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Watch history table
CREATE TABLE public.watch_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content_id TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'news',
  watched_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  watch_duration INTEGER DEFAULT 0,
  UNIQUE(user_id, content_id, content_type)
);

-- Saved/bookmarked items
CREATE TABLE public.saved_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content_id TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'news',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, content_id, content_type)
);

-- RLS for ads
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_impressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;

-- Ads viewable by everyone (active ones)
CREATE POLICY "Active ads viewable by everyone" ON public.ads FOR SELECT USING (active = true OR has_role(auth.uid(), 'admin'));
-- Admins can manage ads
CREATE POLICY "Admins can manage ads" ON public.ads FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Ad impressions: anyone can insert, admins can view
CREATE POLICY "Anyone can log impressions" ON public.ad_impressions FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view impressions" ON public.ad_impressions FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Ad clicks: anyone can insert, admins can view
CREATE POLICY "Anyone can log clicks" ON public.ad_clicks FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view clicks" ON public.ad_clicks FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Watch history: users manage own
CREATE POLICY "Users can manage own history" ON public.watch_history FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all history" ON public.watch_history FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Saved items: users manage own
CREATE POLICY "Users can manage own saved items" ON public.saved_items FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Storage bucket for ad images
INSERT INTO storage.buckets (id, name, public) VALUES ('ad-images', 'ad-images', true);
CREATE POLICY "Admins can upload ad images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'ad-images' AND has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view ad images" ON storage.objects FOR SELECT USING (bucket_id = 'ad-images');
