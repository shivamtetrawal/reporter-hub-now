import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { useAds } from "@/hooks/useAds";
import { AdCard } from "./AdCard";
import { AnimatePresence, motion } from "framer-motion";

interface InterstitialAdProps {
  trigger: number;
}

export function InterstitialAd({ trigger }: InterstitialAdProps) {
  const { ads, shouldShowAds } = useAds("interstitial");
  const [visible, setVisible] = useState(false);
  const [adIndex, setAdIndex] = useState(0);
  const [lastTrigger, setLastTrigger] = useState(0);

  useEffect(() => {
    if (!shouldShowAds || ads.length === 0 || trigger === 0 || trigger === lastTrigger) return;
    setLastTrigger(trigger);
    setAdIndex(prev => (prev + 1) % ads.length);
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 10000);
    return () => clearTimeout(timer);
  }, [trigger, shouldShowAds, ads.length, lastTrigger]);

  if (!shouldShowAds || ads.length === 0) return null;

  const currentAd = ads[adIndex];
  const format = (currentAd as any)?.ad_format || "landscape";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setVisible(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className={`relative w-full ${format === "portrait" || format === "full_page" ? "max-w-sm" : "max-w-lg"}`}
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setVisible(false)}
              className="absolute -top-12 right-0 p-2.5 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors z-10 backdrop-blur-sm"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-card rounded-2xl overflow-hidden shadow-2xl">
              <AdCard ad={currentAd} variant="feed" onClose={() => setVisible(false)} showClose={false} />
            </div>
            <p className="text-center text-white/40 text-[10px] mt-2">Ad closes automatically • Tap outside to dismiss</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
