import { useState, useRef, useEffect } from "react";
import { chunkedUpload } from "@/lib/chunkedUpload";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Upload, Video, Image, X, MapPin, Tag, Megaphone, Loader2, AlertCircle, Lock, ImageIcon, Film,
  ChevronDown, Info, Sparkles, RotateCcw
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
import { Progress } from "@/components/ui/progress";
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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadSpeed, setUploadSpeed] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [districts, setDistricts] = useState<string[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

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

  const canUpload = !!profile;
  const isPendingApproval = profile?.approval_status === "pending";

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) { toast.error("Please select a video file"); return; }
    if (file.size > 5 * 1024 * 1024 * 1024) { toast.error("Video must be less than 5GB"); return; }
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

    if (postType === "reel") {
      if (!videoFile) { toast.error("Please select a video"); return; }
      setUploading(true);
      setUploadProgress(20);
      setUploadMessage(videoFile.size >= 50 * 1024 * 1024 ? "Preparing resumable upload…" : "Preparing upload…");
      setUploadSpeed("");
      setUploadError("");
      try {
        const vExt = videoFile.name.split(".").pop();
      const vName = `${user.id}/${Date.now()}.${vExt}`;
      const videoPublicUrl = await chunkedUpload("reels", vName, videoFile, {
        onProgress: (p) => setUploadProgress(Math.round(p * 0.6)),
        onStatus: (status) => {
          setUploadMessage(status.message);
          if (status.speedBytesPerSecond) setUploadSpeed(`${(status.speedBytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`);
        },
      });
      setUploadProgress(60);
      setUploadMessage("Saving reel details…");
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
        setUploadProgress(80);

        const { error: insertErr } = await supabase.from("reels").insert({
          user_id: user.id,
          title: caption.trim() || null,
          description: description.trim() || null,
          video_url: vUrl.publicUrl,
          thumbnail_url: thumbnailUrl,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean),
        } as any) as any;
        if (insertErr) throw insertErr;
        setUploadProgress(100);
        toast.success("Reel published! 🎉");
        navigate("/reels");
      } catch (err: any) {
        const message = err.message || "Failed to upload reel. Check your connection and retry.";
        setUploadError(message);
        setUploadMessage("Upload paused or failed");
        toast.error(message);
      } finally {
        setUploading(false);
      }
      return;
    }

    if (!category) { toast.error("No category assigned to your profile. Contact admin."); return; }
    if (postType === "video" && !videoFile) { toast.error("Please select a video"); return; }
    if (postType === "image" && imageFiles.length === 0) { toast.error("Please select at least one image"); return; }

    setUploading(true);
    setUploadProgress(10);
    setUploadMessage(videoFile && videoFile.size >= 50 * 1024 * 1024 ? "Preparing resumable upload…" : "Preparing upload…");
    setUploadSpeed("");
    setUploadError("");
    try {
      let thumbnailUrl: string | null = null;
      if (thumbnailFile) {
        const ext = thumbnailFile.name.split(".").pop();
        const fileName = `${user.id}/thumb-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("news-videos").upload(fileName, thumbnailFile, { cacheControl: "3600" });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from("news-videos").getPublicUrl(fileName);
        thumbnailUrl = urlData.publicUrl;
      }
      setUploadProgress(30);

      if (postType === "video") {
        const fileExt = videoFile!.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        const videoPublicUrl = await chunkedUpload("news-videos", fileName, videoFile!, {
          onProgress: (p) => setUploadProgress(30 + Math.round(p * 0.4)),
          onStatus: (status) => {
            setUploadMessage(status.message);
            if (status.speedBytesPerSecond) setUploadSpeed(`${(status.speedBytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`);
          },
        });
        setUploadProgress(70);
        setUploadMessage("Saving video details…");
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
          status: "approved" as const,
        };

        const { data: insertedNews, error: insertError } = await supabase.from("news").insert(insertData).select("id").single();
        if (insertError) throw insertError;
        setUploadProgress(90);

        if (withAd === "with" && insertedNews) {
          setUploading(false);
          initiatePayment({
            payment_type: "ad_boost",
            news_id: insertedNews.id,
            onSuccess: () => { toast.success("Video published & ad boost paid! 🎉"); navigate("/"); },
            onFailure: () => { toast.info("Video published but ad payment failed."); navigate("/"); },
          });
        } else {
          setUploadProgress(100);
          toast.success("Video published! 🎉");
          navigate("/");
        }
      } else if (postType === "image") {
        const imageUrls: string[] = [];
        for (let i = 0; i < imageFiles.length; i++) {
          const file = imageFiles[i];
          const ext = file.name.split(".").pop();
          const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error } = await supabase.storage.from("channel-content").upload(fileName, file, { cacheControl: "3600" });
          if (error) throw error;
          const { data: urlData } = supabase.storage.from("channel-content").getPublicUrl(fileName);
          imageUrls.push(urlData.publicUrl);
          setUploadProgress(30 + Math.floor((i / imageFiles.length) * 50));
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
          status: "approved" as const,
        };
        const { error: insertError } = await supabase.from("news").insert(insertData);
        if (insertError) throw insertError;
        setUploadProgress(100);
        toast.success("Image post published! 🎉");
        navigate("/");
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      const message = error.message || "Failed to upload. Check your internet connection and retry.";
      setUploadError(message);
      setUploadMessage("Upload paused or failed");
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  if (!canUpload) {
    return (
      <AppLayout headerTitle="Upload">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Video className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-bold mb-2">Become a Creator</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs">Only approved reporters can upload news content. Register as a reporter to start creating.</p>
          <Button onClick={() => navigate("/auth?mode=register")} className="rounded-full px-8">Get Started</Button>
        </div>
      </AppLayout>
    );
  }

  if (isPendingApproval) {
    return (
      <AppLayout headerTitle="Upload">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6">
          <div className="w-20 h-20 rounded-full bg-yellow-500/10 flex items-center justify-center mb-4">
            <AlertCircle className="w-10 h-10 text-yellow-500" />
          </div>
          <h2 className="text-lg font-bold mb-2">Approval Pending</h2>
          <p className="text-sm text-muted-foreground">Your reporter account is under review. You'll be notified once approved.</p>
        </div>
      </AppLayout>
    );
  }

  const isSubmitDisabled = uploading || processing || !caption.trim() ||
    (postType === "video" && !videoFile) ||
    (postType === "image" && imageFiles.length === 0) ||
    (postType === "reel" && !videoFile);

  const hasContent = videoFile || imageFiles.length > 0;

  return (
    <AppLayout headerTitle="Create" showSearch={false}>
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
        {/* Upload Progress */}
        {(uploading || uploadError) && (
          <div className="px-4 pt-3">
            <div className="flex items-center gap-2 mb-1.5">
              {uploadError ? <AlertCircle className="w-4 h-4 text-destructive" /> : uploadMessage.includes("Retrying") ? <RotateCcw className="w-4 h-4 animate-spin text-primary" /> : <Loader2 className="w-4 h-4 animate-spin text-primary" />}
              <span className="text-xs font-medium">{uploadMessage || "Uploading..."} {uploadProgress}%</span>
              {uploadSpeed && !uploadError && <span className="ml-auto text-[11px] text-muted-foreground">{uploadSpeed}</span>}
            </div>
            <Progress value={uploadProgress} className="h-1.5" />
            {uploadError && <p className="mt-2 text-xs text-destructive">{uploadError} Select the same file and upload again to resume saved progress.</p>}
          </div>
        )}

        {/* Post Type Selector — YouTube Studio style */}
        <div className="flex border-b border-border">
          {([
            { type: "video" as PostType, icon: Video, label: "Video" },
            { type: "image" as PostType, icon: Image, label: "Photos" },
            { type: "reel" as PostType, icon: Film, label: "Short" },
          ]).map(({ type, icon: Icon, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => setPostType(type)}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-all relative ${
                postType === type ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
              {postType === type && (
                <motion.div layoutId="upload-tab" className="absolute bottom-0 inset-x-4 h-0.5 bg-primary rounded-t-full" />
              )}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-5">
          {/* Media Upload Area */}
          {(postType === "video" || postType === "reel") && (
            <div>
              {!videoPreview ? (
                <motion.div
                  whileHover={{ scale: 1.005 }}
                  whileTap={{ scale: 0.995 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-2xl p-10 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
                >
                  <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                    <Upload className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="font-semibold text-base mb-1">
                    {postType === "reel" ? "Upload Short Video" : "Upload Video"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {postType === "reel" ? "Vertical video recommended • Up to 5GB" : "MP4, WebM • No time limit • Up to 5GB"}
                  </p>
                  <Button type="button" variant="outline" size="sm" className="mt-4 rounded-full">
                    Select File
                  </Button>
                </motion.div>
              ) : (
                <div className={`relative rounded-2xl overflow-hidden bg-black ${postType === "reel" ? "aspect-[9/16] max-h-[320px] mx-auto max-w-[180px]" : "aspect-video"}`}>
                  <video src={videoPreview} className="w-full h-full object-contain" controls muted />
                  <button type="button" onClick={handleRemoveVideo}
                    className="absolute top-2 right-2 p-2 rounded-full bg-black/60 hover:bg-black/80 transition-colors">
                    <X className="w-4 h-4 text-white" />
                  </button>
                  <div className="absolute bottom-2 left-2 px-2 py-1 rounded bg-black/60 text-white text-[10px]">
                    {videoFile && `${(videoFile.size / (1024 * 1024)).toFixed(1)} MB`}
                  </div>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} className="hidden" />
            </div>
          )}

          {postType === "image" && (
            <div>
              {imagePreviews.length > 0 && (
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-muted mb-3">
                  <img src={imagePreviews[0]} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(0)}
                    className="absolute top-2 right-2 p-2 rounded-full bg-black/60 hover:bg-black/80">
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <div className="grid grid-cols-4 gap-2 mb-3">
                {imagePreviews.slice(1).map((src, i) => (
                  <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-muted">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => removeImage(i + 1)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/60">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
                {imageFiles.length < 10 && (
                  <label className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors gap-1">
                    <Upload className="w-5 h-5 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">Add</span>
                    <input type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
                  </label>
                )}
              </div>
              {imageFiles.length > 0 && (
                <p className="text-xs text-muted-foreground">{imageFiles.length}/10 photos</p>
              )}
            </div>
          )}

          {/* Title / Caption */}
          <div>
            <Label htmlFor="caption" className="text-sm font-medium mb-1.5 block">Title (required)</Label>
            <Input
              id="caption"
              placeholder="Add a title that describes your content"
              value={caption}
              onChange={e => setCaption(e.target.value)}
              maxLength={280}
              className="text-base h-12"
            />
            <p className="text-[10px] text-muted-foreground text-right mt-1">{caption.length}/280</p>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-sm font-medium mb-1.5 block">Description</Label>
            <Textarea
              id="description"
              placeholder="Tell viewers about your content"
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              maxLength={5000}
              className="resize-none"
            />
            <p className="text-[10px] text-muted-foreground text-right mt-1">{description.length}/5,000</p>
          </div>

          {/* Thumbnail */}
          <div>
            <Label className="text-sm font-medium mb-1.5 block">Thumbnail</Label>
            {!thumbnailPreview ? (
              <div
                onClick={() => thumbnailInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-4 text-center cursor-pointer hover:border-primary/50 transition-colors flex items-center gap-3"
              >
                <div className="w-24 h-14 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <ImageIcon className="w-6 h-6 text-muted-foreground" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium">Upload thumbnail</p>
                  <p className="text-[10px] text-muted-foreground">Set a custom thumbnail for better engagement</p>
                </div>
              </div>
            ) : (
              <div className="relative w-40 aspect-video rounded-xl overflow-hidden bg-muted">
                <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
                <button type="button" onClick={() => { setThumbnailFile(null); if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview); setThumbnailPreview(null); }}
                  className="absolute top-1 right-1 p-1.5 rounded-full bg-black/60">
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            )}
            <input ref={thumbnailInputRef} type="file" accept="image/*" onChange={handleThumbnailSelect} className="hidden" />
          </div>

          {/* More Details Toggle */}
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-2 text-sm text-primary font-medium w-full"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${showDetails ? "rotate-180" : ""}`} />
            {showDetails ? "Less options" : "More options"}
          </button>

          {showDetails && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Beat & Location Info */}
              <div className="p-3 rounded-xl bg-muted/50 border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium">Your Beat & Location</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div><p className="text-muted-foreground">Category</p><p className="font-medium capitalize">{category || "Not set"}</p></div>
                  <div><p className="text-muted-foreground">State</p><p className="font-medium">{state || "Not set"}</p></div>
                  <div><p className="text-muted-foreground">District</p><p className="font-medium">{district || "Not set"}</p></div>
                </div>
              </div>

              {/* Tags */}
              <div>
                <Label htmlFor="tags" className="text-sm font-medium mb-1.5 block">Tags</Label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="tags" placeholder="breaking, exclusive (comma separated)" className="pl-10" value={tags} onChange={e => setTags(e.target.value)} />
                </div>
              </div>

              {/* Ad Boost - only for video */}
              {postType === "video" && (
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="p-3 bg-muted/30 border-b border-border">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">Promotion</span>
                    </div>
                  </div>
                  <div className="p-3">
                    <RadioGroup value={withAd} onValueChange={v => setWithAd(v as typeof withAd)} className="space-y-2">
                      <Label className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${withAd === "without" ? "border-primary bg-primary/5" : "border-border"}`}>
                        <div className="flex items-center gap-2"><RadioGroupItem value="without" /><span className="text-sm">Standard</span></div>
                        <span className="text-xs text-muted-foreground">Free</span>
                      </Label>
                      <Label className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${withAd === "with" ? "border-primary bg-primary/5" : "border-border"}`}>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="with" />
                          <div>
                            <span className="text-sm font-medium">Boosted</span>
                            <p className="text-[10px] text-muted-foreground">Priority + Featured badge</p>
                            {getAdBoostInfo() && <p className="text-[10px] text-primary mt-0.5">{getAdBoostInfo()}</p>}
                          </div>
                        </div>
                        <span className="text-sm font-bold text-primary">₹{AD_BOOST_PRICE}</span>
                      </Label>
                    </RadioGroup>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Submit */}
          <div className="pt-2 pb-4">
            <Button
              type="submit"
              className="w-full h-12 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base"
              disabled={isSubmitDisabled}
            >
              {uploading || processing ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{processing ? "Processing..." : "Publishing..."}</>
              ) : withAd === "with" && postType === "video" ? (
                `Publish & Pay ₹${AD_BOOST_PRICE}`
              ) : (
                "Publish"
              )}
            </Button>
          </div>
        </div>
      </form>
    </AppLayout>
  );
}
