
-- Create a function to notify followers when a reporter publishes approved news
CREATE OR REPLACE FUNCTION public.notify_followers_on_news()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only notify when news is approved (status changes to approved)
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    INSERT INTO public.notifications (user_id, title, message, type, data)
    SELECT 
      f.follower_id,
      'New update from ' || p.full_name,
      NEW.caption,
      'new_content',
      jsonb_build_object('news_id', NEW.id, 'reporter_id', NEW.reporter_id, 'reporter_name', p.full_name)
    FROM public.follows f
    JOIN public.profiles p ON p.id = NEW.reporter_id
    WHERE f.following_id = NEW.reporter_id;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger on news table for approved content notifications
CREATE TRIGGER notify_followers_on_news_approved
AFTER INSERT OR UPDATE ON public.news
FOR EACH ROW
EXECUTE FUNCTION public.notify_followers_on_news();
