import { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  SkipForward, SkipBack, Settings2, PictureInPicture2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  overlayFrame?: string;
  onEnded?: () => void;
  onPlayingChange?: (playing: boolean) => void;
  className?: string;
}

export interface VideoPlayerHandle {
  videoElement: HTMLVideoElement | null;
  play: () => void;
  pause: () => void;
  isPlaying: boolean;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  ({ src, poster, overlayFrame, onEnded, onPlayingChange, className }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const progressRef = useRef<HTMLDivElement>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout>>();

    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const [currentTime, setCurrent] = useState(0);
    const [duration, setDuration] = useState(0);
    const [buffered, setBuffered] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [showSpeed, setShowSpeed] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [seekIndicator, setSeekIndicator] = useState<"left" | "right" | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isPiP, setIsPiP] = useState(false);

    useImperativeHandle(ref, () => ({
      videoElement: videoRef.current,
      play: () => videoRef.current?.play(),
      pause: () => videoRef.current?.pause(),
      isPlaying,
    }));

    const lastTap = useRef<{ time: number; side: "left" | "right" } | null>(null);

    const formatTime = (s: number) => {
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return `${m}:${sec.toString().padStart(2, "0")}`;
    };

    const scheduleHide = useCallback(() => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setShowControls(true);
      hideTimer.current = setTimeout(() => {
        if (isPlaying) setShowControls(false);
      }, 3000);
    }, [isPlaying]);

    useEffect(() => {
      const v = videoRef.current;
      if (!v) return;

      const onTime = () => setCurrent(v.currentTime);
      const onMeta = () => setDuration(v.duration);
      const onProgress = () => {
        if (v.buffered.length > 0) setBuffered(v.buffered.end(v.buffered.length - 1));
      };
      const onPlay = () => { setIsPlaying(true); onPlayingChange?.(true); };
      const onPause = () => { setIsPlaying(false); setShowControls(true); onPlayingChange?.(false); };
      const onEnd = () => { setIsPlaying(false); setShowControls(true); onPlayingChange?.(false); onEnded?.(); };
      const onEnterPiP = () => setIsPiP(true);
      const onLeavePiP = () => setIsPiP(false);

      v.addEventListener("timeupdate", onTime);
      v.addEventListener("loadedmetadata", onMeta);
      v.addEventListener("progress", onProgress);
      v.addEventListener("play", onPlay);
      v.addEventListener("pause", onPause);
      v.addEventListener("ended", onEnd);
      v.addEventListener("enterpictureinpicture", onEnterPiP);
      v.addEventListener("leavepictureinpicture", onLeavePiP);

      return () => {
        v.removeEventListener("timeupdate", onTime);
        v.removeEventListener("loadedmetadata", onMeta);
        v.removeEventListener("progress", onProgress);
        v.removeEventListener("play", onPlay);
        v.removeEventListener("pause", onPause);
        v.removeEventListener("ended", onEnd);
        v.removeEventListener("enterpictureinpicture", onEnterPiP);
        v.removeEventListener("leavepictureinpicture", onLeavePiP);
      };
    }, [onEnded, onPlayingChange]);

    useEffect(() => {
      const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
      document.addEventListener("fullscreenchange", onFsChange);
      return () => document.removeEventListener("fullscreenchange", onFsChange);
    }, []);

    const togglePlay = () => {
      const v = videoRef.current;
      if (!v) return;
      if (isPlaying) v.pause(); else v.play();
      scheduleHide();
    };

    const seek = (seconds: number) => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + seconds));
      setSeekIndicator(seconds > 0 ? "right" : "left");
      setTimeout(() => setSeekIndicator(null), 600);
      scheduleHide();
    };

    const handleProgressClick = (e: React.MouseEvent) => {
      const bar = progressRef.current;
      const v = videoRef.current;
      if (!bar || !v) return;
      const rect = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      v.currentTime = ratio * v.duration;
      scheduleHide();
    };

    const handleDoubleTap = (side: "left" | "right") => {
      const now = Date.now();
      if (lastTap.current && lastTap.current.side === side && now - lastTap.current.time < 400) {
        seek(side === "right" ? 10 : -10);
        lastTap.current = null;
      } else {
        lastTap.current = { time: now, side };
      }
    };

    const changeSpeed = (s: number) => {
      const v = videoRef.current;
      if (v) v.playbackRate = s;
      setSpeed(s);
      setShowSpeed(false);
      scheduleHide();
    };

    const toggleFullscreen = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else containerRef.current?.requestFullscreen();
    };

    const togglePiP = async () => {
      const v = videoRef.current;
      if (!v) return;
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (document.pictureInPictureEnabled) {
          await v.requestPictureInPicture();
        }
      } catch (err) {
        console.error("PiP error:", err);
      }
    };

    const pipSupported = typeof document !== "undefined" && document.pictureInPictureEnabled;

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
    const bufferedPct = duration > 0 ? (buffered / duration) * 100 : 0;

    return (
      <div
        ref={containerRef}
        className={cn("relative bg-black aspect-video group cursor-pointer select-none", className)}
        onMouseMove={scheduleHide}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          togglePlay();
        }}
      >
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          className="w-full h-full object-contain"
          muted={isMuted}
          playsInline
          preload="metadata"
        />

        {overlayFrame && (
          <img src={overlayFrame} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10" />
        )}

        {/* Double-tap zones */}
        <div className="absolute inset-0 z-15 flex pointer-events-none">
          <div className="w-1/2 h-full pointer-events-auto" onDoubleClick={() => handleDoubleTap("left")} onClick={(e) => e.stopPropagation()} />
          <div className="w-1/2 h-full pointer-events-auto" onDoubleClick={() => handleDoubleTap("right")} onClick={(e) => e.stopPropagation()} />
        </div>

        {/* Seek indicators */}
        <AnimatePresence>
          {seekIndicator && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={cn("absolute top-1/2 -translate-y-1/2 z-30 bg-black/60 rounded-full p-4 backdrop-blur-sm",
                seekIndicator === "left" ? "left-12" : "right-12"
              )}
            >
              {seekIndicator === "left" ? <SkipBack className="w-6 h-6 text-white" /> : <SkipForward className="w-6 h-6 text-white" />}
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-white text-xs font-medium">10s</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center play button */}
        <AnimatePresence>
          {!isPlaying && showControls && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
            >
              <div className="w-16 h-16 rounded-full bg-black/60 flex items-center justify-center backdrop-blur-sm">
                <Play className="w-8 h-8 text-white ml-1" fill="currentColor" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom controls overlay */}
        <div className={cn(
          "absolute bottom-0 inset-x-0 z-20 transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}>
          {/* Progress bar */}
          <div
            ref={progressRef}
            className="relative h-1 hover:h-[6px] transition-all cursor-pointer mx-0 group/progress"
            onClick={(e) => { e.stopPropagation(); handleProgressClick(e); }}
          >
            <div className="absolute inset-0 bg-white/20" />
            <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${bufferedPct}%` }} />
            <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${progress}%` }} />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary opacity-0 group-hover/progress:opacity-100 transition-opacity"
              style={{ left: `${progress}%`, transform: `translate(-50%, -50%)` }}
            />
          </div>

          {/* Controls bar */}
          <div className="bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); togglePlay(); }} className="p-1">
                  {isPlaying ? <Pause className="w-5 h-5 text-white" fill="white" /> : <Play className="w-5 h-5 text-white" fill="white" />}
                </button>
                <button onClick={(e) => { e.stopPropagation(); seek(-10); }} className="p-1 hidden sm:block">
                  <SkipBack className="w-4 h-4 text-white" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); seek(10); }} className="p-1 hidden sm:block">
                  <SkipForward className="w-4 h-4 text-white" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }} className="p-1">
                  {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
                </button>
                <span className="text-white text-xs font-medium ml-1 tabular-nums">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowSpeed(!showSpeed); }}
                    className="px-2 py-1 text-white text-xs font-medium hover:bg-white/10 rounded"
                  >
                    {speed === 1 ? <Settings2 className="w-4 h-4" /> : `${speed}x`}
                  </button>
                  {showSpeed && (
                    <div className="absolute bottom-full right-0 mb-2 bg-card/95 backdrop-blur-xl rounded-lg shadow-xl border border-border overflow-hidden z-50"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {SPEEDS.map(s => (
                        <button
                          key={s}
                          onClick={() => changeSpeed(s)}
                          className={cn(
                            "block w-full px-4 py-2 text-xs text-left hover:bg-muted transition-colors",
                            s === speed ? "text-primary font-bold" : "text-foreground"
                          )}
                        >
                          {s === 1 ? "Normal" : `${s}x`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {pipSupported && (
                  <button
                    onClick={(e) => { e.stopPropagation(); togglePiP(); }}
                    className={cn("p-1 rounded hover:bg-white/10 transition-colors", isPiP && "text-primary")}
                    title="Picture-in-Picture"
                  >
                    <PictureInPicture2 className="w-4 h-4 text-white" />
                  </button>
                )}
                <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }} className="p-1">
                  {isFullscreen ? <Minimize className="w-5 h-5 text-white" /> : <Maximize className="w-5 h-5 text-white" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

VideoPlayer.displayName = "VideoPlayer";
