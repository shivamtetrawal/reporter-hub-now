import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function useActivityTracking() {
  const { user } = useAuth();
  const sessionIdRef = useRef<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!user) return;

    const startSession = async () => {
      const { data, error } = await supabase
        .from("user_activity")
        .insert({ user_id: user.id, session_start: new Date().toISOString() } as any)
        .select("id")
        .single();
      if (!error && data) {
        sessionIdRef.current = data.id;
      }
    };

    const updateSession = async () => {
      if (!sessionIdRef.current) return;
      const now = new Date();
      await supabase
        .from("user_activity")
        .update({ session_end: now.toISOString() } as any)
        .eq("id", sessionIdRef.current);
    };

    startSession();

    // Update session end every 30 seconds
    intervalRef.current = setInterval(updateSession, 30000);

    const handleBeforeUnload = () => {
      if (sessionIdRef.current) {
        const body = JSON.stringify({
          session_end: new Date().toISOString(),
        });
        // Use sendBeacon for reliability on page close
        navigator.sendBeacon?.(
          `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/user_activity?id=eq.${sessionIdRef.current}`,
          body
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        updateSession();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      updateSession();
      if (intervalRef.current) clearInterval(intervalRef.current);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user]);
}
