import { useEffect, useState } from "react";
import { Smartphone, X, Sparkles, Bell } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

const SESSION_KEY = "mss_coming_soon_dismissed";

export function ComingSoonModal() {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_KEY) === "1") return;

    // Read remote flag (defaults to enabled if missing)
    supabase
      .from("app_settings")
      .select("value")
      .eq("key", "mobile_app_coming_soon")
      .maybeSingle()
      .then(({ data }: any) => {
        const isOn = !data || String(data.value).toLowerCase() !== "false";
        setEnabled(isOn);
        if (isOn) setOpen(true);
      });
  }, []);

  const close = () => {
    sessionStorage.setItem(SESSION_KEY, "1");
    setOpen(false);
  };

  if (!enabled) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={close}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl overflow-hidden bg-gradient-to-br from-primary via-primary to-primary/70 text-primary-foreground shadow-2xl"
          >
            {/* Close */}
            <button
              onClick={close}
              aria-label="Close"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>

            {/* Decorative blobs */}
            <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-20 -right-12 w-56 h-56 rounded-full bg-white/15 blur-3xl pointer-events-none" />

            <div className="relative px-7 pt-10 pb-7 text-center">
              <motion.div
                animate={{ rotate: [0, -6, 6, -4, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="mx-auto w-24 h-24 rounded-3xl bg-white/15 backdrop-blur flex items-center justify-center mb-5 shadow-lg"
              >
                <Smartphone className="w-12 h-12 text-white" strokeWidth={1.6} />
              </motion.div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider mb-3">
                <Sparkles className="w-3 h-3" /> Coming soon
              </div>

              <h2 className="text-2xl font-extrabold leading-tight mb-2">
                Our Mobile App is Almost Here!
              </h2>
              <p className="text-sm text-white/85 leading-relaxed mb-6">
                Watch, create and share videos on the go. The native Android &amp; iOS apps are launching very soon — stay tuned!
              </p>

              <div className="grid grid-cols-2 gap-2.5 mb-6">
                <div className="rounded-xl bg-white/10 px-3 py-3 text-left">
                  <p className="text-[10px] uppercase tracking-wider opacity-75 font-semibold">Faster</p>
                  <p className="text-sm font-bold">Native uploads</p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-3 text-left">
                  <p className="text-[10px] uppercase tracking-wider opacity-75 font-semibold">Notifications</p>
                  <p className="text-sm font-bold">Never miss out</p>
                </div>
              </div>

              <button
                onClick={close}
                className="w-full h-11 rounded-full bg-white text-primary font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/95 transition-colors shadow-md"
              >
                <Bell className="w-4 h-4" /> Got it, notify me
              </button>
              <button
                onClick={close}
                className="mt-3 text-xs text-white/70 hover:text-white transition-colors"
              >
                Continue to web app
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}