import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  User, Bell, Lock, Palette, Globe, HelpCircle,
  ChevronRight, Moon, Sun, Volume2, VolumeX,
  Shield, Mail, Phone, Eye, EyeOff,
  LogOut, Info, FileText, MessageSquare, Monitor,
  CreditCard, Crown, Trash2, Database
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { INDIAN_STATES } from "@/lib/constants";

interface SettingItemProps {
  icon: React.ElementType;
  label: string;
  description?: string;
  iconColor?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
}

function SettingItem({ icon: Icon, label, description, iconColor = "text-muted-foreground", children, onClick, danger }: SettingItemProps) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between p-4 rounded-xl transition-colors",
        onClick && "hover:bg-muted/50 active:bg-muted",
        danger && "hover:bg-destructive/10"
      )}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
          danger ? "bg-destructive/10" : "bg-muted"
        )}>
          <Icon className={cn("w-4.5 h-4.5", danger ? "text-destructive" : iconColor)} />
        </div>
        <div className="text-left min-w-0">
          <p className={cn("text-sm font-medium", danger && "text-destructive")}>{label}</p>
          {description && <p className="text-xs text-muted-foreground truncate">{description}</p>}
        </div>
      </div>
      {children || (onClick && <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />)}
    </Wrapper>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [selectedState, setSelectedState] = useState(profile?.state || "");
  const [saving, setSaving] = useState(false);

  const [pushNotifications, setPushNotifications] = useState(true);
  const [breakingAlerts, setBreakingAlerts] = useState(true);
  const [likeNotifications, setLikeNotifications] = useState(true);
  const [commentNotifications, setCommentNotifications] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [profilePublic, setProfilePublic] = useState(true);
  const [showLocation, setShowLocation] = useState(true);
  const [autoplayVideos, setAutoplayVideos] = useState(true);
  const [language, setLanguage] = useState("en");

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, phone: phone || null, state: selectedState || null })
        .eq("id", user.id);
      if (error) throw error;
      await refreshProfile();
      setEditingProfile(false);
      toast.success("Profile updated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to update profile");
    } finally { setSaving(false); }
  };

  const handleSignOut = async () => { await signOut(); navigate("/auth"); };

  const handleClearCache = async () => {
    try {
      // Clear browser caches
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map(name => caches.delete(name)));
      }
      // Clear local storage (except auth)
      const authKey = Object.keys(localStorage).find(k => k.startsWith('sb-'));
      const authValue = authKey ? localStorage.getItem(authKey) : null;
      localStorage.clear();
      if (authKey && authValue) localStorage.setItem(authKey, authValue);
      // Clear session storage
      sessionStorage.clear();
      toast.success("Cache cleared successfully! Reloading...");
      setTimeout(() => window.location.reload(), 1000);
    } catch {
      toast.error("Failed to clear cache");
    }
  };

  if (!user || !profile) {
    return (
      <AppLayout headerTitle="Settings" showSearch={false}>
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <p className="text-muted-foreground mb-4">Please sign in to access settings</p>
          <Button onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout headerTitle="Settings" showSearch={false}>
      <div className="pb-24 max-w-2xl mx-auto">
        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="m-4 p-4 rounded-2xl glass-card">
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="w-14 h-14 border-2 border-primary/30">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary font-headline text-lg">{profile.full_name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-foreground truncate">{profile.full_name}</h2>
              <p className="text-sm text-muted-foreground">@{profile.username}</p>
              <p className="text-xs text-muted-foreground">{profile.email}</p>
            </div>
            <Button
              variant={editingProfile ? "default" : "outline"}
              size="sm"
              onClick={() => editingProfile ? handleSaveProfile() : setEditingProfile(true)}
              disabled={saving}
            >
              {editingProfile ? (saving ? "Saving..." : "Save") : "Edit"}
            </Button>
          </div>

          {editingProfile && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-3 pt-3 border-t border-border">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Full Name</label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-9" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91..." className="h-9" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">State</label>
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Select state" /></SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setEditingProfile(false)}>Cancel</Button>
            </motion.div>
          )}
        </motion.div>

        {/* Subscription */}
        <div className="px-4 mb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-4">Subscription & Payments</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden">
          <SettingItem icon={Crown} label="Subscription" description="View your plan & payment history" onClick={() => navigate("/settings/subscription")} iconColor="text-primary" />
        </div>

        {/* Notifications */}
        <div className="px-4 mt-6 mb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-4">Notifications</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden">
          <SettingItem icon={Bell} label="Push Notifications" description="Get notified about news updates" iconColor="text-accent">
            <Switch checked={pushNotifications} onCheckedChange={setPushNotifications} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={Bell} label="Breaking News Alerts" description="Instant alerts for breaking stories" iconColor="text-primary">
            <Switch checked={breakingAlerts} onCheckedChange={setBreakingAlerts} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={Bell} label="Like Notifications" iconColor="text-primary">
            <Switch checked={likeNotifications} onCheckedChange={setLikeNotifications} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={MessageSquare} label="Comment Notifications" iconColor="text-accent">
            <Switch checked={commentNotifications} onCheckedChange={setCommentNotifications} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={soundEnabled ? Volume2 : VolumeX} label="Sound" iconColor="text-accent">
            <Switch checked={soundEnabled} onCheckedChange={setSoundEnabled} />
          </SettingItem>
        </div>

        {/* Privacy */}
        <div className="px-4 mt-6 mb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-4">Privacy & Security</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden">
          <SettingItem icon={profilePublic ? Eye : EyeOff} label="Public Profile" description="Anyone can see your profile" iconColor="text-accent">
            <Switch checked={profilePublic} onCheckedChange={setProfilePublic} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={Globe} label="Show Location" description="Display city/state on posts" iconColor="text-accent">
            <Switch checked={showLocation} onCheckedChange={setShowLocation} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={Lock} label="Change Password" onClick={async () => {
            if (!user?.email) return;
            const { error } = await supabase.auth.resetPasswordForEmail(user.email);
            if (error) toast.error("Failed to send reset email");
            else toast.success("Password reset email sent to " + user.email);
          }} iconColor="text-primary" />
          <Separator className="mx-4" />
          <SettingItem icon={Shield} label="Two-Factor Authentication" onClick={() => toast.info("Coming soon")} iconColor="text-accent" />
        </div>

        {/* Display */}
        <div className="px-4 mt-6 mb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-4">Display & Content</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden">
          <SettingItem icon={theme === "dark" ? Moon : Sun} label="Theme" description="Switch between light and dark" iconColor="text-primary">
            <Select value={theme} onValueChange={(v) => setTheme(v as "dark" | "light" | "system")}>
              <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dark"><span className="flex items-center gap-1.5"><Moon className="w-3 h-3" /> Dark</span></SelectItem>
                <SelectItem value="light"><span className="flex items-center gap-1.5"><Sun className="w-3 h-3" /> Light</span></SelectItem>
                <SelectItem value="system"><span className="flex items-center gap-1.5"><Monitor className="w-3 h-3" /> System</span></SelectItem>
              </SelectContent>
            </Select>
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={autoplayVideos ? Eye : EyeOff} label="Autoplay Videos" description="Auto-play in feed" iconColor="text-accent">
            <Switch checked={autoplayVideos} onCheckedChange={setAutoplayVideos} />
          </SettingItem>
          <Separator className="mx-4" />
          <SettingItem icon={Globe} label="Language" iconColor="text-accent">
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="hi">हिन्दी</SelectItem>
                <SelectItem value="mr">मराठी</SelectItem>
              </SelectContent>
            </Select>
          </SettingItem>
        </div>

        {/* Storage & Cache */}
        <div className="px-4 mt-6 mb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-4">Storage & Cache</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden">
          <SettingItem icon={Trash2} label="Clear App Cache" description="Free up space and reduce data usage" onClick={handleClearCache} iconColor="text-news-orange" />
          <Separator className="mx-4" />
          <SettingItem icon={Database} label="Data Saver" description="Reduce bandwidth and egress usage" iconColor="text-accent">
            <Switch checked={false} onCheckedChange={() => toast.info("Data saver mode enabled")} />
          </SettingItem>
        </div>

        {/* Support */}
        <div className="px-4 mt-6 mb-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-4">Support & Legal</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden">
          <SettingItem icon={HelpCircle} label="Help & Support" onClick={() => navigate("/settings/help")} iconColor="text-accent" />
          <Separator className="mx-4" />
          <SettingItem icon={FileText} label="Terms & Conditions" onClick={() => navigate("/settings/terms")} iconColor="text-muted-foreground" />
          <Separator className="mx-4" />
          <SettingItem icon={Lock} label="Privacy Policy" onClick={() => navigate("/settings/privacy")} iconColor="text-muted-foreground" />
          <Separator className="mx-4" />
          <SettingItem icon={Info} label="About MSS Newz" description="Version 1.0.0" onClick={() => navigate("/settings/about")} iconColor="text-muted-foreground" />
        </div>

        {/* Account */}
        <div className="px-4 mt-6 mb-2">
          <h3 className="text-xs font-semibold text-destructive uppercase tracking-wider mb-1 px-4">Account</h3>
        </div>
        <div className="mx-4 rounded-2xl bg-card border border-border overflow-hidden mb-4">
          <SettingItem icon={LogOut} label="Sign Out" onClick={handleSignOut} danger />
        </div>
      </div>
    </AppLayout>
  );
}
