
-- Add employment_id column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS employment_id text UNIQUE;

-- Function to generate unique employment ID
CREATE OR REPLACE FUNCTION public.generate_employment_id()
RETURNS text
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  prefix TEXT;
  result TEXT;
  role_val app_role;
BEGIN
  role_val := NEW.role;
  CASE role_val
    WHEN 'reporter' THEN prefix := 'RPT';
    WHEN 'bureau' THEN prefix := 'BRC';
    WHEN 'state_bureau' THEN prefix := 'SBC';
    WHEN 'admin' THEN prefix := 'ADM';
    ELSE RETURN NULL;
  END CASE;
  result := prefix || '-' || LPAD(FLOOR(RANDOM() * 999999 + 1)::text, 6, '0');
  RETURN result;
END;
$$;

-- Trigger to auto-generate employment_id on profile update when role changes to staff role
CREATE OR REPLACE FUNCTION public.set_employment_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  prefix TEXT;
  new_id TEXT;
  attempts INT := 0;
BEGIN
  -- Only generate if role is staff and no employment_id yet
  IF NEW.role IN ('reporter', 'bureau', 'state_bureau', 'admin') AND (NEW.employment_id IS NULL OR NEW.employment_id = '') THEN
    CASE NEW.role
      WHEN 'reporter' THEN prefix := 'RPT';
      WHEN 'bureau' THEN prefix := 'BRC';
      WHEN 'state_bureau' THEN prefix := 'SBC';
      WHEN 'admin' THEN prefix := 'ADM';
    END CASE;
    
    LOOP
      new_id := prefix || '-' || LPAD(FLOOR(RANDOM() * 999999 + 1)::text, 6, '0');
      BEGIN
        NEW.employment_id := new_id;
        EXIT;
      EXCEPTION WHEN unique_violation THEN
        attempts := attempts + 1;
        IF attempts > 10 THEN
          RAISE EXCEPTION 'Could not generate unique employment_id';
        END IF;
      END;
    END LOOP;
  END IF;
  
  -- Clear employment_id if role is free or paid
  IF NEW.role IN ('free', 'paid') THEN
    NEW.employment_id := NULL;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_set_employment_id ON public.profiles;
CREATE TRIGGER trigger_set_employment_id
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_employment_id();

-- Backfill existing staff profiles
UPDATE public.profiles SET employment_id = 'RPT-' || LPAD(FLOOR(RANDOM() * 999999 + 1)::text, 6, '0') WHERE role = 'reporter' AND employment_id IS NULL;
UPDATE public.profiles SET employment_id = 'BRC-' || LPAD(FLOOR(RANDOM() * 999999 + 1)::text, 6, '0') WHERE role = 'bureau' AND employment_id IS NULL;
UPDATE public.profiles SET employment_id = 'SBC-' || LPAD(FLOOR(RANDOM() * 999999 + 1)::text, 6, '0') WHERE role = 'state_bureau' AND employment_id IS NULL;
UPDATE public.profiles SET employment_id = 'ADM-' || LPAD(FLOOR(RANDOM() * 999999 + 1)::text, 6, '0') WHERE role = 'admin' AND employment_id IS NULL;
