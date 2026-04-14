import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, User, Phone, MapPin, Newspaper, Gift, Upload, Calendar, GraduationCap, CreditCard, Tv, Crown, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { INDIAN_STATES, DISTRICTS_BY_STATE, NEWS_CATEGORIES, USER_ROLES, SUBSCRIPTION_PRICES } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import appLogo from "@/assets/logo.png";

type AuthMode = "login" | "register";
type SubscriptionPeriod = "monthly" | "yearly";

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, signUp, loading, user } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const [mode, setMode] = useState<AuthMode>(searchParams.get("mode") === "register" ? "register" : "login");
  const [showPassword, setShowPassword] = useState(false);
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedRole, setSelectedRole] = useState<"free" | "paid" | "reporter" | "channel">("free");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [category, setCategory] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [subscriptionPeriod, setSubscriptionPeriod] = useState<SubscriptionPeriod>("yearly");
  
  const [aadharNumber, setAadharNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [qualification, setQualification] = useState("");
  const [aadharFront, setAadharFront] = useState<File | null>(null);
  const [aadharBack, setAadharBack] = useState<File | null>(null);
  const aadharFrontRef = useRef<HTMLInputElement>(null);
  const aadharBackRef = useRef<HTMLInputElement>(null);

  const [districts, setDistricts] = useState<string[]>([]);

  useEffect(() => {
    let isMounted = true;
    const normalizeStateName = (s: string) => s.replace(/\(UT\)|\(NCT\)/gi, "").replace(/\s+/g, " ").trim();
    const loadDistricts = async () => {
      if (!state) { if (isMounted) setDistricts([]); return; }
      try {
        const res = await fetch("/india-states-and-districts.json", { cache: "force-cache" });
        if (!res.ok) throw new Error(`Failed to load districts (${res.status})`);
        const data = (await res.json()) as { states: Array<{ state: string; districts: string[] }> };
        const byState = new Map<string, string[]>();
        for (const item of data.states) byState.set(normalizeStateName(item.state), item.districts);
        const districtsForState = byState.get(normalizeStateName(state)) || DISTRICTS_BY_STATE[state] || [];
        if (isMounted) setDistricts(districtsForState);
      } catch {
        if (isMounted) setDistricts(DISTRICTS_BY_STATE[state] || []);
      }
    };
    loadDistricts();
    return () => { isMounted = false; };
  }, [state]);

  const uploadAadharDoc = async (userId: string, file: File, side: "front" | "back") => {
    const ext = file.name.split(".").pop();
    const fileName = `${userId}/aadhar-${side}.${ext}`;
    const { error } = await supabase.storage.from("aadhar-documents").upload(fileName, file, { upsert: true });
    if (error) throw error;
    const { data: urlData } = supabase.storage.from("aadhar-documents").getPublicUrl(fileName);
    return urlData.publicUrl;
  };

  const getPrice = () => {
    if (selectedRole === "free") return 0;
    if (selectedRole === "paid") return 560;
    if (selectedRole === "reporter") return subscriptionPeriod === "monthly" ? SUBSCRIPTION_PRICES.reporter.monthly : SUBSCRIPTION_PRICES.reporter.yearly;
    if (selectedRole === "channel") return subscriptionPeriod === "monthly" ? SUBSCRIPTION_PRICES.channel.monthly : SUBSCRIPTION_PRICES.channel.yearly;
    return 0;
  };

  const getPaymentType = (): string => {
    if (selectedRole === "paid") return "subscription_paid";
    if (selectedRole === "reporter") return subscriptionPeriod === "monthly" ? "subscription_reporter_monthly" : "subscription_reporter";
    if (selectedRole === "channel") return subscriptionPeriod === "monthly" ? "subscription_channel_monthly" : "subscription_channel";
    return "subscription_paid";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === "login") {
        await signIn(email, password);
        navigate("/");
      } else {
        if (!fullName || !username) { toast.error("Please fill in all required fields"); return; }
        if (!state || !district) { toast.error("Please select your state and district"); return; }
        if (selectedRole === "reporter" && !category) { toast.error("Reporters must select a news category"); return; }
        if (selectedRole === "reporter") {
          if (!aadharNumber || aadharNumber.replace(/\s/g, "").length !== 12) { toast.error("Please enter a valid 12-digit Aadhar number"); return; }
          if (!dateOfBirth) { toast.error("Please enter your date of birth"); return; }
          if (!qualification) { toast.error("Please enter your qualification"); return; }
          if (!aadharFront || !aadharBack) { toast.error("Please upload both Aadhar front and back images"); return; }
        }

        const result = await signUp({ email, password, fullName, username, phone, role: selectedRole, state, district, category, referralCode });

        if (selectedRole === "reporter") {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            const userId = session?.user?.id;
            if (userId && aadharFront && aadharBack) {
              const [frontUrl, backUrl] = await Promise.all([
                uploadAadharDoc(userId, aadharFront, "front"),
                uploadAadharDoc(userId, aadharBack, "back"),
              ]);
              await supabase.from("profiles").update({
                aadhar_number: aadharNumber.replace(/\s/g, ""),
                date_of_birth: dateOfBirth,
                qualification,
                aadhar_front_url: frontUrl,
                aadhar_back_url: backUrl,
                subscription_type: subscriptionPeriod,
              } as any).eq("id", userId);
            }
          } catch (err) { console.error("Aadhar upload error:", err); }
        }

        if (selectedRole === "channel") {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            const userId = session?.user?.id;
            if (userId) {
              await supabase.from("profiles").update({ subscription_type: subscriptionPeriod } as any).eq("id", userId);
            }
          } catch (err) { console.error("Update subscription type error:", err); }
        }

        if (selectedRole === "free") {
          navigate("/");
        } else if (selectedRole === "paid") {
          initiatePayment({ payment_type: "subscription_paid", onSuccess: () => navigate("/"), onFailure: () => toast.error("Payment failed. You can retry from your profile.") });
        } else if (selectedRole === "reporter") {
          initiatePayment({ payment_type: getPaymentType() as any, onSuccess: () => navigate("/"), onFailure: () => toast.error("Payment failed. You can retry from your profile.") });
        } else if (selectedRole === "channel") {
          initiatePayment({ payment_type: getPaymentType() as any, onSuccess: () => navigate("/channels"), onFailure: () => toast.error("Payment failed. You can retry from your profile.") });
        }
      }
    } catch (error) {}
  };

  const roleConfig = [
    { value: "free", label: "Free", icon: Zap, desc: "Watch & browse news", price: "Free" },
    { value: "paid", label: "Supporter", icon: Crown, desc: "Ad-free experience", price: "₹560/yr" },
    { value: "reporter", label: "Reporter", icon: Newspaper, desc: "Upload & earn", price: `₹${SUBSCRIPTION_PRICES.reporter.monthly}/mo` },
    { value: "channel", label: "Channel", icon: Tv, desc: "Create your channel", price: `₹${SUBSCRIPTION_PRICES.channel.monthly}/mo` },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Left brand panel - desktop only */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary/10 via-accent/5 to-background items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-20 w-40 h-40 rounded-full bg-primary blur-3xl animate-float" />
          <div className="absolute bottom-32 right-16 w-56 h-56 rounded-full bg-accent blur-3xl animate-float" style={{ animationDelay: '1.5s' }} />
        </div>
        <div className="text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-24 h-24 rounded-2xl overflow-hidden mx-auto mb-6 shadow-glow-lg">
              <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-4xl font-bold text-foreground mb-3">
              MSS <span className="text-primary">NEWZ</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-sm mx-auto">
              Your trusted platform for real-time news, reporting, and community journalism.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Logo - mobile only */}
        <div className="flex flex-col items-center mb-8 lg:hidden">
          <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity }} className="w-16 h-16 rounded-xl overflow-hidden mb-3 shadow-glow">
            <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
          </motion.div>
          <h1 className="text-2xl font-bold text-foreground">
            MSS <span className="text-primary">NEWZ</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === "login" ? "Sign in to your account" : "Create your account"}
          </p>
        </div>

        <Card className="glass-card border-0 shadow-elevated">
          <CardContent className="pt-6">
            {/* Tab toggle */}
            <div className="flex border border-border rounded-lg overflow-hidden mb-6">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 py-2.5 text-sm font-medium transition-colors ${mode === "login" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 py-2.5 text-sm font-medium transition-colors ${mode === "register" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
              >
                Sign Up
              </button>
            </div>

            {/* Social Sign In */}
            <div className="space-y-2 mb-4">
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 font-medium"
                onClick={async () => {
                  const result = await lovable.auth.signInWithOAuth("google", {
                    redirect_uri: window.location.origin,
                  });
                  if (result.error) {
                    toast.error("Google sign-in failed. Please try again.");
                    return;
                  }
                  if (result.redirected) return;
                  navigate("/complete-profile");
                }}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full h-11 font-medium"
                onClick={async () => {
                  const result = await lovable.auth.signInWithOAuth("apple", {
                    redirect_uri: window.location.origin,
                  });
                  if (result.error) {
                    toast.error("Apple sign-in failed. Please try again.");
                    return;
                  }
                  if (result.redirected) return;
                  navigate("/complete-profile");
                }}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                </svg>
                Continue with Apple
              </Button>
            </div>

            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">Or continue with email</span></div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-4">
                  {/* Role Selection */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Choose your plan</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {roleConfig.map((role) => {
                        const Icon = role.icon;
                        const isSelected = selectedRole === role.value;
                        return (
                          <button
                            key={role.value}
                            type="button"
                            onClick={() => setSelectedRole(role.value as typeof selectedRole)}
                            className={`relative p-3 rounded-lg border-2 text-left transition-all ${isSelected ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"}`}
                          >
                            {isSelected && (
                              <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                                <span className="text-[9px] text-primary-foreground font-bold">✓</span>
                              </div>
                            )}
                            <Icon className={`w-5 h-5 mb-1 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                            <p className="font-medium text-sm">{role.label}</p>
                            <p className="text-[10px] text-muted-foreground">{role.desc}</p>
                            <p className={`text-xs font-bold mt-1 ${isSelected ? "text-primary" : "text-muted-foreground"}`}>{role.price}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Billing Period for reporter/channel */}
                  {(selectedRole === "reporter" || selectedRole === "channel") && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Billing period</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSubscriptionPeriod("monthly")}
                          className={`p-3 rounded-lg border-2 text-center transition-all ${subscriptionPeriod === "monthly" ? "border-primary bg-primary/5" : "border-border"}`}
                        >
                          <p className="text-sm font-medium">Monthly</p>
                          <p className="text-lg font-bold text-primary mt-0.5">
                            ₹{selectedRole === "reporter" ? SUBSCRIPTION_PRICES.reporter.monthly : SUBSCRIPTION_PRICES.channel.monthly}
                          </p>
                          <p className="text-[10px] text-muted-foreground">per month</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubscriptionPeriod("yearly")}
                          className={`relative p-3 rounded-lg border-2 text-center transition-all ${subscriptionPeriod === "yearly" ? "border-primary bg-primary/5" : "border-border"}`}
                        >
                          <span className="absolute -top-2 right-2 text-[9px] bg-green-600 text-white px-2 py-0.5 rounded-full font-bold">Save 17%</span>
                          <p className="text-sm font-medium">Yearly</p>
                          <p className="text-lg font-bold text-primary mt-0.5">
                            ₹{selectedRole === "reporter" ? SUBSCRIPTION_PRICES.reporter.yearly : SUBSCRIPTION_PRICES.channel.yearly}
                          </p>
                          <p className="text-[10px] text-muted-foreground">per year</p>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Name & Username */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="fullName" className="text-xs">Full Name *</Label>
                      <Input id="fullName" placeholder="John Doe" className="h-10" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="username" className="text-xs">Username *</Label>
                      <Input id="username" placeholder="johndoe" className="h-10" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, "_"))} required />
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-xs">Phone (Optional)</Label>
                    <Input id="phone" type="tel" placeholder="+91 98765 43210" className="h-10" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>

                  {/* State & District */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">State *</Label>
                      <Select value={state} onValueChange={(v) => { setState(v); setDistrict(""); }}>
                        <SelectTrigger className="h-10"><SelectValue placeholder="Select state" /></SelectTrigger>
                        <SelectContent className="max-h-60">
                          {INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">District *</Label>
                      <Select value={district} onValueChange={setDistrict} disabled={!state}>
                        <SelectTrigger className="h-10"><SelectValue placeholder="Select district" /></SelectTrigger>
                        <SelectContent className="max-h-60">
                          {districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Category (reporters) */}
                  {selectedRole === "reporter" && (
                    <div className="space-y-1.5">
                      <Label className="text-xs">News Category *</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="h-10"><SelectValue placeholder="Select your beat" /></SelectTrigger>
                        <SelectContent>
                          {NEWS_CATEGORIES.map((cat) => <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Reporter verification */}
                  {selectedRole === "reporter" && (
                    <div className="space-y-3 p-4 rounded-lg border border-border bg-secondary/30">
                      <p className="text-sm font-medium flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-primary" /> Reporter Verification
                      </p>
                      <div className="space-y-1.5">
                        <Label htmlFor="aadhar" className="text-xs">Aadhar Number *</Label>
                        <Input id="aadhar" placeholder="XXXX XXXX XXXX" value={aadharNumber} className="h-10"
                          onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 12); setAadharNumber(v.replace(/(\d{4})/g, "$1 ").trim()); }}
                          maxLength={14} required />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="dob" className="text-xs">Date of Birth *</Label>
                          <Input id="dob" type="date" className="h-10" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="qualification" className="text-xs">Qualification *</Label>
                          <Input id="qualification" placeholder="B.A., M.A." className="h-10" value={qualification} onChange={(e) => setQualification(e.target.value)} required />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Aadhar Front *</Label>
                          <div onClick={() => aadharFrontRef.current?.click()} className="border-2 border-dashed border-border rounded-lg p-3 text-center cursor-pointer hover:border-primary/50">
                            {aadharFront ? <p className="text-xs text-primary truncate">{aadharFront.name}</p> : <><Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" /><p className="text-[10px] text-muted-foreground">Upload front</p></>}
                          </div>
                          <input ref={aadharFrontRef} type="file" accept="image/*" className="hidden" onChange={(e) => setAadharFront(e.target.files?.[0] || null)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Aadhar Back *</Label>
                          <div onClick={() => aadharBackRef.current?.click()} className="border-2 border-dashed border-border rounded-lg p-3 text-center cursor-pointer hover:border-primary/50">
                            {aadharBack ? <p className="text-xs text-primary truncate">{aadharBack.name}</p> : <><Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" /><p className="text-[10px] text-muted-foreground">Upload back</p></>}
                          </div>
                          <input ref={aadharBackRef} type="file" accept="image/*" className="hidden" onChange={(e) => setAadharBack(e.target.files?.[0] || null)} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Referral Code */}
                  {(selectedRole === "reporter" || selectedRole === "paid" || selectedRole === "channel") && (
                    <div className="space-y-1.5">
                      <Label htmlFor="referral" className="text-xs">Referral Code (Optional)</Label>
                      <Input id="referral" placeholder="MSS12345678" className="h-10" value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} />
                    </div>
                  )}
                </div>
              )}

              {/* Email */}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs">Email *</Label>
                <Input id="email" type="email" placeholder="you@example.com" className="h-10" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs">Password *</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" className="pr-10 h-10" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-xl shadow-glow transition-all duration-300 hover:shadow-glow-lg" disabled={loading || processing}>
                {loading ? "Loading..." : mode === "login" ? "Sign In" : selectedRole === "free" ? "Create Free Account" : `Continue to Payment — ₹${getPrice()}`}
              </Button>
            </form>

            <div className="mt-5 text-center">
              <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")} className="text-sm text-muted-foreground hover:text-foreground">
                {mode === "login" ? "Don't have an account? " : "Already have an account? "}
                <span className="text-accent font-medium">{mode === "login" ? "Sign Up" : "Sign In"}</span>
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
      </div>
    </div>
  );
}
