import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { ActivityTracker } from "@/components/ActivityTracker";
import { SupportChat } from "@/components/SupportChat";
import { RouteInterstitialAd } from "@/components/ads/RouteInterstitialAd";
import { ComingSoonModal } from "@/components/ComingSoonModal";
import { lazy, Suspense } from "react";

// Lazy load all pages for code splitting
const Home = lazy(() => import("./pages/Home"));
const Auth = lazy(() => import("./pages/Auth"));
const Explore = lazy(() => import("./pages/Explore"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Profile = lazy(() => import("./pages/Profile"));
const PublicProfile = lazy(() => import("./pages/PublicProfile"));
const Upload = lazy(() => import("./pages/Upload"));
const UploadVideo = lazy(() => import("./pages/UploadVideo"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const BureauPanel = lazy(() => import("./pages/BureauPanel"));
const StateBureauPanel = lazy(() => import("./pages/StateBureauPanel"));
const Settings = lazy(() => import("./pages/Settings"));
const NewsDetail = lazy(() => import("./pages/NewsDetail"));
const SubscriptionManagement = lazy(() => import("./pages/SubscriptionManagement"));
const TermsAndConditions = lazy(() => import("./pages/TermsAndConditions"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const About = lazy(() => import("./pages/About"));
const HelpSupport = lazy(() => import("./pages/HelpSupport"));
const Channels = lazy(() => import("./pages/Channels"));
const ChannelUpload = lazy(() => import("./pages/ChannelUpload"));
const ChannelProfile = lazy(() => import("./pages/ChannelProfile"));
const ChannelPostDetail = lazy(() => import("./pages/ChannelPostDetail"));
const Reels = lazy(() => import("./pages/Reels"));
const UploadReel = lazy(() => import("./pages/UploadReel"));
const Library = lazy(() => import("./pages/Library"));
const ReferralDashboard = lazy(() => import("./pages/ReferralDashboard"));
const CompleteProfile = lazy(() => import("./pages/CompleteProfile"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-3 border-primary border-t-transparent animate-spin" />
        <p className="text-xs text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <TooltipProvider>
      <AuthProvider>
        <ActivityTracker />
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <SupportChat />
          <RouteInterstitialAd />
          <ComingSoonModal />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/complete-profile" element={<CompleteProfile />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/:username" element={<PublicProfile />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/upload-video" element={<UploadVideo />} />
              <Route path="/channels" element={<Channels />} />
              <Route path="/channel-upload" element={<ChannelUpload />} />
              <Route path="/channel/:username" element={<ChannelProfile />} />
              <Route path="/channel-post/:postId" element={<ChannelPostDetail />} />
              <Route path="/reels" element={<Reels />} />
              <Route path="/upload-reel" element={<UploadReel />} />
              <Route path="/library" element={<Library />} />
              <Route path="/referrals" element={<ReferralDashboard />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/bureau" element={<BureauPanel />} />
              <Route path="/state-bureau" element={<StateBureauPanel />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/settings/subscription" element={<SubscriptionManagement />} />
              <Route path="/settings/terms" element={<TermsAndConditions />} />
              <Route path="/settings/privacy" element={<PrivacyPolicy />} />
              <Route path="/settings/about" element={<About />} />
              <Route path="/settings/help" element={<HelpSupport />} />
              <Route path="/news/:id" element={<NewsDetail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
