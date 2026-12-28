const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

const MIME_TO_DEFAULT_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface ImageValidationResult {
  ok: true;
  extension: string;
  contentType: string;
}

export interface ImageValidationError {
  ok: false;
  error: string;
}

export function validateImageUpload(
  file: File,
  maxBytes: number,
  maxLabel: string
): ImageValidationResult | ImageValidationError {
  const mimeType = file.type.trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      error: "Format gambar harus JPG, PNG, atau WebP (SVG tidak diperbolehkan).",
    };
  }

  const rawExt = file.name.includes(".")
    ? (file.name.split(".").pop()?.trim().toLowerCase() ?? "")
    : "";

  if (rawExt && !ALLOWED_IMAGE_EXTENSIONS.has(rawExt)) {
    return {
      ok: false,
      error: "Ekstensi file harus .jpg, .jpeg, .png, atau .webp.",
    };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `Ukuran file maksimal ${maxLabel}.`,
    };
  }

  const safeExtension = rawExt && ALLOWED_IMAGE_EXTENSIONS.has(rawExt)
    ? rawExt
    : (MIME_TO_DEFAULT_EXT[mimeType] ?? "jpg");

  return {
    ok: true,
    extension: safeExtension,
    contentType: mimeType,
  };
}
