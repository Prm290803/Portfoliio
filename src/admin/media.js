import { supabase, MEDIA_BUCKET } from "../lib/supabase";

const MAX_SIDE = 2000;

// Shrinks large photos before upload (phones produce 5–10 MB images) and
// converts them to WebP. GIFs are uploaded as-is so animation survives.
async function prepare(file) {
  if (file.type === "image/gif" || !file.type.startsWith("image/")) return { blob: file, ext: file.name.split(".").pop() };
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (blob && blob.size < file.size) return { blob, ext: "webp" };
  } catch {
    // fall through and upload the original
  }
  return { blob: file, ext: file.name.split(".").pop() };
}

export async function uploadImage(file, folder = "uploads") {
  const { blob, ext } = await prepare(file);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(ext || "jpg").toLowerCase()}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    cacheControl: "31536000",
    contentType: blob.type || file.type,
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

export const MAX_VIDEO_MB = 50;

// Uploads a demo video as-is (MP4, WebM or MOV, up to 50 MB).
export async function uploadVideo(file, folder = "videos") {
  if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error("Use an MP4, WebM or MOV video.");
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
    throw new Error(`That video is ${Math.round(file.size / 1048576)} MB; the limit is ${MAX_VIDEO_MB} MB. Compress it, or put it on YouTube and paste the link.`);
  }
  const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}
