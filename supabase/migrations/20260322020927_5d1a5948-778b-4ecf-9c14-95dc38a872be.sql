
-- Support chat messages table
CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  message text NOT NULL,
  sender_role text NOT NULL DEFAULT 'user', -- 'user' or 'admin'
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  read boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- Users can view their own messages
CREATE POLICY "Users can view own support messages"
ON public.support_messages FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- Users can send messages (as user)
CREATE POLICY "Users can send support messages"
ON public.support_messages FOR INSERT
TO authenticated
WITH CHECK (
  (sender_id = auth.uid() AND sender_role = 'user' AND user_id = auth.uid())
  OR (sender_id = auth.uid() AND sender_role = 'admin' AND has_role(auth.uid(), 'admin'::app_role))
);

-- Admins can update messages (mark read)
CREATE POLICY "Admins can update support messages"
ON public.support_messages FOR UPDATE
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;
