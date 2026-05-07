import * as tus from "tus-js-client";
import { supabase } from "@/integrations/supabase/client";

const LARGE_UPLOAD_THRESHOLD = 50 * 1024 * 1024;
const TUS_CHUNK_SIZE = 6 * 1024 * 1024;
const UPLOAD_STATE_PREFIX = "mss:tus-upload:";

export type UploadPhase = "starting" | "uploading" | "retrying" | "resuming" | "processing" | "success" | "error";

export type ChunkedUploadStatus = {
  phase: UploadPhase;
  percent: number;
  bytesUploaded: number;
  bytesTotal: number;
  speedBytesPerSecond?: number;
  retryAttempt?: number;
  message: string;
};

type ChunkedUploadOptions = {
  onProgress?: (percent: number) => void;
  onStatus?: (status: ChunkedUploadStatus) => void;
};

const getProjectId = () => {
  const configuredProjectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  if (configuredProjectId) return configuredProjectId;
  return new URL(import.meta.env.VITE_SUPABASE_URL).hostname.split(".")[0];
};

const getPublicUrl = (bucket: string, path: string) => supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

const storageKey = (bucket: string, path: string) => `${UPLOAD_STATE_PREFIX}${bucket}:${path}`;

const emit = (
  options: ChunkedUploadOptions | undefined,
  status: ChunkedUploadStatus,
) => {
  options?.onProgress?.(status.percent);
  options?.onStatus?.(status);
};

export function clearUploadState(bucket: string, path: string) {
  localStorage.removeItem(storageKey(bucket, path));
}

export async function chunkedUpload(
  bucket: string,
  path: string,
  file: File,
  onProgressOrOptions?: ((percent: number) => void) | ChunkedUploadOptions,
): Promise<string> {
  const options = typeof onProgressOrOptions === "function"
    ? { onProgress: onProgressOrOptions }
    : onProgressOrOptions;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Please sign in again before uploading.");

  if (file.size < LARGE_UPLOAD_THRESHOLD) {
    emit(options, { phase: "starting", percent: 5, bytesUploaded: 0, bytesTotal: file.size, message: "Preparing upload…" });
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || "application/octet-stream",
    });
    if (error) throw error;
    emit(options, { phase: "success", percent: 100, bytesUploaded: file.size, bytesTotal: file.size, message: "Upload complete" });
    return getPublicUrl(bucket, path);
  }

  const projectId = getProjectId();
  const stateKey = storageKey(bucket, path);
  let startedAt = Date.now();
  let lastUploaded = 0;
  let lastTick = startedAt;
  let resumed = false;

  return new Promise<string>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `https://${projectId}.storage.supabase.co/storage/v1/upload/resumable`,
      chunkSize: TUS_CHUNK_SIZE,
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      storeFingerprintForResuming: true,
      retryDelays: [0, 2000, 5000, 10000, 20000, 30000],
      headers: {
        authorization: `Bearer ${token}`,
        "x-upsert": "true",
      },
      metadata: {
        bucketName: bucket,
        objectName: path,
        contentType: file.type || "application/octet-stream",
        cacheControl: "3600",
      },
      fingerprint: async (uploadFile) => {
        const f = uploadFile as File;
        return ["mss", bucket, path, f.name, f.type, f.size, f.lastModified].join(":");
      },
      onUploadUrlAvailable: () => {
        if (upload.url) {
          localStorage.setItem(stateKey, JSON.stringify({ bucket, path, url: upload.url, size: file.size, updatedAt: new Date().toISOString() }));
        }
      },
      onShouldRetry: (error, retryAttempt) => {
        const status = error.originalResponse?.getStatus();
        const canRetry = !status || status === 408 || status === 409 || status === 423 || status === 429 || status >= 500;
        if (canRetry) {
          emit(options, {
            phase: "retrying",
            percent: Math.max(1, Math.round((lastUploaded / file.size) * 100)),
            bytesUploaded: lastUploaded,
            bytesTotal: file.size,
            retryAttempt: retryAttempt + 1,
            message: `Connection interrupted. Retrying upload (${retryAttempt + 1}/6)…`,
          });
        }
        return canRetry;
      },
      onProgress: (bytesUploaded, bytesTotal) => {
        const now = Date.now();
        const seconds = Math.max((now - lastTick) / 1000, 0.001);
        const speedBytesPerSecond = Math.max(0, (bytesUploaded - lastUploaded) / seconds);
        lastUploaded = bytesUploaded;
        lastTick = now;
        const percent = Math.min(99, Math.round((bytesUploaded / bytesTotal) * 100));
        emit(options, {
          phase: resumed ? "resuming" : "uploading",
          percent,
          bytesUploaded,
          bytesTotal,
          speedBytesPerSecond,
          message: resumed ? "Resuming saved upload…" : "Uploading video…",
        });
        resumed = false;
      },
      onError: (error) => {
        emit(options, { phase: "error", percent: Math.max(1, Math.round((lastUploaded / file.size) * 100)), bytesUploaded: lastUploaded, bytesTotal: file.size, message: "Upload failed. Check your connection and try again." });
        reject(new Error(error.message || "Large upload failed. Please retry; saved progress will resume automatically."));
      },
      onSuccess: () => {
        clearUploadState(bucket, path);
        emit(options, { phase: "success", percent: 100, bytesUploaded: file.size, bytesTotal: file.size, message: "Upload complete" });
        resolve(getPublicUrl(bucket, path));
      },
    });

    emit(options, { phase: "starting", percent: 1, bytesUploaded: 0, bytesTotal: file.size, message: "Preparing resumable upload…" });
    upload.findPreviousUploads()
      .then((previousUploads) => {
        const savedUpload = previousUploads[0];
        if (savedUpload) {
          resumed = true;
          emit(options, { phase: "resuming", percent: 1, bytesUploaded: 0, bytesTotal: file.size, message: "Found saved upload. Resuming…" });
          upload.resumeFromPreviousUpload(savedUpload);
        }
        startedAt = Date.now();
        lastTick = startedAt;
        upload.start();
      })
      .catch((error) => reject(error));
  });
}