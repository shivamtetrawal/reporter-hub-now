import { useActivityTracking } from "@/hooks/useActivityTracking";

export function ActivityTracker() {
  useActivityTracking();
  return null;
}
