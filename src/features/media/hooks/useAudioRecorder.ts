"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  downsampleBuffer,
  encodeWav,
  mergeFloat32Chunks,
  TARGET_SAMPLE_RATE,
} from "../lib/wav";

export const MAX_RECORDING_SECONDS = 120;

const PCM_WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      this.port.postMessage(new Float32Array(input[0]));
    }
    return true;
  }
}
registerProcessor("pcm-capture-processor", PcmCaptureProcessor);
`;

export interface UseAudioRecorderResult {
  isRecording: boolean;
  elapsedSeconds: number;
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<File | null>;
  cancelRecording: () => void;
  clearError: () => void;
}

export function useAudioRecorder(
  onAutoStop?: (file: File) => void
): UseAudioRecorderResult {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null);
  const workletUrlRef = useRef<string | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const timerRef = useRef<number | null>(null);
  const onAutoStopRef = useRef(onAutoStop);

  useEffect(() => {
    onAutoStopRef.current = onAutoStop;
  }, [onAutoStop]);

  const cleanupResources = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      workletNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    workletNodeRef.current = null;

    try {
      scriptNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    scriptNodeRef.current = null;

    try {
      sourceNodeRef.current?.disconnect();
    } catch {
      // ignore
    }
    sourceNodeRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    if (workletUrlRef.current) {
      URL.revokeObjectURL(workletUrlRef.current);
      workletUrlRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<File | null> => {
    const inputRate = audioContextRef.current?.sampleRate ?? 48_000;
    const collected = chunksRef.current;
    chunksRef.current = [];

    cleanupResources();
    setIsRecording(false);
    setElapsedSeconds(0);

    if (collected.length === 0) {
      return null;
    }

    const merged = mergeFloat32Chunks(collected);
    const downsampled = downsampleBuffer(merged, inputRate, TARGET_SAMPLE_RATE);
    const wavBuffer = encodeWav(downsampled, TARGET_SAMPLE_RATE);

    return new File([wavBuffer], "grabacion.wav", {
      type: "audio/wav",
      lastModified: Date.now(),
    });
  }, [cleanupResources]);

  const cancelRecording = useCallback(() => {
    chunksRef.current = [];
    cleanupResources();
    setIsRecording(false);
    setElapsedSeconds(0);
  }, [cleanupResources]);

  const startRecording = useCallback(async () => {
    setError(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError("Tu navegador no permite grabar audio desde el micrófono.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
        video: false,
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioContext = new AudioCtx();
      const source = audioContext.createMediaStreamSource(stream);

      chunksRef.current = [];
      streamRef.current = stream;
      audioContextRef.current = audioContext;
      sourceNodeRef.current = source;

      if (audioContext.audioWorklet) {
        const blob = new Blob([PCM_WORKLET_CODE], {
          type: "application/javascript",
        });
        const workletUrl = URL.createObjectURL(blob);
        workletUrlRef.current = workletUrl;
        await audioContext.audioWorklet.addModule(workletUrl);

        const workletNode = new AudioWorkletNode(
          audioContext,
          "pcm-capture-processor"
        );
        workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
          chunksRef.current.push(event.data);
        };
        workletNodeRef.current = workletNode;
        source.connect(workletNode);
        workletNode.connect(audioContext.destination);
      } else {
        // Legacy fallback when AudioWorklet is unavailable
        const scriptNode = audioContext.createScriptProcessor(4096, 1, 1);
        scriptNode.onaudioprocess = (event: AudioProcessingEvent) => {
          const channel = event.inputBuffer.getChannelData(0);
          chunksRef.current.push(new Float32Array(channel));
        };
        scriptNodeRef.current = scriptNode;
        source.connect(scriptNode);
        scriptNode.connect(audioContext.destination);
      }

      setElapsedSeconds(0);
      setIsRecording(true);

      let seconds = 0;
      timerRef.current = window.setInterval(() => {
        seconds += 1;
        setElapsedSeconds(seconds);
        if (seconds >= MAX_RECORDING_SECONDS) {
          void stopRecording().then((file) => {
            if (file) onAutoStopRef.current?.(file);
          });
        }
      }, 1000);
    } catch (err) {
      cleanupResources();
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError(
          "No diste permiso para usar el micrófono. Podés escribir o adjuntar archivos igualmente."
        );
      } else {
        setError("No pudimos iniciar el micrófono. Probá de nuevo.");
      }
    }
  }, [cleanupResources, stopRecording]);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const clearError = useCallback(() => setError(null), []);

  return {
    isRecording,
    elapsedSeconds,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
    clearError,
  };
}
