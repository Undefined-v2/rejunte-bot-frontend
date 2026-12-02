export { AudioPlayer } from "./components/AudioPlayer";
export { CameraCaptureModal } from "./components/CameraCaptureModal";
export {
  MAX_RECORDING_SECONDS,
  useAudioRecorder,
  type UseAudioRecorderResult,
} from "./hooks/useAudioRecorder";
export {
  downsampleBuffer,
  encodeWav,
  mergeFloat32Chunks,
  TARGET_SAMPLE_RATE,
} from "./lib/wav";
