
-- 1. Downgrade all elevated roles to "channel" (keep their content)
UPDATE public.profiles
SET role = 'channel'::public.app_role
WHERE role IN ('reporter'::public.app_role, 'bureau'::public.app_role, 'state_bureau'::public.app_role, 'paid'::public.app_role);

-- 2. Mirror role change in user_roles table if it exists
UPDATE public.user_roles
SET role = 'channel'::public.app_role
WHERE role IN ('reporter'::public.app_role, 'bureau'::public.app_role, 'state_bureau'::public.app_role, 'paid'::public.app_role);

-- 3. Raise storage bucket file size limits to 5GB (5 * 1024^3 bytes)
UPDATE storage.buckets
SET file_size_limit = 5368709120
WHERE id IN ('news-videos', 'channel-content', 'reels');

-- 4. Ensure buckets are public for serving
UPDATE storage.buckets
SET public = true
WHERE id IN ('news-videos', 'channel-content', 'reels');

-- 5. App settings: enable coming-soon banner flag
INSERT INTO public.app_settings (key, value)
VALUES ('mobile_app_coming_soon', 'true')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
