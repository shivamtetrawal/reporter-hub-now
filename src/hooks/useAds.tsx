import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Ad {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  target_url: string;
  cta_label: string;
  placement: string[];
  is_free_users_only: boolean;
}

export function useAds(placement: string = "feed") {
  const { profile } = useAuth();
  const [ads, setAds] = useState<Ad[]>([]);

  const shouldShowAds = !profile || profile.role === "free" || !profile.role;

  useEffect(() => {
    if (!shouldShowAds) return;

    const fetchAds = async () => {
      const now = new Date().toISOString();
      const { data } = await supabase
        .from("ads")
        .select("id, title, description, image_url, target_url, cta_label, placement, is_free_users_only")
        .eq("active", true)
        .lte("start_date", now)
        .or(`end_date.is.null,end_date.gte.${now}`) as any;

      if (data) {
        const filtered = data.filter((ad: any) =>
          ad.placement?.includes(placement) || ad.placement?.includes("all")
        );
        // Shuffle
        for (let i = filtered.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [filtered[i], filtered[j]] = [filtered[j], filtered[i]];
        }
        setAds(filtered);
      }
    };
    fetchAds();
  }, [shouldShowAds, placement]);

  const getAdForIndex = (index: number): Ad | null => {
    if (!shouldShowAds || ads.length === 0) return null;
    return ads[index % ads.length];
  };

  return { ads, shouldShowAds, getAdForIndex };
}
