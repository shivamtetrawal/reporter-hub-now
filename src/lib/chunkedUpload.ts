import { supabase } from "@/integrations/supabase/client";

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks

export async function chunkedUpload(
  bucket: string,
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  // For files under 50MB, use direct upload
  if (file.size < 50 * 1024 * 1024) {
    onProgress?.(10);
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: true,
    });
    if (error) throw error;
    onProgress?.(90);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    onProgress?.(100);
    return data.publicUrl;
  }

  // For larger files, use tus (resumable) upload via XMLHttpRequest for progress tracking
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  // Get session token for authenticated upload
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token || supabaseKey;

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const uploadUrl = `${supabaseUrl}/storage/v1/object/${bucket}/${path}`;

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 95);
        onProgress?.(Math.max(5, percent));
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        onProgress?.(100);
        resolve(data.publicUrl);
      } else {
        // If conflict (file exists), try with upsert
        if (xhr.status === 409) {
          const xhr2 = new XMLHttpRequest();
          xhr2.open("PUT", uploadUrl, true);
          xhr2.setRequestHeader("Authorization", `Bearer ${token}`);
          xhr2.setRequestHeader("x-upsert", "true");
          xhr2.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 95));
          });
          xhr2.addEventListener("load", () => {
            if (xhr2.status >= 200 && xhr2.status < 300) {
              const { data } = supabase.storage.from(bucket).getPublicUrl(path);
              onProgress?.(100);
              resolve(data.publicUrl);
            } else {
              reject(new Error(`Upload failed: ${xhr2.status} ${xhr2.statusText}`));
            }
          });
          xhr2.addEventListener("error", () => reject(new Error("Upload network error")));
          xhr2.send(file);
        } else {
          reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
        }
      }
    });

    xhr.addEventListener("error", () => reject(new Error("Upload network error")));
    xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));

    xhr.open("POST", uploadUrl, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("x-upsert", "true");
    xhr.send(file);
  });
}
