import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Settings,
  LogOut,
  Edit,
  Share2,
  Gift,
  TrendingUp,
  Video,
  Heart,
  Users,
  ChevronRight,
  Crown,
  Shield,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { NewsFeed } from "@/components/news/NewsFeed";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const [showPosts, setShowPosts] = useState(true);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  if (!user || !profile) {
    return (
      <AppLayout headerTitle="Profile">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <p className="text-muted-foreground mb-4">Please sign in to view your profile</p>
          <Button onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  const isReporter = ["reporter", "bureau", "admin"].includes(profile.role);

  const stats = [
    { label: "Posts", value: 0, icon: Video },
    { label: "Likes", value: 0, icon: Heart },
    { label: "Followers", value: 0, icon: Users },
  ];

  const roleColors: Record<string, string> = {
    free: "bg-muted text-muted-foreground",
    paid: "bg-gradient-news text-white",
    reporter: "bg-gradient-breaking text-white",
    bureau: "bg-news-purple text-white",
    admin: "bg-news-gold text-black",
  };

  const roleLabels: Record<string, string> = {
    free: "Free User",
    paid: "Premium",
    reporter: "Reporter",
    bureau: "Bureau Chief",
    admin: "Admin",
  };

  return (
    <AppLayout headerTitle="Profile" showSearch={false}>
      <div className="pb-8">
        {/* Profile Header */}
        <div className="relative">
          {/* Cover */}
          <div className="h-24 bg-gradient-breaking" />

          {/* Avatar */}
          <div className="px-4">
            <div className="relative -mt-12 flex items-end gap-4">
              <Avatar className="w-24 h-24 border-4 border-background">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/20 text-primary text-2xl font-headline">
                  {profile.full_name.charAt(0)}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 pb-2">
                <div className="flex items-center gap-2">
                  <h1 className="font-headline text-xl">{profile.full_name}</h1>
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", roleColors[profile.role])}>
                    {roleLabels[profile.role]}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">@{profile.username}</p>
              </div>

              <Button variant="outline" size="sm" className="mb-2">
                <Edit className="w-4 h-4 mr-1" />
                Edit
              </Button>
            </div>

            {/* Location & Category */}
            {profile.state && (
              <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
                <span>{profile.district}, {profile.state}</span>
                {profile.category && (
                  <>
                    <span>•</span>
                    <CategoryBadge category={profile.category} size="sm" />
                  </>
                )}
              </div>
            )}

            {/* Stats */}
            <div className="flex items-center gap-6 mt-4">
              {stats.map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-headline text-xl">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <Separator className="my-6" />

        {/* Reporter Dashboard */}
        {isReporter && (
          <div className="px-4 mb-6">
            <h2 className="font-headline text-lg mb-3">Reporter Dashboard</h2>
            <div className="grid grid-cols-2 gap-3">
              <Card className="glass border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-news-gold/20 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-news-gold" />
                    </div>
                    <div>
                      <p className="text-2xl font-headline">₹{profile.total_earnings || 0}</p>
                      <p className="text-xs text-muted-foreground">Total Earnings</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Gift className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium truncate">{profile.referral_code}</p>
                      <p className="text-xs text-muted-foreground">Referral Code</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Menu Items */}
        <div className="px-4 space-y-2">
          {profile.role === "admin" && (
            <button
              onClick={() => navigate("/admin")}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-card hover:bg-card/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-news-gold" />
                <span className="font-medium">Admin Panel</span>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          )}

          {profile.role === "bureau" && (
            <button
              onClick={() => navigate("/bureau")}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-card hover:bg-card/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-news-purple" />
                <span className="font-medium">Bureau Panel</span>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          )}

          {profile.role === "free" && (
            <button
              onClick={() => navigate("/auth?mode=register")}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-gradient-news hover:opacity-90 transition-opacity"
            >
              <div className="flex items-center gap-3">
                <Crown className="w-5 h-5 text-white" />
                <span className="font-medium text-white">Upgrade to Premium</span>
              </div>
              <ChevronRight className="w-5 h-5 text-white/70" />
            </button>
          )}

          <button
            onClick={() => {}}
            className="w-full flex items-center justify-between p-4 rounded-xl bg-card hover:bg-card/80 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Share2 className="w-5 h-5 text-muted-foreground" />
              <span className="font-medium">Share Profile</span>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>

          <button
            onClick={() => {}}
            className="w-full flex items-center justify-between p-4 rounded-xl bg-card hover:bg-card/80 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Settings className="w-5 h-5 text-muted-foreground" />
              <span className="font-medium">Settings</span>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-between p-4 rounded-xl bg-destructive/10 hover:bg-destructive/20 transition-colors"
          >
            <div className="flex items-center gap-3">
              <LogOut className="w-5 h-5 text-destructive" />
              <span className="font-medium text-destructive">Sign Out</span>
            </div>
          </button>
        </div>

        {/* User's Posts */}
        {isReporter && (
          <div className="mt-6">
            <div className="px-4 mb-4">
              <h2 className="font-headline text-lg">Your Posts</h2>
            </div>
            <NewsFeed reporterId={profile.id} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
