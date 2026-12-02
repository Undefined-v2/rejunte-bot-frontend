"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface CameraCaptureModalProps {
  onClose: () => void;
  onCapture: (payload: { url: string; name: string; caption?: string }) => void;
  onFallbackGallery: () => void;
}

export function CameraCaptureModal({
  onClose,
  onCapture,
  onFallbackGallery,
}: CameraCaptureModalProps) {
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (capturedUrl) {
      stopStream();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      setStatus("loading");
      setErrorMessage("");

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (!cancelled) {
          setStatus("error");
          setErrorMessage(
            "Tu navegador no permite abrir la cámara en este contexto. Podés elegir una foto desde tu galería."
          );
        }
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facingMode } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setErrorMessage(
            "Se bloqueó el permiso de cámara. Habilitalo desde la barra del navegador o subí una foto desde tu galería."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setErrorMessage(
            "No detectamos ninguna cámara conectada en este dispositivo."
          );
        } else {
          setErrorMessage(
            "No pudimos iniciar la cámara. Verificá que no esté en uso por otra aplicación."
          );
        }
        setStatus("error");
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facingMode, capturedUrl, retryCount, stopStream]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        stopStream();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, stopStream]);

  const handleTakePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setCapturedUrl(url);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleRetake = () => {
    if (capturedUrl) {
      URL.revokeObjectURL(capturedUrl);
    }
    setCapturedUrl(null);
    setCaption("");
  };

  const handleConfirmSend = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!capturedUrl) return;
    onCapture({
      url: capturedUrl,
      name: `ingredientes-${Date.now()}.jpg`,
      caption: caption.trim() || undefined,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cámara para fotografiar ingredientes"
      className="absolute inset-0 z-30 flex flex-col bg-[#111312] text-white"
    >
      {/* Top controls */}
      <div className="z-10 flex shrink-0 items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-3.5 py-3">
        <button
          type="button"
          onClick={() => {
            if (capturedUrl) URL.revokeObjectURL(capturedUrl);
            stopStream();
            onClose();
          }}
          aria-label="Cerrar cámara"
          className="flex size-9 items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="size-5"
            aria-hidden="true"
          >
            <path
              d="M5 5L15 15M15 5L5 15"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <span className="text-[13.5px] font-semibold tracking-tight text-white/95">
          {capturedUrl ? "Vista previa" : "Sacá foto a tus ingredientes"}
        </span>

        {!capturedUrl ? (
          <button
            type="button"
            onClick={() =>
              setFacingMode((prev) =>
                prev === "environment" ? "user" : "environment"
              )
            }
            aria-label="Cambiar cámara"
            className="flex size-9 items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="size-5"
              aria-hidden="true"
            >
              <path
                d="M15.5 8.5A5.8 5.8 0 0 0 5.3 6.2M4.5 11.5A5.8 5.8 0 0 0 14.7 13.8"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M15.8 5.5V8.7H12.6M4.2 14.5V11.3H7.4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : (
          <div className="size-9" aria-hidden="true" />
        )}
      </div>

      {/* Viewfinder or Captured Preview */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black">
        {capturedUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={capturedUrl}
            alt="Foto capturada de tus ingredientes"
            className="size-full object-contain"
          />
        ) : status === "error" ? (
          <div className="flex max-w-[290px] flex-col items-center px-5 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-white/10 text-white/90">
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="size-6"
                aria-hidden="true"
              >
                <path
                  d="M3 6.8C3 5.7 3.9 4.8 5 4.8H6.6L7.7 3.4H12.3L13.4 4.8H15C16.1 4.8 17 5.7 17 6.8V14.5C17 15.6 16.1 16.5 15 16.5H5C3.9 16.5 3 15.6 3 14.5V6.8Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M3.5 3.5L16.5 16.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <p className="text-[14px] leading-relaxed text-white/90">
              {errorMessage}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-white/20"
              >
                Reintentar
              </button>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                  onFallbackGallery();
                }}
                className="rounded-full bg-[var(--accent-bot)] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--accent-bot-hover)]"
              >
                Elegir de galería
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`size-full object-cover ${
                facingMode === "user" ? "-scale-x-100" : ""
              }`}
            />
            {status === "loading" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/75">
                <p className="text-[14px] font-medium text-white/85">
                  Abriendo cámara…
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Shutter or Caption + Send */}
      {capturedUrl ? (
        <form
          onSubmit={handleConfirmSend}
          className="z-10 flex shrink-0 flex-col gap-2.5 bg-[#161917] px-3.5 py-3"
        >
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Agregá un comentario (opcional)..."
            aria-label="Comentario para la foto"
            className="w-full rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[14px] text-white placeholder:text-white/60 focus:border-white/50 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRetake}
              className="rounded-full border border-white/25 px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              Repetir
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-full bg-[var(--accent-bot)] px-5 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-[var(--accent-bot-hover)]"
            >
              Enviar foto
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="size-4"
                aria-hidden="true"
              >
                <path
                  d="M3.5 9.8L16.2 4.2L12.7 16.5L9.4 11.4L3.5 9.8Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </form>
      ) : (
        <div className="z-10 flex shrink-0 items-center justify-between bg-[#111312] px-6 py-5">
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
              onFallbackGallery();
            }}
            className="rounded-full border border-white/20 px-3.5 py-1.5 text-[12.5px] font-medium text-white/90 transition-colors hover:bg-white/10"
          >
            Galería
          </button>

          <button
            type="button"
            disabled={status !== "ready"}
            onClick={handleTakePhoto}
            aria-label="Tomar foto"
            className="flex size-[66px] items-center justify-center rounded-full border-[4px] border-white p-1 transition-transform active:scale-95 disabled:opacity-40"
          >
            <span className="size-full rounded-full bg-white" />
          </button>

          <div className="w-[68px]" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
