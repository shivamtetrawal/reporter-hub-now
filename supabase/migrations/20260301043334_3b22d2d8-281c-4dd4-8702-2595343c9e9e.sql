
CREATE OR REPLACE FUNCTION public.increment_payout(target_id uuid, payout_amount numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.profiles
  SET 
    pending_payout = COALESCE(pending_payout, 0) + payout_amount,
    total_earnings = COALESCE(total_earnings, 0) + payout_amount
  WHERE id = target_id;
END;
$$;
