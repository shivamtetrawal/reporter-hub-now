import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { User, Phone, MapPin, Newspaper, Gift, Upload, Calendar, GraduationCap, CreditCard, Tv, Crown, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { INDIAN_STATES, DISTRICTS_BY_STATE, NEWS_CATEGORIES, SUBSCRIPTION_PRICES } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function CompleteProfile() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { initiatePayment, processing } = useRazorpay();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [username, setUsername] = useState(profile?.username || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [selectedRole, setSelectedRole] = useState<"free" | "paid" | "reporter" | "channel">("free");
  const [state, setState] = useState(profile?.state || "");
  const [district, setDistrict] = useState(profile?.district || "");
  const [category, setCategory] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [subscriptionPeriod, setSubscriptionPeriod] = useState<"monthly" | "yearly">("yearly");
  const [districts, setDistricts] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [aadharNumber, setAadharNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [qualification, setQualification] = useState("");
  const [aadharFront, setAadharFront] = useState<File | null>(null);
  const [aadharBack, setAadharBack] = useState<File | null>(null);
  const aadharFrontRef = useRef<HTMLInputElement>(null);
  const aadharBackRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      if (profile.full_name && profile.full_name !== "User") setFullName(profile.full_name);
      if (profile.username && !profile.username.startsWith("user_")) setUsername(profile.username);
      if (profile.phone) setPhone(profile.phone);
      if (profile.state) setState(profile.state);
      if (profile.district) setDistrict(profile.district);
    }
  }, [profile]);

  useEffect(() => {
    if (!state) { setDistricts([]); return; }
    const loadDistricts = async () => {
      try {
        const res = await fetch("/india-states-and-districts.json", { cache: "force-cache" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        const normalizeStateName = (s: string) => s.replace(/\(UT\)|\(NCT\)/gi, "").replace(/\s+/g, " ").trim();
        const byState = new Map<string, string[]>();
        for (const item of data.states) byState.set(normalizeStateName(item.state), item.districts);
        setDistricts(byState.get(normalizeStateName(state)) || DISTRICTS_BY_STATE[state] || []);
      } catch {
        setDistricts(DISTRICTS_BY_STATE[state] || []);
      }
    };
    loadDistricts();
  }, [state]);

  // If profile is already complete, redirect to home
  useEffect(() => {
    if (profile && profile.state && profile.district && profile.full_name !== "User" && !profile.username.startsWith("user_")) {
      navigate("/", { replace: true });
    }
  }, [profile]);

  const uploadAadharDoc = async (userId: string, file: File, side: "front" | "back") => {
    const ext = file.name.split(".").pop();
    const fileName = `${userId}/aadhar-${side}.${ext}`;
    const { error } = await supabase.storage.from("aadhar-documents").upload(fileName, file, { upsert: true });
    if (error) throw error;
    const { data: urlData } = supabase.storage.from("aadhar-documents").getPublicUrl(fileName);
    return urlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!fullName || !username) { toast.error("Name and username are required"); return; }
    if (!state || !district) { toast.error("Please select state and district"); return; }
    if (selectedRole === "reporter" && !category) { toast.error("Reporters must select a category"); return; }
    if (selectedRole === "reporter") {
      if (!aadharNumber || aadharNumber.replace(/\s/g, "").length !== 12) { toast.error("Valid 12-digit Aadhar required"); return; }
      if (!dateOfBirth || !qualification) { toast.error("DOB and qualification required"); return; }
      if (!aadharFront || !aadharBack) { toast.error("Upload both Aadhar images"); return; }
    }

    setSaving(true);
    try {
      const updateData: Record<string, unknown> = {
        full_name: fullName,
        username,
        phone: phone || null,
        role: selectedRole,
        state,
        district,
        approval_status: selectedRole === "reporter" ? "pending" : "approved",
      };
      if (category) updateData.category = category;

      const { error } = await supabase.from("profiles").update(updateData).eq("id", user.id);
      if (error) throw error;

      if (selectedRole === "reporter" && aadharFront && aadharBack) {
        const [frontUrl, backUrl] = await Promise.all([
          uploadAadharDoc(user.id, aadharFront, "front"),
          uploadAadharDoc(user.id, aadharBack, "back"),
        ]);
        await supabase.from("profiles").update({
          aadhar_number: aadharNumber.replace(/\s/g, ""),
          date_of_birth: dateOfBirth,
          qualification,
          aadhar_front_url: frontUrl,
          aadhar_back_url: backUrl,
          subscription_type: subscriptionPeriod,
        } as any).eq("id", user.id);
      }

      if (referralCode && (selectedRole === "reporter" || selectedRole === "paid")) {
        const { data: referrer } = await supabase.from("profiles").select("id").eq("referral_code", referralCode).maybeSingle();
        if (referrer) await supabase.from("profiles").update({ referred_by: referrer.id }).eq("id", user.id);
      }

      await refreshProfile();

      if (selectedRole === "free") {
        toast.success("Profile complete! 🎉");
        navigate("/");
      } else {
        const paymentType = selectedRole === "paid" ? "subscription_paid"
          : selectedRole === "reporter" ? (subscriptionPeriod === "monthly" ? "subscription_reporter_monthly" : "subscription_reporter")
          : (subscriptionPeriod === "monthly" ? "subscription_channel_monthly" : "subscription_channel");
        initiatePayment({
          payment_type: paymentType as any,
          onSuccess: () => { toast.success("Payment successful! 🎉"); navigate("/"); },
          onFailure: () => { toast.info("Payment skipped. You can pay later from settings."); navigate("/"); },
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const roleConfig = [
    { value: "free", label: "Free", icon: Zap, desc: "Watch & browse", price: "Free" },
    { value: "paid", label: "Supporter", icon: Crown, desc: "Ad-free", price: "₹560/yr" },
    { value: "reporter", label: "Reporter", icon: Newspaper, desc: "Upload & earn", price: `₹${SUBSCRIPTION_PRICES.reporter.monthly}/mo` },
    { value: "channel", label: "Channel", icon: Tv, desc: "Create channel", price: `₹${SUBSCRIPTION_PRICES.channel.monthly}/mo` },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md glass-card border-0 shadow-elevated">
        <CardContent className="pt-6">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold">Complete Your Profile</h1>
            <p className="text-sm text-muted-foreground mt-1">Just a few more details to get started</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Choose your plan</Label>
              <div className="grid grid-cols-2 gap-2">
                {roleConfig.map((role) => {
                  const Icon = role.icon;
                  const isSelected = selectedRole === role.value;
                  return (
                    <button key={role.value} type="button" onClick={() => setSelectedRole(role.value as typeof selectedRole)}
                      className={`relative p-3 rounded-lg border-2 text-left transition-all ${isSelected ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"}`}>
                      {isSelected && <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary flex items-center justify-center"><span className="text-[9px] text-primary-foreground font-bold">✓</span></div>}
                      <Icon className={`w-5 h-5 mb-1 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                      <p className="font-medium text-sm">{role.label}</p>
                      <p className="text-[10px] text-muted-foreground">{role.desc}</p>
                      <p className={`text-xs font-bold mt-1 ${isSelected ? "text-primary" : "text-muted-foreground"}`}>{role.price}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Billing for reporter/channel */}
            {(selectedRole === "reporter" || selectedRole === "channel") && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setSubscriptionPeriod("monthly")}
                  className={`p-3 rounded-lg border-2 text-center transition-all ${subscriptionPeriod === "monthly" ? "border-primary bg-primary/5" : "border-border"}`}>
                  <p className="text-sm font-medium">Monthly</p>
                  <p className="text-lg font-bold text-primary">₹{selectedRole === "reporter" ? SUBSCRIPTION_PRICES.reporter.monthly : SUBSCRIPTION_PRICES.channel.monthly}</p>
                </button>
                <button type="button" onClick={() => setSubscriptionPeriod("yearly")}
                  className={`p-3 rounded-lg border-2 text-center transition-all ${subscriptionPeriod === "yearly" ? "border-primary bg-primary/5" : "border-border"}`}>
                  <p className="text-sm font-medium">Yearly</p>
                  <p className="text-lg font-bold text-primary">₹{selectedRole === "reporter" ? SUBSCRIPTION_PRICES.reporter.yearly : SUBSCRIPTION_PRICES.channel.yearly}</p>
                </button>
              </div>
            )}

            {/* Name & Username */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Full Name *</Label>
                <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" className="h-10" required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Username *</Label>
                <Input value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s/g, "_"))} placeholder="username" className="h-10" required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Phone (Optional)</Label>
              <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" className="h-10" />
            </div>

            {/* State & District */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">State *</Label>
                <Select value={state} onValueChange={v => { setState(v); setDistrict(""); }}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="Select state" /></SelectTrigger>
                  <SelectContent className="max-h-60">{INDIAN_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">District *</Label>
                <Select value={district} onValueChange={setDistrict} disabled={!state}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="Select district" /></SelectTrigger>
                  <SelectContent className="max-h-60">{districts.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            {/* Category for reporters */}
            {selectedRole === "reporter" && (
              <div className="space-y-1.5">
                <Label className="text-xs">News Category *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-10"><SelectValue placeholder="Select beat" /></SelectTrigger>
                  <SelectContent>{NEWS_CATEGORIES.map(cat => <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}

            {/* Reporter verification */}
            {selectedRole === "reporter" && (
              <div className="space-y-3 p-4 rounded-lg border border-border bg-secondary/30">
                <p className="text-sm font-medium flex items-center gap-2"><CreditCard className="w-4 h-4 text-primary" /> Reporter Verification</p>
                <div className="space-y-1.5">
                  <Label className="text-xs">Aadhar Number *</Label>
                  <Input placeholder="XXXX XXXX XXXX" value={aadharNumber} className="h-10"
                    onChange={e => { const v = e.target.value.replace(/\D/g, "").slice(0, 12); setAadharNumber(v.replace(/(\d{4})/g, "$1 ").trim()); }} maxLength={14} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">DOB *</Label>
                    <Input type="date" className="h-10" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Qualification *</Label>
                    <Input placeholder="B.A., M.A." className="h-10" value={qualification} onChange={e => setQualification(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Aadhar Front *</Label>
                    <div onClick={() => aadharFrontRef.current?.click()} className="border-2 border-dashed border-border rounded-lg p-3 text-center cursor-pointer hover:border-primary/50">
                      {aadharFront ? <p className="text-xs text-primary truncate">{aadharFront.name}</p> : <><Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" /><p className="text-[10px] text-muted-foreground">Upload front</p></>}
                    </div>
                    <input ref={aadharFrontRef} type="file" accept="image/*" className="hidden" onChange={e => setAadharFront(e.target.files?.[0] || null)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Aadhar Back *</Label>
                    <div onClick={() => aadharBackRef.current?.click()} className="border-2 border-dashed border-border rounded-lg p-3 text-center cursor-pointer hover:border-primary/50">
                      {aadharBack ? <p className="text-xs text-primary truncate">{aadharBack.name}</p> : <><Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" /><p className="text-[10px] text-muted-foreground">Upload back</p></>}
                    </div>
                    <input ref={aadharBackRef} type="file" accept="image/*" className="hidden" onChange={e => setAadharBack(e.target.files?.[0] || null)} />
                  </div>
                </div>
              </div>
            )}

            {/* Referral */}
            {(selectedRole === "reporter" || selectedRole === "paid" || selectedRole === "channel") && (
              <div className="space-y-1.5">
                <Label className="text-xs">Referral Code (Optional)</Label>
                <Input placeholder="MSS12345678" className="h-10" value={referralCode} onChange={e => setReferralCode(e.target.value.toUpperCase())} />
              </div>
            )}

            <Button type="submit" className="w-full h-11 rounded-xl" disabled={saving || processing}>
              {saving ? "Saving..." : selectedRole === "free" ? "Complete Profile" : "Continue to Payment"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
