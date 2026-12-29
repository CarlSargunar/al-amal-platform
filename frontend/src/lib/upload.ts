import { ApiError, post } from "./api";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const IMAGE_TYPES = ["image/jpeg", "image/png"];

// Uploads straight to storage and returns the key to save. The server checks the
// type and size again: this check only gives a quicker answer.
export async function uploadFile(path: string, file: File, types = DOCUMENT_TYPES): Promise<string> {
  if (!types.includes(file.type)) throw new ApiError(400, "نوع الملف غير مقبول. اختر ملف PDF أو صورة JPEG أو PNG.");
  if (file.size > MAX_FILE_BYTES) throw new ApiError(400, "حجم الملف أكبر من 10 ميغابايت");

  const { url, key } = await post<{ url: string; key: string }>(path, {
    filename: file.name,
    contentType: file.type,
    size: file.size,
  });
  const put = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } }).catch(() => null);
  if (!put?.ok) throw new ApiError(400, "تعذر رفع الملف. تحقق من الاتصال وحاول مرة أخرى.");
  return key;
}

// Makes a photo small enough for slow connections before it is uploaded.
export async function shrinkImage(file: File, longest = 1200): Promise<File> {
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.8));
    if (blob && blob.size < file.size) return new File([blob], "campaign.jpg", { type: "image/jpeg" });
  } catch {
    // Not a picture this browser can read: the server decides.
  }
  return file;
}
