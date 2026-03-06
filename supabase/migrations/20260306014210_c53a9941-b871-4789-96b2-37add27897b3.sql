
-- Trigger: notify admins, bureau chiefs, and state bureaus when a new user signs up
CREATE OR REPLACE FUNCTION public.notify_admins_on_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Notify all admins
  INSERT INTO public.notifications (user_id, title, message, type, data)
  SELECT p.id, 'New user joined: ' || NEW.full_name,
    'Role: ' || NEW.role || ' | State: ' || COALESCE(NEW.state, 'N/A') || ' | District: ' || COALESCE(NEW.district, 'N/A'),
    'new_user',
    jsonb_build_object('new_user_id', NEW.id, 'role', NEW.role, 'state', NEW.state, 'district', NEW.district)
  FROM public.profiles p WHERE p.role = 'admin';

  -- Notify bureau chiefs in the same district
  IF NEW.district IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, data)
    SELECT p.id, 'New user in your district: ' || NEW.full_name,
      'Role: ' || NEW.role || ' | District: ' || NEW.district,
      'new_user',
      jsonb_build_object('new_user_id', NEW.id, 'role', NEW.role, 'district', NEW.district)
    FROM public.profiles p WHERE p.role = 'bureau' AND p.district = NEW.district AND p.id != NEW.id;
  END IF;

  -- Notify state bureau chiefs in the same state
  IF NEW.state IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, data)
    SELECT p.id, 'New user in your state: ' || NEW.full_name,
      'Role: ' || NEW.role || ' | State: ' || NEW.state,
      'new_user',
      jsonb_build_object('new_user_id', NEW.id, 'role', NEW.role, 'state', NEW.state)
    FROM public.profiles p WHERE p.role = 'state_bureau' AND p.state = NEW.state AND p.id != NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_new_user_notify
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.notify_admins_on_new_user();

-- Trigger: notify admins, bureau chiefs, and state bureaus when new news is submitted for approval
CREATE OR REPLACE FUNCTION public.notify_admins_on_new_news()
RETURNS TRIGGER AS $$
DECLARE
  reporter_name TEXT;
  reporter_category TEXT;
  reporter_state TEXT;
  reporter_district TEXT;
BEGIN
  -- Only on new insert with pending status
  IF NEW.status = 'pending' THEN
    SELECT full_name, category, state, district INTO reporter_name, reporter_category, reporter_state, reporter_district
    FROM public.profiles WHERE id = NEW.reporter_id;

    -- Notify all admins
    INSERT INTO public.notifications (user_id, title, message, type, data)
    SELECT p.id, 'New video for approval from ' || COALESCE(reporter_name, 'Unknown'),
      'Category: ' || COALESCE(reporter_category, NEW.category::text) || ' | ' || COALESCE(NEW.state, 'N/A') || ', ' || COALESCE(NEW.city, 'N/A'),
      'new_video',
      jsonb_build_object('news_id', NEW.id, 'reporter_id', NEW.reporter_id, 'category', NEW.category, 'state', NEW.state)
    FROM public.profiles p WHERE p.role = 'admin';

    -- Notify bureau chief for the district
    IF NEW.city IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, message, type, data)
      SELECT p.id, 'New video for approval in your district',
        COALESCE(reporter_name, 'Reporter') || ' | ' || NEW.category || ' | ' || COALESCE(NEW.city, ''),
        'new_video',
        jsonb_build_object('news_id', NEW.id, 'reporter_id', NEW.reporter_id)
      FROM public.profiles p WHERE p.role = 'bureau' AND p.district = NEW.city AND p.id != NEW.reporter_id;
    END IF;

    -- Notify state bureau chief
    IF NEW.state IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, message, type, data)
      SELECT p.id, 'New video for approval in your state',
        COALESCE(reporter_name, 'Reporter') || ' | ' || NEW.category || ' | ' || COALESCE(NEW.state, ''),
        'new_video',
        jsonb_build_object('news_id', NEW.id, 'reporter_id', NEW.reporter_id)
      FROM public.profiles p WHERE p.role = 'state_bureau' AND p.state = NEW.state AND p.id != NEW.reporter_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_new_news_notify
AFTER INSERT ON public.news
FOR EACH ROW EXECUTE FUNCTION public.notify_admins_on_new_news();
