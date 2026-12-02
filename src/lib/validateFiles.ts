import type { AttachmentKind } from "@/api/types";

export const MAX_FILES = 5;
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_TOTAL_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_TEXT_LENGTH = 2000;

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif"] as const;
export const ACCEPTED_VIDEO_TYPES = ["video/mp4"] as const;
export const ACCEPTED_AUDIO_TYPES = ["audio/wav", "audio/mpeg", "audio/flac"] as const;

export const ACCEPTED_MIME_TYPES = new Set<string>([
  ...ACCEPTED_IMAGE_TYPES,
  ...ACCEPTED_VIDEO_TYPES,
  ...ACCEPTED_AUDIO_TYPES,
  // Common browser alias for WAV
  "audio/x-wav",
  "audio/mp3",
]);

export const ACCEPTED_EXTENSIONS: Record<string, AttachmentKind> = {
  jpg: "image",
  jpeg: "image",
  png: "image",
  gif: "image",
  mp4: "video",
  wav: "audio",
  mp3: "audio",
  flac: "audio",
};

export const FILE_INPUT_ACCEPT =
  "image/jpeg,image/png,image/gif,video/mp4,audio/wav,audio/mpeg,audio/flac";

export interface ValidatedFileEntry {
  file: File;
  kind: AttachmentKind | null;
  error: string | null;
}

export interface FileValidationResult {
  validFiles: File[];
  entries: ValidatedFileEntry[];
  batchErrors: string[];
}

function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

export function detectAttachmentKind(file: File): AttachmentKind | null {
  const mime = file.type.toLowerCase();
  if (mime === "image/jpeg" || mime === "image/png" || mime === "image/gif") {
    return "image";
  }
  if (mime === "video/mp4") {
    return "video";
  }
  if (
    mime === "audio/wav" ||
    mime === "audio/x-wav" ||
    mime === "audio/mpeg" ||
    mime === "audio/mp3" ||
    mime === "audio/flac"
  ) {
    return "audio";
  }
  if (!mime) {
    const ext = getExtension(file.name);
    return ACCEPTED_EXTENSIONS[ext] ?? null;
  }
  return null;
}

export function validateSingleFile(file: File): ValidatedFileEntry {
  const kind = detectAttachmentKind(file);
  if (!kind) {
    const ext = getExtension(file.name);
    const hint = ext ? ` (.${ext})` : "";
    return {
      file,
      kind: null,
      error: `Formato no soportado para "${file.name}"${hint}. Aceptamos JPG, PNG, GIF, MP4, WAV, MP3 o FLAC.`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      file,
      kind,
      error: `"${file.name}" supera el máximo de 20 MB por archivo.`,
    };
  }

  return { file, kind, error: null };
}

export function validateFiles(
  incoming: File[],
  existing: File[] = []
): FileValidationResult {
  const batchErrors: string[] = [];
  const entries: ValidatedFileEntry[] = [];
  const validFiles: File[] = [];

  const totalCount = existing.length + incoming.length;
  if (totalCount > MAX_FILES) {
    batchErrors.push(
      `Podés adjuntar hasta ${MAX_FILES} archivos por mensaje.`
    );
  }

  let runningTotalSize = existing.reduce((sum, f) => sum + f.size, 0);
  let remainingSlots = Math.max(0, MAX_FILES - existing.length);

  for (const file of incoming) {
    const single = validateSingleFile(file);
    if (single.error) {
      entries.push(single);
      continue;
    }

    if (remainingSlots <= 0) {
      entries.push({
        file,
        kind: single.kind,
        error: `Superaste el límite de ${MAX_FILES} archivos por mensaje.`,
      });
      continue;
    }

    if (runningTotalSize + file.size > MAX_TOTAL_SIZE_BYTES) {
      const msg = "El tamaño total de los archivos no puede superar los 50 MB.";
      if (!batchErrors.includes(msg)) {
        batchErrors.push(msg);
      }
      entries.push({
        file,
        kind: single.kind,
        error: msg,
      });
      continue;
    }

    runningTotalSize += file.size;
    remainingSlots -= 1;
    validFiles.push(file);
    entries.push(single);
  }

  return { validFiles, entries, batchErrors };
}

/**
 * Optionally resizes large images (>1600px) and converts unsupported browser-decodable
 * image formats (like WebP or Safari HEIC) to JPEG on the client.
 */
export async function optimizeImageFile(file: File): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }
  const mime = file.type.toLowerCase();
  const isGif = mime === "image/gif";
  const isImageLike =
    mime.startsWith("image/") ||
    ["webp", "heic", "heif", "jpg", "jpeg", "png"].includes(
      getExtension(file.name)
    );

  if (!isImageLike || isGif) {
    return file;
  }

  const needsConversion = mime !== "image/jpeg" && mime !== "image/png";
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo decodificar la imagen"));
      el.src = objectUrl;
    });

    const maxSide = 1600;
    const largest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!needsConversion && largest <= maxSide) {
      return file;
    }

    const scale = largest > maxSide ? maxSide / largest : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88)
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "imagen";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    // If browser cannot decode (e.g. HEIC on Chrome), return original so validateFiles warns clearly
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
