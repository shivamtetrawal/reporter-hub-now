import { useState, useRef } from "react";
import { chunkedUpload } from "@/lib/chunkedUpload";
import { useNavigate } from "react-router-dom";
import { Upload, X, Tag, Loader2, AlertCircle, ImageIcon, Film, RotateCcw } from "lucide-react";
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
import { toast } from "sonner";

const ALLOWED_ROLES = ["paid", "reporter", "channel", "bureau", "state_bureau", "admin"];

export default function UploadReelPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadSpeed, setUploadSpeed] = useState("");
  const [uploadError, setUploadError] = useState("");

  const canUpload = profile && ALLOWED_ROLES.includes(profile.role);

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) { toast.error("Please select a video file"); return; }
    if (file.size > 5 * 1024 * 1024 * 1024) { toast.error("Reel must be under 5GB"); return; }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleThumbnailSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Thumbnail must be under 5MB"); return; }
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !videoFile) return;

    setUploading(true);
    setUploadProgress(5);
    setUploadMessage(videoFile.size >= 50 * 1024 * 1024 ? "Preparing resumable upload…" : "Preparing upload…");
    setUploadSpeed("");
    setUploadError("");
    try {
      // Upload video
      const vExt = videoFile.name.split(".").pop();
      const vName = `${user.id}/${Date.now()}.${vExt}`;
      const videoPublicUrl = await chunkedUpload("reels", vName, videoFile, {
        onProgress: (p) => setUploadProgress(Math.max(5, Math.min(85, Math.round(p * 0.85)))),
        onStatus: (status) => {
          setUploadMessage(status.message);
          if (status.speedBytesPerSecond) setUploadSpeed(`${(status.speedBytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`);
        },
      });
      setUploadMessage("Saving reel details…");
      const vUrl = { publicUrl: videoPublicUrl };

      // Upload thumbnail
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
      console.error("Reel upload error:", err);
      const message = err.message || "Failed to upload reel. Check your internet connection and retry.";
      setUploadError(message);
      setUploadMessage("Upload paused or failed");
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  if (!canUpload) {
    return (
      <AppLayout headerTitle="Upload Reel">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <Film className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">Upgrade to Supporter or higher to upload reels</p>
          <Button onClick={() => navigate("/settings/subscription")}>Upgrade Now</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout headerTitle="Upload Reel">
      <form onSubmit={handleSubmit} className="p-4 pb-24 max-w-lg mx-auto">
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
        {/* Video Upload */}
        <Card className="mb-6 glass-card">
          <CardContent className="p-4">
            {!videoPreview ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="font-medium mb-1">Upload Reel Video</p>
                <p className="text-sm text-muted-foreground">Short vertical video • Max 500MB</p>
              </div>
            ) : (
              <div className="relative aspect-[9/16] max-h-[400px] rounded-xl overflow-hidden bg-black mx-auto">
                <video src={videoPreview} className="w-full h-full object-contain" controls muted />
                <button
                  type="button"
                  onClick={() => { setVideoFile(null); URL.revokeObjectURL(videoPreview); setVideoPreview(null); }}
                  className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
          </CardContent>
        </Card>

        {/* Title */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="title">Title</Label>
          <Input id="title" placeholder="Add a catchy title..." value={title} onChange={e => setTitle(e.target.value)} maxLength={200} className="glass-card" />
        </div>

        {/* Description */}
        <div className="space-y-2 mb-4">
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" placeholder="Describe your reel..." value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={2000} className="glass-card" />
          <p className="text-xs text-muted-foreground text-right">{description.length}/2000</p>
        </div>

        {/* Thumbnail */}
        <Card className="mb-6 glass-card">
          <CardContent className="p-4">
            <Label className="text-sm font-medium mb-2 block">Thumbnail (optional)</Label>
            {!thumbnailPreview ? (
              <div
                onClick={() => thumbnailInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                <ImageIcon className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Upload cover image • Max 5MB</p>
              </div>
            ) : (
              <div className="relative aspect-[9/16] max-h-[200px] rounded-xl overflow-hidden bg-muted mx-auto">
                <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => { setThumbnailFile(null); URL.revokeObjectURL(thumbnailPreview); setThumbnailPreview(null); }}
                  className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70"
                >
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
            <Input id="tags" placeholder="fun, trending (comma separated)" className="pl-10 glass-card" value={tags} onChange={e => setTags(e.target.value)} />
          </div>
        </div>

        <Alert className="mb-6 glass-card">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Reels are published immediately. Keep it fun & respectful!</AlertDescription>
        </Alert>

        <Button
          type="submit"
          className="w-full bg-[hsl(0,100%,50%)] hover:bg-[hsl(0,100%,42%)] text-white font-bold text-base py-6"
          disabled={uploading || !videoFile}
        >
          {uploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading...</> : "Upload Reel"}
        </Button>
      </form>
    </AppLayout>
  );
}
