export const MAX_UPLOAD_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

/**
 * Validates image MIME type and enforces the backend's 4 MB upload limit.
 */
export function validateImageFile(file: {
  type: string;
  size: number;
}): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return "Invalid image format. Allowed: JPEG, PNG, WebP, or AVIF.";
  }

  if (file.size > MAX_UPLOAD_IMAGE_SIZE_BYTES) {
    return "Image file size must not exceed 4 MB.";
  }

  return null;
}
