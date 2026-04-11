import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { InterstitialAd } from "@/components/ads/InterstitialAd";

export function RouteInterstitialAd() {
  const location = useLocation();
  const [trigger, setTrigger] = useState(0);
  const navCount = useRef(0);

  useEffect(() => {
    navCount.current += 1;
    // Show interstitial ad every 3 page navigations
    if (navCount.current > 1 && navCount.current % 3 === 0) {
      setTrigger(prev => prev + 1);
    }
  }, [location.pathname]);

  return <InterstitialAd trigger={trigger} />;
}
