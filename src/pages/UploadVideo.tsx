import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload as UploadIcon, Video, X, Loader2, Image as ImageIcon, Film, RotateCcw, AlertCircle } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { chunkedUpload } from "@/lib/chunkedUpload";
import { toast } from "sonner";

type Mode = "video" | "short";

// 5 GB hard cap (matches storage bucket limit)
const MAX_BYTES = 5 * 1024 * 1024 * 1024;

export default function UploadVideo() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();

  const [mode, setMode] = useState<Mode>("video");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("entertainment");
  const [tags, setTags] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadSpeed, setUploadSpeed] = useState("");
  const [uploadError, setUploadError] = useState("");

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  if (!user) {
    return (
      <AppLayout headerTitle="Upload">
        <div className="flex flex-col items-center justify-center py-24 text-center px-6">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Video className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-bold mb-2">Sign in to upload</h2>
          <p className="text-sm text-muted-foreground mb-6">Anyone with an account can upload videos and shorts.</p>
          <Button onClick={() => navigate("/auth")} className="rounded-full px-8">Sign in</Button>
        </div>
      </AppLayout>
    );
  }

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) { toast.error("Please select a video file"); return; }
    if (file.size > MAX_BYTES) { toast.error("Maximum file size is 5GB"); return; }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleThumbSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image"); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("Thumbnail must be less than 10MB"); return; }
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const removeVideo = () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoFile(null);
    setVideoPreview(null);
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const removeThumb = () => {
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    setThumbnailFile(null);
    setThumbnailPreview(null);
    if (thumbInputRef.current) thumbInputRef.current.value = "";
  };

  const ensureCreatorRole = async () => {
    if (!profile) return;
    if (profile.role === "free") {
      await supabase.from("profiles").update({ role: "channel" as any }).eq("id", profile.id);
      await refreshProfile();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) { toast.error("Please select a video"); return; }
    if (!title.trim()) { toast.error("Please add a title"); return; }

    setUploading(true);
    setProgress(5);
    setUploadMessage(videoFile.size >= 50 * 1024 * 1024 ? "Preparing resumable upload…" : "Preparing upload…");
    setUploadSpeed("");
    setUploadError("");

    try {
      await ensureCreatorRole();

      const bucket = mode === "short" ? "reels" : "news-videos";
      const ext = videoFile.name.split(".").pop() || "mp4";
      const path = `${user.id}/${Date.now()}.${ext}`;

      const videoUrl = await chunkedUpload(bucket, path, videoFile, {
        onProgress: (p) => setProgress(Math.max(5, Math.min(80, Math.round(p * 0.8)))),
        onStatus: (status) => {
          setUploadMessage(status.message);
          if (status.phase === "retrying") setUploadError("");
          if (status.speedBytesPerSecond) setUploadSpeed(`${(status.speedBytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`);
        },
      });
      setProgress(85);
      setUploadMessage("Processing thumbnail and details…");

      let thumbnailUrl: string | null = null;
      if (thumbnailFile) {
        const tExt = thumbnailFile.name.split(".").pop() || "jpg";
        const tPath = `${user.id}/thumb-${Date.now()}.${tExt}`;
        const { error: tErr } = await supabase.storage.from(bucket).upload(tPath, thumbnailFile, { cacheControl: "3600", upsert: true });
        if (tErr) throw tErr;
        const { data: tData } = supabase.storage.from(bucket).getPublicUrl(tPath);
        thumbnailUrl = tData.publicUrl;
      }
      setProgress(92);

      const tagList = tags.split(",").map(t => t.trim()).filter(Boolean);

      if (mode === "short") {
        const { error } = await supabase.from("reels").insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim() || null,
          video_url: videoUrl,
          thumbnail_url: thumbnailUrl,
          tags: tagList,
        } as any);
        if (error) throw error;
        setProgress(100);
        toast.success("Short published! 🎉");
        navigate("/reels");
      } else {
        const { error } = await supabase.from("news").insert({
          reporter_id: user.id,
          video_url: videoUrl,
          thumbnail_url: thumbnailUrl,
          caption: title.trim() + (description.trim() ? "\n\n" + description.trim() : ""),
          category: category as any,
          tags: tagList,
          status: "approved" as const,
        } as any);
        if (error) throw error;
        setProgress(100);
        toast.success("Video published! 🎉");
        navigate("/");
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      const message = err.message || "Failed to upload. Check your internet connection and retry.";
      setUploadError(message);
      setUploadMessage("Upload paused or failed");
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppLayout headerTitle="Create" showSearch={false}>
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto pb-24">
        {(uploading || uploadError) && (
          <div className="px-4 pt-3 sticky top-[52px] z-20 bg-background/90 backdrop-blur">
            <div className="flex items-center gap-2 mb-1.5">
              {uploadError ? <AlertCircle className="w-4 h-4 text-destructive" /> : uploadMessage.includes("Retrying") ? <RotateCcw className="w-4 h-4 animate-spin text-primary" /> : <Loader2 className="w-4 h-4 animate-spin text-primary" />}
              <span className="text-xs font-medium">{uploadMessage || "Uploading…"} {progress}%</span>
              {uploadSpeed && !uploadError && <span className="ml-auto text-[11px] text-muted-foreground">{uploadSpeed}</span>}
            </div>
            <Progress value={progress} className="h-1.5" />
            {uploadError && <p className="mt-2 text-xs text-destructive">{uploadError} Select the same file and press Publish again to resume saved progress.</p>}
          </div>
        )}

        {/* Mode tabs */}
        <div className="flex border-b border-border">
          {([
            { type: "video" as Mode, icon: Video, label: "Video" },
            { type: "short" as Mode, icon: Film, label: "Short" },
          ]).map(({ type, icon: Icon, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => setMode(type)}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium relative ${
                mode === type ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
              {mode === type && (
                <motion.div layoutId="upload-mode" className="absolute bottom-0 inset-x-4 h-0.5 bg-primary rounded-t-full" />
              )}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-5">
          {/* Video selector */}
          {!videoPreview ? (
            <motion.div
              whileHover={{ scale: 1.005 }}
              whileTap={{ scale: 0.995 }}
              onClick={() => videoInputRef.current?.click()}
              className="border-2 border-dashed border-border rounded-2xl p-10 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
            >
              <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                <UploadIcon className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="font-semibold text-base mb-1">
                {mode === "short" ? "Upload Short" : "Upload Video"}
              </p>
              <p className="text-xs text-muted-foreground">
                Any format • Up to 5GB • {mode === "short" ? "Vertical 9:16" : "Any aspect ratio"}
              </p>
              <Button type="button" variant="outline" size="sm" className="mt-4 rounded-full">Select file</Button>
            </motion.div>
          ) : (
            <div className={`relative rounded-2xl overflow-hidden bg-black ${mode === "short" ? "aspect-[9/16] max-h-[360px] mx-auto max-w-[200px]" : "aspect-video"}`}>
              <video src={videoPreview} className="w-full h-full object-contain" controls muted />
              <button type="button" onClick={removeVideo}
                className="absolute top-2 right-2 p-2 rounded-full bg-black/60 hover:bg-black/80">
                <X className="w-4 h-4 text-white" />
              </button>
              {videoFile && (
                <div className="absolute bottom-2 left-2 px-2 py-1 rounded bg-black/60 text-white text-[10px]">
                  {(videoFile.size / (1024 * 1024)).toFixed(1)} MB
                </div>
              )}
            </div>
          )}
          <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />

          {/* Thumbnail */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Thumbnail (optional)</Label>
            {thumbnailPreview ? (
              <div className="relative aspect-video w-full max-w-xs rounded-xl overflow-hidden bg-muted">
                <img src={thumbnailPreview} alt="" className="w-full h-full object-cover" />
                <button type="button" onClick={removeThumb} className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70">
                  <X className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => thumbInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-border hover:border-primary/50 text-sm">
                <ImageIcon className="w-4 h-4" /> Upload thumbnail
              </button>
            )}
            <input ref={thumbInputRef} type="file" accept="image/*" onChange={handleThumbSelect} className="hidden" />
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a title that describes your video" maxLength={120} />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="desc" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Description</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell viewers about your video" rows={4} />
          </div>

          {/* Category — videos only */}
          {mode === "video" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {NEWS_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Tags */}
          <div className="space-y-1.5">
            <Label htmlFor="tags" className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tags</Label>
            <Input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="comma, separated, tags" />
          </div>

          <Button type="submit" disabled={uploading || !videoFile || !title.trim()} className="w-full rounded-full h-12 font-semibold">
            {uploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading…</> : "Publish"}
          </Button>
        </div>
      </form>
    </AppLayout>
  );
}