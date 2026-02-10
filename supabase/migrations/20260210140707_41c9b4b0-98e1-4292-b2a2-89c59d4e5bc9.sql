
-- Update is_bureau_for_district to also match state_bureau role (they manage by state, not district)
CREATE OR REPLACE FUNCTION public.is_bureau_for_district(_user_id uuid, _district text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = _user_id 
    AND (
      (role = 'bureau' AND district = _district)
      OR (role = 'state_bureau' AND state = _district)
    )
  )
$function$;

-- Allow state_bureau to view pending news from their state
DROP POLICY IF EXISTS "Approved news viewable by everyone" ON public.news;
CREATE POLICY "Approved news viewable by everyone" ON public.news
FOR SELECT USING (
  (status = 'approved'::approval_status) 
  OR (reporter_id = auth.uid()) 
  OR has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'bureau'::app_role)
  OR has_role(auth.uid(), 'state_bureau'::app_role)
);

-- Allow state_bureau to update/approve news from their state
CREATE POLICY "State bureau can approve state news" ON public.news
FOR UPDATE USING (
  has_role(auth.uid(), 'state_bureau'::app_role) 
  AND state = (SELECT p.state FROM public.profiles p WHERE p.id = auth.uid())
);

-- Allow state_bureau to update profiles (reporters in their state) role to reporter/bureau only
CREATE POLICY "State bureau can update state reporters" ON public.profiles
FOR UPDATE USING (
  has_role(auth.uid(), 'state_bureau'::app_role)
  AND state = (SELECT p.state FROM public.profiles p WHERE p.id = auth.uid())
  AND role IN ('reporter'::app_role, 'bureau'::app_role)
);
