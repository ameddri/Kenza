import { speechLang, type LanguageId } from "./languages";

export type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function speechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

export function micErrorMessage(error: unknown): string {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  const code = error && typeof error === "object" && "error" in error ? String((error as { error?: string }).error) : "";
  if (name === "NotAllowedError" || code === "not-allowed" || code === "service-not-allowed") {
    return "Microphone access is blocked. Allow the mic for this site in Chrome, then tap Speak.";
  }
  if (name === "NotFoundError") {
    return "No microphone was found. You can still type your message.";
  }
  if (code === "audio-capture") {
    return "Chrome could not use the microphone. Tap Speak to try again.";
  }
  if (code === "network") {
    return "Speech recognition lost the network. Tap Speak to try again.";
  }
  return "Voice listening stopped. Tap Speak to try again, or type instead.";
}

export async function requestMicrophone(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("This browser cannot open the microphone.");
  }
  return navigator.mediaDevices.getUserMedia({ audio: true });
}

export async function requestCallCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("This browser cannot open the camera.");
  }
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user" },
    audio: false,
  });
}

export function releaseAudioTracks(stream: MediaStream | null) {
  stream?.getAudioTracks().forEach((track) => {
    track.stop();
    stream.removeTrack(track);
  });
}

export async function preflightMicrophone(): Promise<void> {
  const stream = await requestMicrophone();
  releaseAudioTracks(stream);
  stopStream(stream);
  await new Promise((resolve) => window.setTimeout(resolve, 250));
}

export function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

export function recorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) return "audio/webm;codecs=opus";
  if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
  if (MediaRecorder.isTypeSupported("audio/mp4")) return "audio/mp4";
  return "";
}

export async function transcribeRecording(blob: Blob): Promise<string> {
  const form = new FormData();
  const ext = blob.type.includes("mp4") ? "mp4" : "webm";
  form.set("audio", blob, `speech.${ext}`);
  const response = await fetch("/api/transcribe", {
    method: "POST",
    credentials: "same-origin",
    body: form,
  });
  const data = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok || !data.text) throw new Error(data.error || "Could not transcribe that recording");
  return data.text;
}

export function recognitionLang(language: LanguageId): string {
  if (language === "auto") {
    if (typeof navigator !== "undefined" && navigator.language) return navigator.language;
    return "en-US";
  }
  return speechLang(language) || "en-US";
}

export function normalizeSseBuffer(buffer: string): string {
  return buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}
