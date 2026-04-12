import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { InterstitialAd } from "@/components/ads/InterstitialAd";

export function RouteInterstitialAd() {
  const location = useLocation();
  const [trigger, setTrigger] = useState(0);
  const [frequency, setFrequency] = useState(3);
  const navCount = useRef(0);

  // Fetch configurable frequency
  useEffect(() => {
    const fetchFreq = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "interstitial_frequency")
        .maybeSingle() as any;
      if (data?.value) setFrequency(parseInt(data.value, 10) || 3);
    };
    fetchFreq();
  }, []);

  useEffect(() => {
    navCount.current += 1;
    if (navCount.current > 1 && navCount.current % frequency === 0) {
      setTrigger(prev => prev + 1);
    }
  }, [location.pathname, frequency]);

  return <InterstitialAd trigger={trigger} />;
}
