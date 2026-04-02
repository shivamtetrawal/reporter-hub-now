import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { ActivityTracker } from "@/components/ActivityTracker";
import { SupportChat } from "@/components/SupportChat";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Explore from "./pages/Explore";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import PublicProfile from "./pages/PublicProfile";
import Upload from "./pages/Upload";
import AdminPanel from "./pages/AdminPanel";
import BureauPanel from "./pages/BureauPanel";
import StateBureauPanel from "./pages/StateBureauPanel";
import Settings from "./pages/Settings";
import NewsDetail from "./pages/NewsDetail";
import SubscriptionManagement from "./pages/SubscriptionManagement";
import TermsAndConditions from "./pages/TermsAndConditions";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import About from "./pages/About";
import HelpSupport from "./pages/HelpSupport";
import Channels from "./pages/Channels";
import ChannelUpload from "./pages/ChannelUpload";
import ChannelProfile from "./pages/ChannelProfile";
import ChannelPostDetail from "./pages/ChannelPostDetail";
import Reels from "./pages/Reels";
import UploadReel from "./pages/UploadReel";
import Library from "./pages/Library";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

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
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/:username" element={<PublicProfile />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/channels" element={<Channels />} />
            <Route path="/channel-upload" element={<ChannelUpload />} />
            <Route path="/channel/:username" element={<ChannelProfile />} />
            <Route path="/channel-post/:postId" element={<ChannelPostDetail />} />
            <Route path="/reels" element={<Reels />} />
            <Route path="/upload-reel" element={<UploadReel />} />
            <Route path="/library" element={<Library />} />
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
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
