import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  
  // Reporter-specific fields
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
        
        // Reporter-specific validation
        if (selectedRole === "reporter") {
          if (!aadharNumber || aadharNumber.replace(/\s/g, "").length !== 12) {
            toast.error("Please enter a valid 12-digit Aadhar number");
            return;
          }
          if (!dateOfBirth) { toast.error("Please enter your date of birth"); return; }
          if (!qualification) { toast.error("Please enter your qualification"); return; }
          if (!aadharFront || !aadharBack) { toast.error("Please upload both Aadhar front and back images"); return; }
        }

        const result = await signUp({
          email,
          password,
          fullName,
          username,
          phone,
          role: selectedRole,
          state,
          district,
          category,
          referralCode,
        });

        // Upload aadhar docs for reporters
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
          } catch (err) {
            console.error("Aadhar upload error:", err);
          }
        }

        // Update subscription type for channel
        if (selectedRole === "channel") {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            const userId = session?.user?.id;
            if (userId) {
              await supabase.from("profiles").update({
                subscription_type: subscriptionPeriod,
              } as any).eq("id", userId);
            }
          } catch (err) {
            console.error("Update subscription type error:", err);
          }
        }

        if (selectedRole === "free") {
          navigate("/");
        } else if (selectedRole === "paid") {
          initiatePayment({
            payment_type: "subscription_paid",
            onSuccess: () => navigate("/"),
            onFailure: () => toast.error("Payment failed. You can retry from your profile."),
          });
        } else if (selectedRole === "reporter") {
          initiatePayment({
            payment_type: getPaymentType() as any,
            onSuccess: () => navigate("/"),
            onFailure: () => toast.error("Payment failed. You can retry from your profile."),
          });
        } else if (selectedRole === "channel") {
          initiatePayment({
            payment_type: getPaymentType() as any,
            onSuccess: () => navigate("/channels"),
            onFailure: () => toast.error("Payment failed. You can retry from your profile."),
          });
        }
      }
    } catch (error) {
      // Error handled in auth context
    }
  };

  const roleIcons: Record<string, any> = {
    free: Zap,
    paid: Crown,
    reporter: Newspaper,
    channel: Tv,
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg relative z-10">
        <div className="flex flex-col items-center mb-6">
          <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="w-16 h-16 rounded-2xl overflow-hidden mb-3 shadow-lg">
            <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
          </motion.div>
          <h1 className="font-headline text-3xl gradient-text">MSS NEWZ</h1>
          <p className="text-muted-foreground text-sm">Your Breaking News Platform</p>
        </div>

        <Card className="glass border-border/50 shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="flex items-center justify-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${mode === "login" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${mode === "register" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"}`}
              >
                Sign Up
              </button>
            </div>
            <CardDescription>
              {mode === "login" ? "Sign in to access your news feed" : "Join the MSS Newz community"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence mode="wait">
                {mode === "register" && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-4">
                    {/* Role Selection - Card-based */}
                    <div className="space-y-3">
                      <Label className="text-sm font-semibold">Choose Your Plan</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {USER_ROLES.map((role) => {
                          const Icon = roleIcons[role.value] || Zap;
                          const isSelected = selectedRole === role.value;
                          return (
                            <motion.div
                              key={role.value}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => setSelectedRole(role.value as typeof selectedRole)}
                              className={`relative p-3 rounded-xl border-2 cursor-pointer transition-all ${isSelected ? "border-primary bg-primary/5 shadow-md" : "border-border hover:border-primary/30 hover:bg-muted/30"}`}
                            >
                              {isSelected && (
                                <motion.div layoutId="role-check" className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                                  <span className="text-[10px] text-primary-foreground font-bold">✓</span>
                                </motion.div>
                              )}
                              <Icon className={`w-5 h-5 mb-1.5 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                              <p className="font-semibold text-sm">{role.label}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{role.description}</p>
                              <div className="mt-2">
                                {role.value === "free" && <span className="text-xs font-bold text-muted-foreground">Free</span>}
                                {role.value === "paid" && <span className="text-xs font-bold text-primary">₹560/year</span>}
                                {(role.value === "reporter" || role.value === "channel") && 'yearlyPrice' in role && (
                                  <span className="text-xs font-bold text-primary">
                                    ₹{role.monthlyPrice}/mo · ₹{role.yearlyPrice}/yr
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subscription Period - for reporter and channel */}
                    {(selectedRole === "reporter" || selectedRole === "channel") && (
                      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                        <Label className="text-sm font-semibold">Billing Period</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <div
                            onClick={() => setSubscriptionPeriod("monthly")}
                            className={`relative p-3 rounded-xl border-2 cursor-pointer transition-all text-center ${subscriptionPeriod === "monthly" ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}
                          >
                            <p className="text-sm font-semibold">Monthly</p>
                            <p className="text-lg font-bold text-primary mt-1">
                              ₹{selectedRole === "reporter" ? SUBSCRIPTION_PRICES.reporter.monthly : SUBSCRIPTION_PRICES.channel.monthly}
                            </p>
                            <p className="text-[10px] text-muted-foreground">per month</p>
                          </div>
                          <div
                            onClick={() => setSubscriptionPeriod("yearly")}
                            className={`relative p-3 rounded-xl border-2 cursor-pointer transition-all text-center ${subscriptionPeriod === "yearly" ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}
                          >
                            {selectedRole === "reporter" && (
                              <span className="absolute -top-2 right-2 text-[9px] bg-green-500 text-white px-2 py-0.5 rounded-full font-bold">Save 17%</span>
                            )}
                            {selectedRole === "channel" && (
                              <span className="absolute -top-2 right-2 text-[9px] bg-green-500 text-white px-2 py-0.5 rounded-full font-bold">Save 17%</span>
                            )}
                            <p className="text-sm font-semibold">Yearly</p>
                            <p className="text-lg font-bold text-primary mt-1">
                              ₹{selectedRole === "reporter" ? SUBSCRIPTION_PRICES.reporter.yearly : SUBSCRIPTION_PRICES.channel.yearly}
                            </p>
                            <p className="text-[10px] text-muted-foreground">per year</p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Name & Username */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="fullName" className="text-xs">Full Name *</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input id="fullName" placeholder="John Doe" className="pl-10 h-10" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="username" className="text-xs">Username *</Label>
                        <Input id="username" placeholder="johndoe" className="h-10" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, "_"))} required />
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="text-xs">Phone (Optional)</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input id="phone" type="tel" placeholder="+91 98765 43210" className="pl-10 h-10" value={phone} onChange={(e) => setPhone(e.target.value)} />
                      </div>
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

                    {/* Category (reporters only) */}
                    {selectedRole === "reporter" && (
                      <div className="space-y-1.5">
                        <Label className="text-xs">News Category *</Label>
                        <Select value={category} onValueChange={setCategory}>
                          <SelectTrigger className="h-10">
                            <Newspaper className="w-4 h-4 mr-2 text-muted-foreground" />
                            <SelectValue placeholder="Select your beat" />
                          </SelectTrigger>
                          <SelectContent>
                            {NEWS_CATEGORIES.map((cat) => <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {/* Reporter-specific: Aadhar, DOB, Qualification */}
                    {selectedRole === "reporter" && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
                        <p className="text-sm font-semibold text-primary flex items-center gap-2">
                          <CreditCard className="w-4 h-4" /> Reporter Verification
                        </p>
                        
                        <div className="space-y-1.5">
                          <Label htmlFor="aadhar" className="text-xs">Aadhar Number *</Label>
                          <Input
                            id="aadhar"
                            placeholder="XXXX XXXX XXXX"
                            value={aadharNumber}
                            className="h-10"
                            onChange={(e) => {
                              const v = e.target.value.replace(/\D/g, "").slice(0, 12);
                              setAadharNumber(v.replace(/(\d{4})/g, "$1 ").trim());
                            }}
                            maxLength={14}
                            required
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor="dob" className="text-xs">Date of Birth *</Label>
                            <div className="relative">
                              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input id="dob" type="date" className="pl-10 h-10" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="qualification" className="text-xs">Qualification *</Label>
                            <div className="relative">
                              <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input id="qualification" placeholder="B.A., M.A., etc." className="pl-10 h-10" value={qualification} onChange={(e) => setQualification(e.target.value)} required />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs">Aadhar Front *</Label>
                            <div
                              onClick={() => aadharFrontRef.current?.click()}
                              className="border-2 border-dashed border-border rounded-lg p-3 text-center cursor-pointer hover:border-primary/50 transition-colors"
                            >
                              {aadharFront ? (
                                <p className="text-xs text-primary truncate">{aadharFront.name}</p>
                              ) : (
                                <>
                                  <Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                                  <p className="text-[10px] text-muted-foreground">Upload front</p>
                                </>
                              )}
                            </div>
                            <input ref={aadharFrontRef} type="file" accept="image/*" className="hidden" onChange={(e) => setAadharFront(e.target.files?.[0] || null)} />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Aadhar Back *</Label>
                            <div
                              onClick={() => aadharBackRef.current?.click()}
                              className="border-2 border-dashed border-border rounded-lg p-3 text-center cursor-pointer hover:border-primary/50 transition-colors"
                            >
                              {aadharBack ? (
                                <p className="text-xs text-primary truncate">{aadharBack.name}</p>
                              ) : (
                                <>
                                  <Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                                  <p className="text-[10px] text-muted-foreground">Upload back</p>
                                </>
                              )}
                            </div>
                            <input ref={aadharBackRef} type="file" accept="image/*" className="hidden" onChange={(e) => setAadharBack(e.target.files?.[0] || null)} />
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Referral Code */}
                    {(selectedRole === "reporter" || selectedRole === "paid" || selectedRole === "channel") && (
                      <div className="space-y-1.5">
                        <Label htmlFor="referral" className="text-xs">Referral Code (Optional)</Label>
                        <div className="relative">
                          <Gift className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input id="referral" placeholder="MSS12345678" className="pl-10 h-10" value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} />
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Enter a referral code from an existing reporter or bureau chief
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs">Email *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="you@example.com" className="pl-10 h-10" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs">Password *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" className="pl-10 pr-10 h-10" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full h-11 bg-gradient-breaking hover:opacity-90 text-white font-semibold text-sm rounded-xl shadow-lg" disabled={loading || processing}>
                {loading ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                ) : mode === "login" ? (
                  "Sign In"
                ) : selectedRole === "free" ? (
                  "Create Free Account"
                ) : (
                  `Continue to Payment — ₹${getPrice()}`
                )}
              </Button>
            </form>

            <div className="mt-5 text-center">
              <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                {mode === "login" ? "Don't have an account? " : "Already have an account? "}
                <span className="text-primary font-semibold">{mode === "login" ? "Sign Up" : "Sign In"}</span>
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
