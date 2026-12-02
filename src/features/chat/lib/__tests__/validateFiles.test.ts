import { describe, expect, it } from "vitest";
import {
  MAX_FILE_SIZE_BYTES,
  validateFiles,
  validateSingleFile,
} from "../validateFiles";

function createFakeFile(name: string, type: string, sizeBytes = 1024): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("validateFiles", () => {
  it("acepta formatos válidos de imagen, video y audio", () => {
    const files = [
      createFakeFile("heladera.jpg", "image/jpeg"),
      createFakeFile("mesada.png", "image/png"),
      createFakeFile("anim.gif", "image/gif"),
      createFakeFile("cocina.mp4", "video/mp4"),
      createFakeFile("grabacion.wav", "audio/wav"),
    ];

    const result = validateFiles(files);
    expect(result.validFiles).toHaveLength(5);
    expect(result.batchErrors).toHaveLength(0);
    expect(result.entries.every((e) => e.error === null)).toBe(true);
  });

  it("rechaza formatos no soportados (WebP, HEIC, MOV, WebM, OGG, M4A)", () => {
    const unsupported = [
      createFakeFile("foto.webp", "image/webp"),
      createFakeFile("foto.heic", "image/heic"),
      createFakeFile("clip.mov", "video/quicktime"),
      createFakeFile("audio.webm", "audio/webm"),
      createFakeFile("audio.ogg", "audio/ogg"),
      createFakeFile("audio.m4a", "audio/mp4"),
    ];

    for (const file of unsupported) {
      const entry = validateSingleFile(file);
      expect(entry.error).toContain("Formato no soportado");
    }
  });

  it("rechaza más de 5 archivos por mensaje", () => {
    const files = Array.from({ length: 6 }, (_, i) =>
      createFakeFile(`foto-${i}.jpg`, "image/jpeg")
    );

    const result = validateFiles(files);
    expect(result.validFiles).toHaveLength(5);
    expect(result.batchErrors[0]).toContain("hasta 5 archivos");
    expect(result.entries[5].error).toContain("límite de 5 archivos");
  });

  it("rechaza un archivo que supera los 20 MB", () => {
    const huge = createFakeFile(
      "video-largo.mp4",
      "video/mp4",
      MAX_FILE_SIZE_BYTES + 1
    );

    const result = validateFiles([huge]);
    expect(result.validFiles).toHaveLength(0);
    expect(result.entries[0].error).toContain("20 MB");
  });

  it("rechaza archivos cuando el total supera los 50 MB", () => {
    const mb18 = 18 * 1024 * 1024;
    const files = [
      createFakeFile("a.mp4", "video/mp4", mb18),
      createFakeFile("b.mp4", "video/mp4", mb18),
      createFakeFile("c.mp4", "video/mp4", mb18), // 54 MB total
    ];

    const result = validateFiles(files);
    expect(result.validFiles).toHaveLength(2);
    expect(result.batchErrors).toContain(
      "El tamaño total de los archivos no puede superar los 50 MB."
    );
    expect(result.entries[2].error).toContain("50 MB");
  });
});
