import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Upload,
  Video,
  X,
  MapPin,
  Tag,
  Megaphone,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { INDIAN_STATES, AD_BOOST_PRICE, NEWS_CATEGORIES } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function UploadPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<string>(profile?.category || "");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState(profile?.state || "");
  const [tags, setTags] = useState("");
  const [withAd, setWithAd] = useState<"with" | "without">("without");
  const [uploading, setUploading] = useState(false);
  const [districts, setDistricts] = useState<string[]>([]);

  // Load districts from JSON file
  useEffect(() => {
    let isMounted = true;
    const normalizeStateName = (s: string) => s.replace(/\(UT\)|\(NCT\)/gi, "").replace(/\s+/g, " ").trim();

    const loadDistricts = async () => {
      if (!state) { if (isMounted) setDistricts([]); return; }
      try {
        const res = await fetch("/india-states-and-districts.json", { cache: "force-cache" });
        if (!res.ok) throw new Error("Failed to load");
        const data = (await res.json()) as { states: Array<{ state: string; districts: string[] }> };
        const byState = new Map<string, string[]>();
        for (const item of data.states) byState.set(normalizeStateName(item.state), item.districts);
        const districtsForState = byState.get(normalizeStateName(state)) || [state];
        if (isMounted) setDistricts(districtsForState);
      } catch {
        if (isMounted) setDistricts([state]);
      }
    };
    loadDistricts();
    return () => { isMounted = false; };
  }, [state]);

  // Check if user can upload
  const canUpload = profile && ["reporter", "bureau", "state_bureau", "admin"].includes(profile.role);
  const isPendingApproval = profile?.approval_status === "pending";

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      toast.error("Please select a video file");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      toast.error("Video must be less than 100MB");
      return;
    }

    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleRemoveVideo = () => {
    setVideoFile(null);
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
      setVideoPreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getAdBoostInfo = () => {
    if (!profile) return null;
    if (profile.role === "reporter") {
      return `Bureau Chief gets ₹100, State Bureau Chief gets ₹150`;
    } else if (profile.role === "bureau") {
      return `You earn ₹100, State Bureau Chief gets ₹150`;
    } else if (profile.role === "state_bureau") {
      return `You earn ₹250`;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !profile || !videoFile) {
      toast.error("Please select a video to upload");
      return;
    }

    if (!caption.trim()) {
      toast.error("Please add a caption");
      return;
    }

    if (!category) {
      toast.error("Please select a news category");
      return;
    }

    setUploading(true);

    try {
      const fileExt = videoFile.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("news-videos")
        .upload(fileName, videoFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("news-videos")
        .getPublicUrl(fileName);

      const insertData = {
        reporter_id: user.id,
        video_url: urlData.publicUrl,
        caption: caption.trim(),
        category: category as any,
        city: district || null,
        state: state || profile.state,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        with_ad: withAd === "with",
        status: "pending" as const,
      };

      const { data: insertedNews, error: insertError } = await supabase
        .from("news")
        .insert(insertData)
        .select("id")
        .single();

      if (insertError) throw insertError;

      if (withAd === "with" && insertedNews) {
        setUploading(false);
        initiatePayment({
          payment_type: "ad_boost",
          news_id: insertedNews.id,
          onSuccess: () => {
            toast.success("Video uploaded & ad boost paid! Awaiting approval.");
            navigate("/");
          },
          onFailure: () => {
            toast.info("Video uploaded but ad payment failed. You can retry later.");
            navigate("/");
          },
        });
      } else {
        toast.success("Video uploaded! Awaiting approval.");
        navigate("/");
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload video");
    } finally {
      setUploading(false);
    }
  };

  if (!canUpload) {
    return (
      <AppLayout headerTitle="Upload News">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <Video className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">
            Only approved reporters can upload news
          </p>
          <Button onClick={() => navigate("/auth?mode=register")}>
            Become a Reporter
          </Button>
        </div>
      </AppLayout>
    );
  }

  if (isPendingApproval) {
    return (
      <AppLayout headerTitle="Upload News">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <AlertCircle className="w-12 h-12 text-news-orange mb-4" />
          <h2 className="font-headline text-xl mb-2">Approval Pending</h2>
          <p className="text-muted-foreground mb-4">
            Your reporter account is pending approval from your district Bureau Chief.
            You'll be notified once approved.
          </p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout headerTitle="Upload News">
      <form onSubmit={handleSubmit} className="p-4 pb-8 max-w-lg mx-auto">
        {/* Category Info */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-sm text-muted-foreground">Your beat:</span>
          {profile?.category && <CategoryBadge category={profile.category} />}
        </div>

        <div className="space-y-2 mb-4">
          <Label>News Category *</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {NEWS_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Video Upload Area */}
        <Card className="mb-6">
          <CardContent className="p-4">
            {!videoPreview ? (
              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="font-medium mb-1">Upload Video</p>
                <p className="text-sm text-muted-foreground">
                  MP4, WebM • No time limit • Max 100MB
                </p>
              </motion.div>
            ) : (
              <div className="relative aspect-[9/16] max-h-[300px] rounded-xl overflow-hidden bg-black">
                <video
                  src={videoPreview}
                  className="w-full h-full object-contain"
                  controls
                  muted
                />
                <button
                  type="button"
                  onClick={handleRemoveVideo}
                  className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </CardContent>
        </Card>

        {/* Caption */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="caption">Caption *</Label>
          <Textarea
            id="caption"
            placeholder="Write a compelling headline for your news..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={3}
            maxLength={280}
            required
          />
          <p className="text-xs text-muted-foreground text-right">
            {caption.length}/280
          </p>
        </div>

        {/* Location */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="space-y-2">
            <Label>State</Label>
            <Select value={state} onValueChange={(v) => { setState(v); setDistrict(""); }}>
              <SelectTrigger>
                <SelectValue placeholder="Select state" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {INDIAN_STATES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>District</Label>
            <Select value={district} onValueChange={setDistrict} disabled={!state}>
              <SelectTrigger>
                <SelectValue placeholder="Select district" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {districts.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2 mb-6">
          <Label htmlFor="tags">Tags</Label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="tags"
              placeholder="breaking, exclusive, update (comma separated)"
              className="pl-10"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
        </div>

        {/* Ad Boost Option */}
        <Card className="mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Megaphone className="w-4 h-4" />
              Promotion
            </CardTitle>
            <CardDescription>
              Boost your news for more visibility
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={withAd}
              onValueChange={(v) => setWithAd(v as typeof withAd)}
              className="space-y-3"
            >
              <Label
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                  withAd === "without"
                    ? "border-primary bg-primary/10"
                    : "border-border"
                }`}
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="without" />
                  <span>Standard Upload</span>
                </div>
                <span className="text-sm text-muted-foreground">Free</span>
              </Label>
              <Label
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                  withAd === "with"
                    ? "border-primary bg-primary/10"
                    : "border-border"
                }`}
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="with" />
                  <div>
                    <span className="font-medium">Boosted</span>
                    <p className="text-xs text-muted-foreground">
                      Priority placement + Featured badge
                    </p>
                    {getAdBoostInfo() && (
                      <p className="text-[10px] text-primary mt-0.5">
                        {getAdBoostInfo()}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-sm font-bold text-primary">₹{AD_BOOST_PRICE}</span>
              </Label>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Info Alert */}
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Your news will be reviewed by your district Bureau Chief before publishing.
          </AlertDescription>
        </Alert>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full bg-gradient-breaking hover:opacity-90"
          disabled={!videoFile || !caption.trim() || uploading || processing}
        >
          {uploading || processing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {processing ? "Processing Payment..." : "Uploading..."}
            </>
          ) : withAd === "with" ? (
            `Continue to Payment (₹${AD_BOOST_PRICE})`
          ) : (
            "Submit for Review"
          )}
        </Button>
      </form>
    </AppLayout>
  );
}
