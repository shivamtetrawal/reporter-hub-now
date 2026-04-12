
-- Add video_url and ad_format to ads table
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS ad_format text DEFAULT 'landscape';

-- Create app_settings table for site-wide config
CREATE TABLE IF NOT EXISTS public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read settings" ON public.app_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage settings" ON public.app_settings FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default interstitial frequency
INSERT INTO public.app_settings (key, value) VALUES ('interstitial_frequency', '3') ON CONFLICT (key) DO NOTHING;
