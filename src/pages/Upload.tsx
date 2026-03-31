import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Upload, Video, Image, X, MapPin, Tag, Megaphone, Loader2, AlertCircle, Lock, ImageIcon, Film,
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { INDIAN_STATES, AD_BOOST_PRICE, NEWS_CATEGORIES } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type PostType = "video" | "image" | "reel";

export default function UploadPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const [postType, setPostType] = useState<PostType>("video");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [withAd, setWithAd] = useState<"with" | "without">("without");
  const [uploading, setUploading] = useState(false);
  const [districts, setDistricts] = useState<string[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  const category = profile?.category || "";
  const state = profile?.state || "";
  const district = profile?.district || "";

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
      } catch { if (isMounted) setDistricts([state]); }
    };
    loadDistricts();
    return () => { isMounted = false; };
  }, [state]);

  const canUpload = profile && ["reporter", "bureau", "state_bureau", "admin"].includes(profile.role);
  const isPendingApproval = profile?.approval_status === "pending";

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) { toast.error("Please select a video file"); return; }
    if (file.size > 500 * 1024 * 1024) { toast.error("Video must be less than 500MB"); return; }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + imageFiles.length > 10) { toast.error("Maximum 10 images allowed"); return; }
    const validFiles = files.filter(f => f.type.startsWith("image/") && f.size <= 10 * 1024 * 1024);
    setImageFiles(prev => [...prev, ...validFiles]);
    setImagePreviews(prev => [...prev, ...validFiles.map(f => URL.createObjectURL(f))]);
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleRemoveVideo = () => {
    setVideoFile(null);
    if (videoPreview) { URL.revokeObjectURL(videoPreview); setVideoPreview(null); }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleThumbnailSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Thumbnail must be less than 5MB"); return; }
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const getAdBoostInfo = () => {
    if (!profile) return null;
    if (profile.role === "reporter") return `Bureau Chief gets ₹100, State Bureau Chief gets ₹150`;
    if (profile.role === "bureau") return `You earn ₹100, State Bureau Chief gets ₹150`;
    if (profile.role === "state_bureau") return `You earn ₹250`;
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    if (!caption.trim()) { toast.error("Please add a caption"); return; }

    // Reel upload flow
    if (postType === "reel") {
      if (!videoFile) { toast.error("Please select a video"); return; }
      setUploading(true);
      try {
        const vExt = videoFile.name.split(".").pop();
        const vName = `${user.id}/${Date.now()}.${vExt}`;
        const { error: vErr } = await supabase.storage.from("reels").upload(vName, videoFile, { cacheControl: "3600" });
        if (vErr) throw vErr;
        const { data: vUrl } = supabase.storage.from("reels").getPublicUrl(vName);

        let thumbnailUrl: string | null = null;
        if (thumbnailFile) {
          const tExt = thumbnailFile.name.split(".").pop();
          const tName = `${user.id}/thumb-${Date.now()}.${tExt}`;
          const { error: tErr } = await supabase.storage.from("reels").upload(tName, thumbnailFile, { cacheControl: "3600" });
          if (tErr) throw tErr;
          const { data: tUrl } = supabase.storage.from("reels").getPublicUrl(tName);
          thumbnailUrl = tUrl.publicUrl;
        }

        const { error: insertErr } = await supabase.from("reels").insert({
          user_id: user.id,
          title: caption.trim() || null,
          description: description.trim() || null,
          video_url: vUrl.publicUrl,
          thumbnail_url: thumbnailUrl,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean),
        } as any) as any;
        if (insertErr) throw insertErr;
        toast.success("Reel uploaded successfully!");
        navigate("/reels");
      } catch (err: any) {
        toast.error(err.message || "Failed to upload reel");
      } finally {
        setUploading(false);
      }
      return;
    }

    if (!category) { toast.error("No category assigned to your profile. Contact admin."); return; }
    if (postType === "video" && !videoFile) { toast.error("Please select a video"); return; }
    if (postType === "image" && imageFiles.length === 0) { toast.error("Please select at least one image"); return; }

    setUploading(true);
    try {
      // Upload thumbnail if provided
      let thumbnailUrl: string | null = null;
      if (thumbnailFile) {
        const ext = thumbnailFile.name.split(".").pop();
        const fileName = `${user.id}/thumb-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("news-videos").upload(fileName, thumbnailFile, { cacheControl: "3600" });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from("news-videos").getPublicUrl(fileName);
        thumbnailUrl = urlData.publicUrl;
      }

      if (postType === "video") {
        const fileExt = videoFile!.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("news-videos").upload(fileName, videoFile!, { cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("news-videos").getPublicUrl(fileName);

        const insertData = {
          reporter_id: user.id,
          video_url: urlData.publicUrl,
          caption: caption.trim() + (description.trim() ? "\n\n" + description.trim() : ""),
          thumbnail_url: thumbnailUrl,
          category: category as any,
          city: district || null,
          state: state || profile.state,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean),
          with_ad: withAd === "with",
          status: "pending" as const,
        };

        const { data: insertedNews, error: insertError } = await supabase.from("news").insert(insertData).select("id").single();
        if (insertError) throw insertError;

        if (withAd === "with" && insertedNews) {
          setUploading(false);
          initiatePayment({
            payment_type: "ad_boost",
            news_id: insertedNews.id,
            onSuccess: () => { toast.success("Video uploaded & ad boost paid!"); navigate("/"); },
            onFailure: () => { toast.info("Video uploaded but ad payment failed."); navigate("/"); },
          });
        } else {
          toast.success("Video uploaded! Awaiting approval.");
          navigate("/");
        }
      } else if (postType === "image") {
        const imageUrls: string[] = [];
        for (const file of imageFiles) {
          const ext = file.name.split(".").pop();
          const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error } = await supabase.storage.from("channel-content").upload(fileName, file, { cacheControl: "3600" });
          if (error) throw error;
          const { data: urlData } = supabase.storage.from("channel-content").getPublicUrl(fileName);
          imageUrls.push(urlData.publicUrl);
        }
        const insertData = {
          reporter_id: user.id,
          video_url: imageUrls[0],
          thumbnail_url: thumbnailUrl || imageUrls[0],
          caption: caption.trim() + (description.trim() ? "\n\n" + description.trim() : ""),
          category: category as any,
          city: district || null,
          state: state || profile.state,
          tags: [...tags.split(",").map(t => t.trim()).filter(Boolean), "image_post"],
          with_ad: withAd === "with",
          status: "pending" as const,
        };
        const { error: insertError } = await supabase.from("news").insert(insertData);
        if (insertError) throw insertError;
        toast.success("Image post uploaded! Awaiting approval.");
        navigate("/");
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload");
    } finally {
      setUploading(false);
    }
  };

  if (!canUpload) {
    return (
      <AppLayout headerTitle="Upload News">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <Video className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">Only approved reporters can upload news</p>
          <Button onClick={() => navigate("/auth?mode=register")}>Become a Reporter</Button>
        </div>
      </AppLayout>
    );
  }

  if (isPendingApproval) {
    return (
      <AppLayout headerTitle="Upload News">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <AlertCircle className="w-12 h-12 text-yellow-500 mb-4" />
          <h2 className="font-bold text-xl mb-2">Approval Pending</h2>
          <p className="text-muted-foreground mb-4">Your reporter account is pending approval.</p>
        </div>
      </AppLayout>
    );
  }

  const isSubmitDisabled = uploading || processing || !caption.trim() ||
    (postType === "video" && !videoFile) ||
    (postType === "image" && imageFiles.length === 0) ||
    (postType === "reel" && !videoFile);

  return (
    <AppLayout headerTitle="Upload News">
      <form onSubmit={handleSubmit} className="p-4 pb-8 max-w-lg mx-auto">
        {/* Fixed Profile Info */}
        <Card className="mb-4 border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Lock className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Your Assigned Beat & Location</span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div><p className="text-muted-foreground">Category</p><p className="font-medium capitalize">{category || "Not set"}</p></div>
              <div><p className="text-muted-foreground">State</p><p className="font-medium">{state || "Not set"}</p></div>
              <div><p className="text-muted-foreground">District</p><p className="font-medium">{district || "Not set"}</p></div>
            </div>
          </CardContent>
        </Card>

        {/* Post Type Selector - Video, Image & Reel */}
        <div className="flex gap-2 mb-6">
          {([
            { type: "video" as PostType, icon: Video, label: "Video" },
            { type: "image" as PostType, icon: Image, label: "Image" },
            { type: "reel" as PostType, icon: Film, label: "Reel" },
          ]).map(({ type, icon: Icon, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => setPostType(type)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-all font-medium text-sm ${
                postType === type
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/50"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {/* Video Upload Area */}
        {postType === "video" && (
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
                  <p className="text-sm text-muted-foreground">MP4, WebM • No time limit • Max 100MB</p>
                </motion.div>
              ) : (
                <div className="relative aspect-[9/16] max-h-[300px] rounded-xl overflow-hidden bg-black">
                  <video src={videoPreview} className="w-full h-full object-contain" controls muted />
                  <button type="button" onClick={handleRemoveVideo} className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors">
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} className="hidden" />
            </CardContent>
          </Card>
        )}

        {/* Reel Upload Area */}
        {postType === "reel" && (
          <Card className="mb-6">
            <CardContent className="p-4">
              {!videoPreview ? (
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                >
                  <Film className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="font-medium mb-1">Upload Reel Video</p>
                  <p className="text-sm text-muted-foreground">Short vertical video • Max 500MB</p>
                </motion.div>
              ) : (
                <div className="relative aspect-[9/16] max-h-[300px] rounded-xl overflow-hidden bg-black mx-auto">
                  <video src={videoPreview} className="w-full h-full object-contain" controls muted />
                  <button type="button" onClick={handleRemoveVideo} className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors">
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} className="hidden" />
            </CardContent>
          </Card>
        )}

        {/* Image Upload - show first image large */}
        {postType === "image" && (
          <Card className="mb-6">
            <CardContent className="p-4">
              {imagePreviews.length > 0 && (
                <div className="relative aspect-video rounded-xl overflow-hidden bg-muted mb-3">
                  <img src={imagePreviews[0]} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(0)}
                    className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70">
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <div className="grid grid-cols-4 gap-2 mb-3">
                {imagePreviews.slice(1).map((src, i) => (
                  <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => removeImage(i + 1)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/50 hover:bg-black/70">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
                {imageFiles.length < 10 && (
                  <label className="aspect-square rounded-lg border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors">
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <input type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
                  </label>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{imageFiles.length}/10 images • Max 10MB each</p>
            </CardContent>
          </Card>
        )}

        {/* Thumbnail Upload */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <Label className="text-sm font-medium mb-2 block">Thumbnail (optional)</Label>
            {!thumbnailPreview ? (
              <div
                onClick={() => thumbnailInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                <ImageIcon className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Upload custom thumbnail • Max 5MB</p>
              </div>
            ) : (
              <div className="relative aspect-video max-h-[160px] rounded-xl overflow-hidden bg-muted">
                <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
                <button type="button" onClick={() => { setThumbnailFile(null); if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview); setThumbnailPreview(null); }}
                  className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70">
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
            <input ref={thumbnailInputRef} type="file" accept="image/*" onChange={handleThumbnailSelect} className="hidden" />
          </CardContent>
        </Card>

        {/* Caption */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="caption">Caption / Headline *</Label>
          <Textarea id="caption" placeholder="Write a compelling headline for your news..." value={caption} onChange={e => setCaption(e.target.value)} rows={3} maxLength={280} required />
          <p className="text-xs text-muted-foreground text-right">{caption.length}/280</p>
        </div>

        {/* Description */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" placeholder="Add more details about your news..." value={description} onChange={e => setDescription(e.target.value)} rows={4} maxLength={5000} />
          <p className="text-xs text-muted-foreground text-right">{description.length}/5000</p>
        </div>

        {/* Tags */}
        <div className="space-y-2 mb-6">
          <Label htmlFor="tags">Tags</Label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input id="tags" placeholder="breaking, exclusive, update (comma separated)" className="pl-10" value={tags} onChange={e => setTags(e.target.value)} />
          </div>
        </div>

        {/* Ad Boost Option - only for video */}
        {postType === "video" && (
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2"><Megaphone className="w-4 h-4" /> Promotion</CardTitle>
              <CardDescription>Boost your news for more visibility</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={withAd} onValueChange={v => setWithAd(v as typeof withAd)} className="space-y-3">
                <Label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${withAd === "without" ? "border-primary bg-primary/10" : "border-border"}`}>
                  <div className="flex items-center gap-2"><RadioGroupItem value="without" /><span>Standard Upload</span></div>
                  <span className="text-sm text-muted-foreground">Free</span>
                </Label>
                <Label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${withAd === "with" ? "border-primary bg-primary/10" : "border-border"}`}>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="with" />
                    <div>
                      <span className="font-medium">Boosted</span>
                      <p className="text-xs text-muted-foreground">Priority placement + Featured badge</p>
                      {getAdBoostInfo() && <p className="text-[10px] text-primary mt-0.5">{getAdBoostInfo()}</p>}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary">₹{AD_BOOST_PRICE}</span>
                </Label>
              </RadioGroup>
            </CardContent>
          </Card>
        )}

        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Your post will be reviewed by your district Bureau Chief before publishing.</AlertDescription>
        </Alert>

        {/* Upload Reel Link */}
        <Button
          type="button"
          variant="outline"
          className="w-full mb-4 border-[hsl(0,100%,50%)]/30 text-[hsl(0,100%,50%)] hover:bg-[hsl(0,100%,50%)]/10"
          onClick={() => navigate("/upload-reel")}
        >
          <Film className="w-4 h-4 mr-2" /> Upload a Reel Instead
        </Button>

        {/* Submit Button - RED bg, WHITE text */}
        <Button
          type="submit"
          className="w-full bg-[hsl(0,100%,50%)] hover:bg-[hsl(0,100%,42%)] text-white font-bold text-base py-6"
          disabled={isSubmitDisabled}
        >
          {uploading || processing ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{processing ? "Processing Payment..." : "Uploading..."}</>
          ) : withAd === "with" && postType === "video" ? (
            `Continue to Payment (₹${AD_BOOST_PRICE})`
          ) : (
            "Submit for Review"
          )}
        </Button>
      </form>
    </AppLayout>
  );
}
