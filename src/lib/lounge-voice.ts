import { speechLang, type LanguageId } from "./languages";

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

type AudioContextCtor = typeof AudioContext;

let audioContext: AudioContext | null = null;
let sharedAudio: HTMLAudioElement | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let sharedUrl: string | null = null;
let playGeneration = 0;
let playbackRate = 1;
let analyser: AnalyserNode | null = null;
let analyserContext: AudioContext | null = null;
let mediaSource: MediaElementAudioSourceNode | null = null;
let mediaSourceConnected = false;
let speechEnergy = 0;

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  return window.AudioContext || (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext || null;
}

export function getLoungeAudioContext(): AudioContext | null {
  const Ctor = audioContextCtor();
  if (!Ctor) return null;
  audioContext ??= new Ctor();
  return audioContext;
}

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (sharedAudio) return sharedAudio;
  const audio = document.createElement("audio");
  audio.setAttribute("playsinline", "true");
  audio.setAttribute("webkit-playsinline", "true");
  audio.preload = "auto";
  audio.controls = false;
  audio.style.display = "none";
  document.body.appendChild(audio);
  sharedAudio = audio;
  return audio;
}

function clearSharedUrl() {
  if (!sharedUrl) return;
  URL.revokeObjectURL(sharedUrl);
  sharedUrl = null;
}

export function primeBrowserSpeech() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.getVoices();
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
    const warm = new SpeechSynthesisUtterance(" ");
    warm.volume = 0;
    warm.rate = 2;
    window.speechSynthesis.speak(warm);
  } catch {
    // Android can refuse a warm-up utterance; the real reply still tries again.
  }
}

export function unlockLoungeAudio() {
  if (typeof window === "undefined") return;
  try {
    const context = getLoungeAudioContext();
    if (context) {
      const buffer = context.createBuffer(1, 1, 22050);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start(0);
      void context.resume();
    }
  } catch {
    // The shared audio element below is the mobile fallback unlock.
  }
  try {
    const audio = getSharedAudio();
    if (audio) {
      audio.src = SILENT_WAV;
      void audio.play().then(() => {
        audio.pause();
        audio.currentTime = 0;
      }).catch(() => undefined);
    }
  } catch {
    // The next tap can try the unlock again.
  }
  window.speechSynthesis?.getVoices();
}

function ensureAnalyser(context: AudioContext): AnalyserNode {
  if (analyser && analyserContext === context) return analyser;
  analyser = context.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.42;
  analyser.connect(context.destination);
  analyserContext = context;
  return analyser;
}

export function readSpeechAmplitude(): number {
  if (analyser) {
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const value of data) {
      const centered = (value - 128) / 128;
      sum += centered * centered;
    }
    const rms = Math.sqrt(sum / data.length);
    speechEnergy = Math.min(1, rms * 5.2);
    return speechEnergy;
  }
  return speechEnergy;
}

export function setSpeechEnergy(value: number) {
  speechEnergy = Math.min(1, Math.max(0, value));
}

export async function resumeLoungeAudio(): Promise<boolean> {
  const context = getLoungeAudioContext();
  if (!context) return false;
  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      return false;
    }
  }
  return context.state === "running";
}

export function stopLoungePlayback() {
  playGeneration += 1;
  speechEnergy = 0;
  try {
    currentSource?.stop();
  } catch {
    // Source may already have ended.
  }
  currentSource = null;
  if (sharedAudio) {
    sharedAudio.pause();
    sharedAudio.removeAttribute("src");
    sharedAudio.load();
  }
  clearSharedUrl();
  window.speechSynthesis?.cancel();
}

async function playWithContext(
  bytes: ArrayBuffer,
  generation: number,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  const context = getLoungeAudioContext();
  if (!context) return false;
  const running = await resumeLoungeAudio();
  if (!running) return false;
  const decoded = await context.decodeAudioData(bytes.slice(0));
  if (generation !== playGeneration) return true;
  const source = context.createBufferSource();
  source.buffer = decoded;
  source.playbackRate.value = playbackRate;
  source.connect(ensureAnalyser(context));
  currentSource = source;
  source.onended = () => {
    if (currentSource === source) currentSource = null;
    if (generation === playGeneration) onEnd?.();
  };
  onStart?.();
  source.start(0);
  return true;
}

async function playWithSharedElement(
  bytes: ArrayBuffer,
  contentType: string,
  generation: number,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  const audio = getSharedAudio();
  if (!audio) return false;
  const context = getLoungeAudioContext();
  if (context?.state === "running") {
    try {
      mediaSource ??= context.createMediaElementSource(audio);
      if (!mediaSourceConnected) {
        mediaSource.connect(ensureAnalyser(context));
        mediaSourceConnected = true;
      }
    } catch {
      // The element may already be routed, or this browser blocked Web Audio routing.
    }
  }
  clearSharedUrl();
  const url = URL.createObjectURL(new Blob([bytes], { type: contentType || "audio/mpeg" }));
  sharedUrl = url;
  audio.src = url;
  audio.playbackRate = playbackRate;
  audio.onended = () => {
    if (generation === playGeneration) onEnd?.();
  };
  audio.onerror = () => {
    if (generation === playGeneration) onEnd?.();
  };
  onStart?.();
  await audio.play();
  return generation === playGeneration;
}

export async function playLoungeBytes(input: {
  bytes: ArrayBuffer;
  contentType?: string;
  isCurrent?: () => boolean;
  onStart?: () => void;
  onEnd?: () => void;
  rate?: number;
}): Promise<boolean> {
  if (input.isCurrent && !input.isCurrent()) return false;
  stopLoungePlayback();
  playbackRate = Math.min(1.4, Math.max(0.7, input.rate ?? 1));
  const generation = playGeneration;
  try {
    const played = await playWithContext(input.bytes, generation, input.onStart, input.onEnd);
    if (played) return true;
  } catch {
    // Fall through to the pre-unlocked audio element.
  }
  if (generation !== playGeneration) return false;
  if (input.isCurrent && !input.isCurrent()) return false;
  try {
    return await playWithSharedElement(
      input.bytes,
      input.contentType || "audio/mpeg",
      generation,
      input.onStart,
      input.onEnd,
    );
  } catch {
    return false;
  }
}

let neuralStatus: Promise<boolean> | null = null;

/**
 * True when the server has a neural voice (ElevenLabs or OpenAI) configured.
 * When it does, a failed clip must not quietly drop to the robotic browser voice.
 */
export function neuralVoiceConfigured(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  neuralStatus ??= fetch("/api/tts", { credentials: "same-origin" })
    .then((response) => (response.ok ? response.json() : { neural: false }))
    .then((data: { neural?: boolean }) => Boolean(data.neural))
    .catch(() => {
      neuralStatus = null;
      return false;
    });
  return neuralStatus;
}

/** Lets a page that already knows the answer (from /api/chat) skip the extra request. */
export function rememberNeuralVoice(configured: boolean) {
  neuralStatus = Promise.resolve(configured);
}

export const NEURAL_VOICE_PAUSED = "The voice is taking a moment. Tap Replay to hear it.";

export async function fetchNeuralSpeech(input: {
  text: string;
  language?: LanguageId | "en";
  test?: boolean;
}): Promise<{ ok: true; bytes: ArrayBuffer; contentType: string } | { ok: false; reason: string }> {
  const first = await fetchNeuralSpeechOnce(input).catch(() => ({ ok: false as const, reason: "Neural voice is unavailable", status: 0 }));
  if (first.ok || input.test) return first;
  // One quiet retry covers a cold start or a blip; rate limits and missing keys are not retried.
  if ("status" in first && (first.status === 429 || first.status === 401 || first.status === 403)) return first;
  await new Promise((resolve) => window.setTimeout(resolve, 450));
  return fetchNeuralSpeechOnce(input).catch(() => ({ ok: false as const, reason: "Neural voice is unavailable" }));
}

async function fetchNeuralSpeechOnce(input: {
  text: string;
  language?: LanguageId | "en";
  test?: boolean;
}): Promise<{ ok: true; bytes: ArrayBuffer; contentType: string } | { ok: false; reason: string; status: number }> {
  const response = await fetch("/api/tts", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      text: input.text,
      language: input.language ?? "auto",
      test: input.test === true,
    }),
  });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.includes("audio")) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    return { ok: false, reason: data.error || "Neural voice is unavailable", status: response.status };
  }
  return { ok: true, bytes: await response.arrayBuffer(), contentType: type };
}

export async function playNeuralSpeech(input: {
  text: string;
  language?: LanguageId | "en";
  test?: boolean;
  isCurrent?: () => boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<{ ok: true; bytes: ArrayBuffer; contentType: string } | { ok: false; reason: string }> {
  const fetched = await fetchNeuralSpeech(input);
  if (!fetched.ok) return fetched;
  if (input.isCurrent && !input.isCurrent()) return { ok: false, reason: "cancelled" };
  const played = await playLoungeBytes({
    bytes: fetched.bytes,
    contentType: fetched.contentType,
    isCurrent: input.isCurrent,
    onStart: input.onStart,
    onEnd: input.onEnd,
  });
  if (!played) return { ok: false, reason: "Could not play that line" };
  return fetched;
}

function scoreVoice(voice: SpeechSynthesisVoice, lang: string): number {
  const name = voice.name.toLowerCase();
  const voiceLang = voice.lang.toLowerCase();
  const prefix = lang.slice(0, 2).toLowerCase();
  let score = 0;
  if (voiceLang === lang.toLowerCase()) score += 12;
  else if (voiceLang.startsWith(prefix)) score += 8;
  if (/(female|woman|samantha|karen|moira|fiona|victoria|zira|susan|hazel|serena|siri|amelie|marie|anna|laura|sara|nora|google uk english female|google français|google Deutsch)/i.test(name)) {
    score += 6;
  }
  if (/(natural|neural|premium|enhanced|siri|wavenet|studio)/i.test(name)) score += 5;
  if (/(male|man|david|daniel|fred|alex|thomas|google uk english male)/i.test(name)) score -= 7;
  if (voice.localService) score += 1;
  if (voice.default) score -= 1;
  return score;
}

export function pickNaturalVoice(language: LanguageId): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const lang = speechLang(language);
  return [...voices].sort((a, b) => scoreVoice(b, lang) - scoreVoice(a, lang))[0] ?? null;
}

export function whenVoicesReady(): Promise<void> {
  if (typeof window === "undefined" || !window.speechSynthesis) return Promise.resolve();
  if (window.speechSynthesis.getVoices().length) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", done);
      resolve();
    };
    window.speechSynthesis.addEventListener("voiceschanged", done);
    window.setTimeout(done, 400);
  });
}

export function speakWithBrowser(input: {
  text: string;
  language: LanguageId;
  onStart: () => void;
  onEnd: () => void;
}): SpeechSynthesisUtterance | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(input.text);
  utterance.lang = speechLang(input.language);
  utterance.rate = Math.min(1.4, Math.max(0.7, 0.95 * playbackRate));
  utterance.pitch = 1.02;
  const voice = pickNaturalVoice(input.language);
  if (voice) utterance.voice = voice;
  let started = false;
  utterance.onstart = () => {
    started = true;
    input.onStart();
  };
  utterance.onend = input.onEnd;
  utterance.onerror = () => {
    if (started) input.onEnd();
  };
  input.onStart();
  window.speechSynthesis.speak(utterance);
  return utterance;
}
