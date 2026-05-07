import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload, Video, Image, X, Tag, Loader2, AlertCircle, ImageIcon, Film, RotateCcw } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { chunkedUpload } from "@/lib/chunkedUpload";
import { toast } from "sonner";

type PostType = "video" | "image" | "reel";

export default function ChannelUploadPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const [postType, setPostType] = useState<PostType>("video");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadSpeed, setUploadSpeed] = useState("");
  const [uploadError, setUploadError] = useState("");

  const isChannel = profile?.role === "channel";

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleThumbnailSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Thumbnail must be less than 5MB"); return; }
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    if (!title.trim()) { toast.error("Please add a title"); return; }

    // Reel upload flow
    if (postType === "reel") {
      if (!videoFile) { toast.error("Please select a video"); return; }
      setUploading(true);
      setUploadProgress(5);
      setUploadMessage(videoFile.size >= 50 * 1024 * 1024 ? "Preparing resumable upload…" : "Preparing upload…");
      setUploadSpeed("");
      setUploadError("");
      try {
        const vExt = videoFile.name.split(".").pop();
        const vName = `${user.id}/${Date.now()}.${vExt}`;
        await chunkedUpload("reels", vName, videoFile, {
          onProgress: (p) => setUploadProgress(Math.max(5, Math.min(80, Math.round(p * 0.8)))),
          onStatus: (status) => {
            setUploadMessage(status.message);
            if (status.speedBytesPerSecond) setUploadSpeed(`${(status.speedBytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`);
          },
        });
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

        const { error: insertErr } = await supabase.from("reels").insert({
          user_id: user.id,
          title: title.trim() || null,
          description: description.trim() || null,
          video_url: vUrl.publicUrl,
          thumbnail_url: thumbnailUrl,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean),
        } as any) as any;
        if (insertErr) throw insertErr;
        setUploadProgress(100);
        toast.success("Reel uploaded successfully!");
        navigate("/reels");
      } catch (err: any) {
        const message = err.message || "Failed to upload reel. Check your internet connection and retry.";
        setUploadError(message);
        setUploadMessage("Upload paused or failed");
        toast.error(message);
      } finally {
        setUploading(false);
      }
      return;
    }

    setUploading(true);
    setUploadProgress(5);
    setUploadMessage(videoFile && videoFile.size >= 50 * 1024 * 1024 ? "Preparing resumable upload…" : "Preparing upload…");
    setUploadSpeed("");
    setUploadError("");
    try {
      let videoUrl: string | null = null;
      let imageUrls: string[] = [];
      let thumbnailUrl: string | null = null;

      // Upload thumbnail
      if (thumbnailFile) {
        const ext = thumbnailFile.name.split(".").pop();
        const fileName = `${user.id}/thumb-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("channel-content").upload(fileName, thumbnailFile, { cacheControl: "3600" });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from("channel-content").getPublicUrl(fileName);
        thumbnailUrl = urlData.publicUrl;
      }

      if (postType === "video" && videoFile) {
        const ext = videoFile.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}.${ext}`;
        await chunkedUpload("channel-content", fileName, videoFile, {
          onProgress: (p) => setUploadProgress(Math.max(5, Math.min(80, Math.round(p * 0.8)))),
          onStatus: (status) => {
            setUploadMessage(status.message);
            if (status.speedBytesPerSecond) setUploadSpeed(`${(status.speedBytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`);
          },
        });
        setUploadMessage("Saving post details…");
        const { data: urlData } = supabase.storage.from("channel-content").getPublicUrl(fileName);
        videoUrl = urlData.publicUrl;
      }

      if (postType === "image" && imageFiles.length > 0) {
        for (const file of imageFiles) {
          const ext = file.name.split(".").pop();
          const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error } = await supabase.storage.from("channel-content").upload(fileName, file, { cacheControl: "3600" });
          if (error) throw error;
          const { data: urlData } = supabase.storage.from("channel-content").getPublicUrl(fileName);
          imageUrls.push(urlData.publicUrl);
        }
      }

      const { error: insertError } = await supabase
        .from("channel_posts")
        .insert({
          channel_id: user.id,
          post_type: postType,
          title: title.trim(),
          description: description.trim() || null,
          video_url: videoUrl,
          image_urls: imageUrls,
          thumbnail_url: thumbnailUrl || (postType === "image" && imageUrls[0] ? imageUrls[0] : null),
          content: null,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean),
          status: "approved" as any,
        } as any);

      if (insertError) throw insertError;
      setUploadProgress(100);
      toast.success("Post uploaded successfully!");
      navigate("/channels");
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

  if (!isChannel) {
    return (
      <AppLayout headerTitle="Channel Upload">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <Video className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">Only channel accounts can post content</p>
          <Button onClick={() => navigate("/auth?mode=register")}>Create a Channel</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout headerTitle="Create Post">
      <form onSubmit={handleSubmit} className="p-4 pb-8 max-w-lg mx-auto">
        {(uploading || uploadError) && (
          <div className="mb-4 rounded-lg border border-border bg-card p-3">
            <div className="flex items-center gap-2 mb-2">
              {uploadError ? <AlertCircle className="w-4 h-4 text-destructive" /> : uploadMessage.includes("Retrying") ? <RotateCcw className="w-4 h-4 animate-spin text-primary" /> : <Loader2 className="w-4 h-4 animate-spin text-primary" />}
              <span className="text-xs font-medium">{uploadMessage || "Uploading…"} {uploadProgress}%</span>
              {uploadSpeed && !uploadError && <span className="ml-auto text-[11px] text-muted-foreground">{uploadSpeed}</span>}
            </div>
            <Progress value={uploadProgress} className="h-1.5" />
            {uploadError && <p className="mt-2 text-xs text-destructive">{uploadError} Select the same file and upload again to resume saved progress.</p>}
          </div>
        )}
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

        {/* Title */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="title">Title *</Label>
          <Input id="title" placeholder="Give your post a title..." value={title} onChange={e => setTitle(e.target.value)} required maxLength={200} />
        </div>

        {/* Description - always shown */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" placeholder="Add a description..." value={description} onChange={e => setDescription(e.target.value)} rows={4} maxLength={5000} />
          <p className="text-xs text-muted-foreground text-right">{description.length}/5000</p>
        </div>

        {/* Video Upload */}
        {postType === "video" && (
          <Card className="mb-6">
            <CardContent className="p-4">
              {!videoPreview ? (
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                >
                  <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="font-medium mb-1">Upload Video</p>
                  <p className="text-sm text-muted-foreground">MP4, WebM • Max 500MB</p>
                </motion.div>
              ) : (
                <div className="relative aspect-video max-h-[300px] rounded-xl overflow-hidden bg-black">
                  <video src={videoPreview} className="w-full h-full object-contain" controls muted />
                  <button type="button" onClick={() => { setVideoFile(null); if (videoPreview) URL.revokeObjectURL(videoPreview); setVideoPreview(null); }}
                    className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70">
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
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
                  <button type="button" onClick={() => { setVideoFile(null); if (videoPreview) URL.revokeObjectURL(videoPreview); setVideoPreview(null); }}
                    className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70">
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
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

        {/* Tags */}
        <div className="space-y-2 mb-6">
          <Label htmlFor="tags">Tags</Label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input id="tags" placeholder="fun, trending, music (comma separated)" className="pl-10" value={tags} onChange={e => setTags(e.target.value)} />
          </div>
        </div>

        <Button type="submit" className="w-full bg-[hsl(0,100%,50%)] hover:bg-[hsl(0,100%,42%)] text-white font-bold text-base py-6" disabled={uploading || !title.trim() || (postType === "video" && !videoFile) || (postType === "image" && imageFiles.length === 0) || (postType === "reel" && !videoFile)}>
          {uploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading...</> : "Upload"}
        </Button>
      </form>
    </AppLayout>
  );
}
