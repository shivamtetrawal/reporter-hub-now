
-- Add reporter-specific fields to profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS aadhar_number TEXT,
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS qualification TEXT,
  ADD COLUMN IF NOT EXISTS aadhar_front_url TEXT,
  ADD COLUMN IF NOT EXISTS aadhar_back_url TEXT;

-- Create referral_tracking table for detailed referral tracking
CREATE TABLE IF NOT EXISTS public.referral_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES public.profiles(id),
  referred_user_id UUID NOT NULL REFERENCES public.profiles(id),
  referral_type TEXT NOT NULL, -- 'reporter_signup', 'supporter_signup'
  referrer_role TEXT NOT NULL, -- role of referrer at time of referral
  referrer_commission NUMERIC NOT NULL DEFAULT 0,
  bureau_commission NUMERIC NOT NULL DEFAULT 0,
  bureau_id UUID REFERENCES public.profiles(id),
  state_bureau_commission NUMERIC NOT NULL DEFAULT 0,
  state_bureau_id UUID REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'pending', -- pending, paid, cancelled
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.referral_tracking ENABLE ROW LEVEL SECURITY;

-- RLS: Admins can manage all
CREATE POLICY "Admins can manage referral tracking" ON public.referral_tracking
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS: Users can view own referrals (as referrer)
CREATE POLICY "Users can view own referrals" ON public.referral_tracking
  FOR SELECT TO authenticated
  USING (referrer_id = auth.uid() OR bureau_id = auth.uid() OR state_bureau_id = auth.uid());

-- Create storage bucket for aadhar documents
INSERT INTO storage.buckets (id, name, public) VALUES ('aadhar-documents', 'aadhar-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policy: users can upload their own aadhar docs
CREATE POLICY "Users can upload own aadhar docs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'aadhar-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Storage policy: users can view own aadhar docs
CREATE POLICY "Users can view own aadhar docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'aadhar-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Storage policy: admins can view all aadhar docs
CREATE POLICY "Admins can view all aadhar docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'aadhar-documents' AND has_role(auth.uid(), 'admin'::app_role));
