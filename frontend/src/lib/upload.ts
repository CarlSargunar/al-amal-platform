import { postForm } from "./api";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const IMAGE_TYPES = ["image/jpeg", "image/png"];

// Uploads straight to storage and returns the key to save. The server checks the
// type and size again: this check only gives a quicker answer.
export async function uploadFile(path: string, file: File, types = DOCUMENT_TYPES): Promise<string> {
  if (!types.includes(file.type)) throw new Error("نوع الملف غير مسموح");
  if (file.size > MAX_FILE_BYTES) throw new Error("حجم الملف أكبر من 10MB");

  const { url, key } = await postForm<{ url: string; key: string }>(path, {
    filename: file.name,
    contentType: file.type,
    size: file.size,
  });
  const put = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!put.ok) throw new Error("تعذر رفع الملف");
  return key;
}
