"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useCompanionLook } from "@/components/PortraitProvider";
import { api } from "@/lib/client";
import { DEFAULT_COMPANION, nationalityById, type CompanionProfile } from "@/lib/companion-catalog";
import { isRtlLanguage, LANGUAGES, type LanguageId } from "@/lib/languages";
import {
  fetchNeuralSpeech,
  NEURAL_VOICE_PAUSED,
  neuralVoiceConfigured,
  playLoungeBytes,
  primeBrowserSpeech,
  rememberNeuralVoice,
  speakWithBrowser,
  stopLoungePlayback,
  unlockLoungeAudio,
  whenVoicesReady,
} from "@/lib/lounge-voice";
import { micErrorMessage, recognitionLang, requestCallCamera, stopStream } from "@/lib/parlor-speech";
import { listenOneTurn, type Turn } from "@/lib/turn-listener";
import { CompanionPortrait } from "@/components/CompanionPortrait";
import { isSignatureLook } from "@/lib/portrait";
import type { ChatMessage, CompanionWindow, Vibe } from "@/lib/types";
import { VIBES } from "@/lib/types";

type DeskTask = { id: string; title: string; completed: boolean };
type DeskFile = { id: string; name: string; mime: string; size?: number };

const UPLOAD_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,application/pdf,text/plain,text/markdown,text/csv,application/json,.md,.csv,.docx,.xlsx,.pptx,audio/mpeg,audio/mp4,.m4a";

function formatBytes(bytes = 0): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileKind(mime: string): string {
  if (mime.startsWith("image/")) return "Photo";
  if (mime === "application/pdf") return "PDF";
  if (mime.startsWith("audio/")) return "Audio";
  if (mime.includes("word")) return "Document";
  if (mime.includes("sheet")) return "Spreadsheet";
  if (mime.includes("presentation")) return "Slides";
  return "Note";
}
type DeskTab = "chat" | "tasks" | "files" | "prefs";

const STARTERS = [
  "What's on your mind?",
  "What do you want to do?",
  "What are you in the mood for?",
  "Surprise me tonight",
  "Tell me something playful",
  "Let's plan our evening",
];

const WELCOME = "Hey. I saved you a seat. What's on your mind, or what are you in the mood for?";

function formatTimer(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

type LoungePayload = {
  messages: ChatMessage[];
  vibe: Vibe;
  language?: LanguageId;
  canChooseVibe: boolean;
  sharesWithCompanionModel?: boolean;
  neuralVoice?: boolean;
  companion?: CompanionWindow | CompanionProfile;
  companions?: CompanionWindow[];
  activeCompanionId?: string;
};

export default function LoungePage() {
  const { look, setLook } = useCompanionLook();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [vibe, setVibe] = useState<Vibe>("warm");
  const [language, setLanguage] = useState<LanguageId>("auto");
  const [canChooseVibe, setCanChooseVibe] = useState(false);
  const [sharesWithCompanionModel, setSharesWithCompanionModel] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingStarter, setPendingStarter] = useState("");
  const [error, setError] = useState("");
  const [companion, setCompanion] = useState<CompanionProfile>({ ...DEFAULT_COMPANION, look });
  const [companions, setCompanions] = useState<CompanionWindow[]>([]);
  const [activeCompanionId, setActiveCompanionId] = useState("");
  const [inCall, setInCall] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [selfCamOn, setSelfCamOn] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [recording, setRecording] = useState(false);
  const [liveTalk, setLiveTalk] = useState(false);
  const [liveMuted, setLiveMuted] = useState(false);
  const [liveStatus, setLiveStatus] = useState<"listening" | "thinking" | "speaking" | "">("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [micNote, setMicNote] = useState("");
  const [needsReplay, setNeedsReplay] = useState(false);
  const [deskTab, setDeskTab] = useState<DeskTab>("chat");
  const [tasks, setTasks] = useState<DeskTask[]>([]);
  const [files, setFiles] = useState<DeskFile[]>([]);
  const [taskDraft, setTaskDraft] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileBody, setFileBody] = useState("");
  const [uploading, setUploading] = useState(false);
  const [nickname, setNickname] = useState("");
  const [standingNotes, setStandingNotes] = useState("");
  const [voiceSpeed, setVoiceSpeed] = useState(1);
  const historyRef = useRef<HTMLDivElement>(null);
  const deskPanelRef = useRef<HTMLElement>(null);
  const turnRef = useRef<Turn | null>(null);
  const pipRef = useRef<HTMLVideoElement>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const speakGenRef = useRef(0);
  const speechDoneRef = useRef<(() => void) | null>(null);
  const clipRef = useRef<{ text: string; bytes: ArrayBuffer; contentType: string } | null>(null);
  const listenModeRef = useRef<"idle" | "voice" | "live">("idle");
  const liveTalkRef = useRef(false);
  const liveMutedRef = useRef(false);
  const liveLoopRef = useRef(0);
  const activeCompanionIdRef = useRef("");
  const languageRef = useRef<LanguageId>("auto");
  const busyRef = useRef(false);

  const lastCompanion = useMemo(
    () => [...messages].reverse().find((message) => message.sender === "soraya" && !message.card),
    [messages],
  );
  const lastMember = useMemo(
    () => [...messages].reverse().find((message) => message.sender === "member"),
    [messages],
  );
  const lastCard = useMemo(
    () => [...messages].reverse().find((message) => message.card)?.card,
    [messages],
  );
  const rtl = isRtlLanguage(language);
  const nationality = nationalityById(companion.nationality);
  const captionText = lastCompanion?.content || WELCOME;
  activeCompanionIdRef.current = activeCompanionId;
  languageRef.current = language;
  busyRef.current = busy;
  liveTalkRef.current = liveTalk;
  liveMutedRef.current = liveMuted;

  function applyLounge(data: LoungePayload) {
    setMessages(data.messages);
    setVibe(data.vibe);
    if (data.language) setLanguage(data.language);
    setCanChooseVibe(data.canChooseVibe);
    setSharesWithCompanionModel(Boolean(data.sharesWithCompanionModel));
    if (typeof data.neuralVoice === "boolean") rememberNeuralVoice(data.neuralVoice);
    if (data.companion) {
      setCompanion(data.companion);
      if ("look" in data.companion && isSignatureLook(data.companion.look)) setLook(data.companion.look);
    }
    if (data.companions) setCompanions(data.companions);
    if (data.activeCompanionId) setActiveCompanionId(data.activeCompanionId);
    else if (data.companion && "id" in data.companion) setActiveCompanionId(data.companion.id);
    if (data.companion && "nickname" in data.companion) {
      setNickname(data.companion.nickname ?? "");
      setStandingNotes(data.companion.standingNotes ?? "");
      setVoiceSpeed(data.companion.voiceSpeed ?? 1);
      setVoiceOn(data.companion.voiceEnabled !== false);
    }
  }

  async function refreshDesk(companionId: string) {
    if (!companionId) return;
    const data = await api<{ tasks: DeskTask[]; files: DeskFile[] }>(
      `/api/companion-desk?companionId=${encodeURIComponent(companionId)}`,
    );
    if (activeCompanionIdRef.current && activeCompanionIdRef.current !== companionId) return;
    setTasks(data.tasks);
    setFiles(data.files);
  }

  useEffect(() => {
    api<LoungePayload>("/api/chat")
      .then(applyLounge)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not open the lounge"));
    // The first lounge load should run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setCompanion((prev) => (prev.look === look ? prev : { ...prev, look }));
  }, [look]);

  useEffect(() => {
    // The full transcript starts open on desktop; on a phone the captions are enough until asked.
    setShowTranscript(window.matchMedia("(min-width: 960px)").matches);
  }, []);

  useEffect(() => {
    const video = pipRef.current;
    const stream = camStreamRef.current;
    if (!video || !stream || !selfCamOn) return;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    void video.play().catch(() => undefined);
  }, [selfCamOn, inCall, deskTab]);

  useEffect(() => {
    if (!activeCompanionId) return;
    refreshDesk(activeCompanionId).catch(() => undefined);
  }, [activeCompanionId]);

  useEffect(() => {
    const history = historyRef.current;
    if (!history) return;
    history.scrollTop = history.scrollHeight;
  }, [messages, busy, deskTab]);

  useEffect(() => {
    if (deskTab === "chat") return;
    deskPanelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [deskTab, activeCompanionId]);

  useEffect(() => {
    if (!inCall) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [inCall]);

  useEffect(() => {
    const unlock = () => unlockLoungeAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    window.speechSynthesis?.getVoices();
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      speakGenRef.current += 1;
      stopLoungePlayback();
      if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current);
      turnRef.current?.cancel();
      liveTalkRef.current = false;
      stopStream(camStreamRef.current);
      camStreamRef.current = null;
    };
  }, []);

  function clearSpeaking() {
    if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current);
    speakTimerRef.current = null;
    setSpeaking(false);
    const done = speechDoneRef.current;
    speechDoneRef.current = null;
    done?.();
  }

  function stopVoice() {
    speakGenRef.current += 1;
    stopLoungePlayback();
    clearSpeaking();
  }

  function stopListening() {
    listenModeRef.current = "idle";
    turnRef.current?.cancel();
    turnRef.current = null;
    setRecording(false);
  }

  function speakBrowser(text: string, gen: number) {
    if (speakGenRef.current !== gen) return;
    setSpeaking(true);
    void whenVoicesReady().then(() => {
      if (speakGenRef.current !== gen) return;
      speakWithBrowser({
        text,
        language,
        onStart: () => {
          if (speakGenRef.current === gen) setSpeaking(true);
        },
        onEnd: () => {
          if (speakGenRef.current === gen) clearSpeaking();
        },
      });
    });
    speakTimerRef.current = window.setTimeout(() => {
      if (speakGenRef.current === gen) clearSpeaking();
    }, Math.min(14000, 1800 + text.length * 58));
  }

  async function playCachedOrFetch(text: string, gen: number) {
    let bytes = clipRef.current?.text === text ? clipRef.current.bytes : null;
    let contentType = clipRef.current?.text === text ? clipRef.current.contentType : "audio/mpeg";
    if (!bytes) {
      const clip = await fetchNeuralSpeech({ text, language });
      if (speakGenRef.current !== gen) return false;
      if (!clip.ok) return false;
      bytes = clip.bytes;
      contentType = clip.contentType;
      clipRef.current = { text, bytes, contentType };
    }
    const played = await playLoungeBytes({
      bytes,
      contentType,
      isCurrent: () => speakGenRef.current === gen,
      onStart: () => {
        if (speakGenRef.current === gen) {
          setSpeaking(true);
          setNeedsReplay(false);
        }
      },
      onEnd: () => {
        if (speakGenRef.current === gen) clearSpeaking();
      },
      rate: voiceSpeed,
    });
    return played;
  }

  function speak(text: string, force = false) {
    if ((!force && (!voiceOn || muted)) || typeof window === "undefined") {
      stopVoice();
      return Promise.resolve();
    }
    unlockLoungeAudio();
    stopVoice();
    const gen = speakGenRef.current;
    setSpeaking(true);
    setNeedsReplay(false);
    return new Promise<void>((resolve) => {
      speechDoneRef.current = resolve;
      const finishIfCurrent = () => {
        if (speakGenRef.current === gen) clearSpeaking();
      };
      void (async () => {
        try {
          const played = await playCachedOrFetch(text, gen);
          if (speakGenRef.current !== gen) {
            resolve();
            return;
          }
          if (played) {
            speakTimerRef.current = window.setTimeout(finishIfCurrent, Math.min(22000, 2400 + text.length * 72));
            return;
          }
          setNeedsReplay(true);
        } catch {
          if (speakGenRef.current !== gen) {
            resolve();
            return;
          }
          setNeedsReplay(true);
        }
        // With ElevenLabs or OpenAI voice configured, a hiccup stays quiet (Replay is offered)
        // instead of switching to the robotic browser voice.
        if (await neuralVoiceConfigured()) {
          if (speakGenRef.current === gen) {
            setMicNote(NEURAL_VOICE_PAUSED);
            clearSpeaking();
          }
          return;
        }
        speakBrowser(text, gen);
      })();
    });
  }

  async function replay(text: string) {
    unlockLoungeAudio();
    setVoiceOn(true);
    setMuted(false);
    await speak(text);
  }

  async function persistPrefs(next: { vibe?: Vibe; language?: LanguageId }) {
    try {
      await api("/api/chat", {
        method: "PATCH",
        body: JSON.stringify({ ...next, companionId: activeCompanionId || undefined }),
      });
    } catch {
      setError("Could not save that lounge preference");
    }
  }

  async function openWindow(id: string) {
    if (!id || id === activeCompanionId || busy) return;
    unlockLoungeAudio();
    endLiveTalk();
    stopListening();
    stopVoice();
    setError("");
    setNeedsReplay(false);
    setDeskTab("chat");
    setTasks([]);
    setFiles([]);
    clipRef.current = null;
    try {
      await api("/api/companions", { method: "PATCH", body: JSON.stringify({ id }) });
      const data = await api<LoungePayload>(`/api/chat?companionId=${encodeURIComponent(id)}`);
      applyLounge(data);
      await refreshDesk(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch windows");
    }
  }

  async function createWindow() {
    if (busy) return;
    unlockLoungeAudio();
    endLiveTalk();
    stopListening();
    stopVoice();
    setError("");
    try {
      const created = await api<{ companion: CompanionWindow; companions: CompanionWindow[]; activeId: string }>(
        "/api/companions",
        { method: "POST" },
      );
      const data = await api<LoungePayload>(`/api/chat?companionId=${encodeURIComponent(created.activeId)}`);
      applyLounge({ ...data, companions: created.companions, activeCompanionId: created.activeId });
      setTasks([]);
      setFiles([]);
      await refreshDesk(created.activeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open a new window");
    }
  }

  async function send(text: string, awaitSpeech = false) {
    const content = text.trim();
    if (!content || busyRef.current || !inCall) return;
    setBusy(true);
    busyRef.current = true;
    setError("");
    setDraft("");
    setLiveTranscript("");
    const pending: ChatMessage = {
      id: `pending-${Date.now()}`,
      sender: "member",
      content,
      vibe,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, pending]);
    try {
      const data = await api<{
        member: ChatMessage;
        soraya: ChatMessage;
        card?: ChatMessage | null;
        language?: LanguageId;
        companion?: CompanionWindow;
        source?: "live" | "builtin" | "unavailable";
      }>(
        "/api/chat",
        {
          method: "POST",
          body: JSON.stringify({
            content,
            vibe,
            language,
            companionId: activeCompanionId || undefined,
          }),
        },
      );
      if (data.source === "unavailable") {
        // The live model is configured but didn't answer: say so, don't fake a reply.
        setMessages((prev) => [...prev.filter((message) => message.id !== pending.id), data.member]);
        setError(data.soraya.content);
        if (liveTalkRef.current) setLiveStatus("listening");
        return;
      }
      setMessages((prev) => [
        ...prev.filter((message) => message.id !== pending.id),
        data.member,
        data.soraya,
        ...(data.card ? [data.card] : []),
      ]);
      if (data.card && activeCompanionId) void refreshDesk(activeCompanionId);
      if (data.language) setLanguage(data.language);
      if (data.companion) {
        setCompanion(data.companion);
        setActiveCompanionId(data.companion.id);
      }
      if (liveTalkRef.current) setLiveStatus("speaking");
      if (awaitSpeech) await speak(data.soraya.content, true);
      else void speak(data.soraya.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Message did not send");
      setDraft(content);
      setMessages((prev) => prev.filter((message) => message.id !== pending.id));
      stopVoice();
    } finally {
      setBusy(false);
      busyRef.current = false;
      setPendingStarter("");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    unlockLoungeAudio();
    void send(draft);
  }

  function delay(ms: number) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  /** One-shot voice message: listen for one turn, then send it. */
  async function toggleVoiceMessage() {
    unlockLoungeAudio();
    primeBrowserSpeech();
    if (liveTalkRef.current) endLiveTalk();
    if (listenModeRef.current === "voice") {
      turnRef.current?.stop();
      return;
    }
    if (!inCall || busyRef.current) return;
    stopVoice();
    setMicNote("");
    setLiveTranscript("");
    listenModeRef.current = "voice";
    setRecording(true);
    const turn = listenOneTurn({
      lang: recognitionLang(languageRef.current),
      silenceMs: 1600,
      recorderMs: 12000,
      onInterim: (text) => {
        setLiveTranscript(text);
        setDraft(text);
      },
      onListening: (mode) => {
        if (mode === "recorder") setMicNote("Recording… tap Stop when you finish.");
      },
    });
    turnRef.current = turn;
    const result = await turn.done;
    if (turnRef.current === turn) turnRef.current = null;
    listenModeRef.current = "idle";
    setRecording(false);
    if (result.error) setMicNote(result.error);
    else setMicNote("");
    const text = result.text.trim();
    if (text) void send(text);
  }

  /**
   * Live Talk: listen for one turn, release the mic, send, wait for her to finish
   * speaking, then listen again. The same release-the-mic loop the Parlor call uses,
   * which keeps Android Chrome's recognizer from jamming and her voice out of the mic.
   */
  async function runLiveLoop(loop: number) {
    let failures = 0;
    while (liveTalkRef.current && loop === liveLoopRef.current) {
      if (liveMutedRef.current) {
        setLiveStatus("");
        return;
      }
      if (busyRef.current) {
        await delay(200);
        continue;
      }
      setLiveStatus("listening");
      setLiveTranscript("");
      listenModeRef.current = "live";
      const turn = listenOneTurn({
        lang: recognitionLang(languageRef.current),
        onInterim: setLiveTranscript,
      });
      turnRef.current = turn;
      const result = await turn.done;
      if (turnRef.current === turn) turnRef.current = null;
      listenModeRef.current = "idle";
      if (!liveTalkRef.current || loop !== liveLoopRef.current) return;
      if (result.fatal) {
        setMicNote(result.error ?? micErrorMessage({ error: "not-allowed" }));
        endLiveTalk();
        return;
      }
      const text = result.text.trim();
      if (!text) {
        if (result.error) {
          failures += 1;
          setMicNote(result.error);
          if (failures >= 3) {
            setMicNote("Live Talk paused because the mic kept dropping. Tap Live Talk to try again, or type.");
            endLiveTalk();
            return;
          }
        }
        await delay(result.error ? 900 : 250);
        continue;
      }
      failures = 0;
      setMicNote("");
      setLiveStatus("thinking");
      await send(text, true);
      if (!liveTalkRef.current || loop !== liveLoopRef.current) return;
      await delay(300);
    }
  }

  function endLiveTalk() {
    liveLoopRef.current += 1;
    liveTalkRef.current = false;
    setLiveTalk(false);
    setLiveStatus("");
    setLiveMuted(false);
    liveMutedRef.current = false;
    if (listenModeRef.current === "live") stopListening();
  }

  function startLiveTalk() {
    unlockLoungeAudio();
    primeBrowserSpeech();
    if (listenModeRef.current === "voice") stopListening();
    stopVoice();
    setVoiceOn(true);
    setMuted(false);
    setLiveMuted(false);
    liveMutedRef.current = false;
    liveLoopRef.current += 1;
    liveTalkRef.current = true;
    setLiveTalk(true);
    setMicNote("");
    void runLiveLoop(liveLoopRef.current);
  }

  async function beginLiveTalk(companionId: string) {
    unlockLoungeAudio();
    if (companionId && companionId !== activeCompanionIdRef.current) {
      endLiveTalk();
      stopListening();
      try {
        await api("/api/companions", { method: "PATCH", body: JSON.stringify({ id: companionId }) });
        const data = await api<LoungePayload>(`/api/chat?companionId=${encodeURIComponent(companionId)}`);
        applyLounge(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not switch windows");
        return;
      }
    }
    startLiveTalk();
  }

  function toggleLiveMute() {
    const next = !liveMutedRef.current;
    liveMutedRef.current = next;
    setLiveMuted(next);
    if (next) {
      if (listenModeRef.current === "live") stopListening();
      setLiveStatus("");
      return;
    }
    if (liveTalkRef.current) {
      liveLoopRef.current += 1;
      void runLiveLoop(liveLoopRef.current);
    }
  }

  /** Opens the member's own camera as a small, video-only picture-in-picture. */
  async function toggleSelfCam() {
    if (selfCamOn) {
      stopStream(camStreamRef.current);
      camStreamRef.current = null;
      if (pipRef.current) pipRef.current.srcObject = null;
      setSelfCamOn(false);
      return;
    }
    try {
      const stream = await requestCallCamera();
      camStreamRef.current = stream;
      setSelfCamOn(stream.getVideoTracks().length > 0);
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      setMicNote(
        name === "NotAllowedError"
          ? "Camera access is blocked. Allow the camera for this site in Chrome, then tap Camera again."
          : name === "NotFoundError"
            ? "No camera was found on this device."
            : "The camera didn't open. The call continues without it.",
      );
      setSelfCamOn(false);
    }
  }

  function endCall() {
    setInCall(false);
    endLiveTalk();
    stopListening();
    stopVoice();
    stopStream(camStreamRef.current);
    camStreamRef.current = null;
    setSelfCamOn(false);
  }

  function startCall() {
    setInCall(true);
    setElapsed(0);
  }

  function ReplayButton({ text, label }: { text: string; label: string }) {
    return (
      <button
        type="button"
        className={`speak-replay ${speaking && captionText === text ? "playing" : ""}`}
        onClick={() => void replay(text)}
        aria-label={label}
      >
        {speaking && captionText === text ? "Playing" : needsReplay && captionText === text ? "Play" : "Replay"}
      </button>
    );
  }

  return (
    <div className="lounge-call">
      <div className="companion-switcher" aria-label="Chat windows">
        <div className="companion-switcher-track">
          {companions.map((window) => (
            <div key={window.id} className={`companion-window-wrap ${window.id === activeCompanionId ? "active" : ""}`}>
              <button
                type="button"
                className={`companion-window ${window.id === activeCompanionId ? "active" : ""}`}
                onClick={() => void openWindow(window.id)}
                aria-pressed={window.id === activeCompanionId}
              >
                <CompanionPortrait companion={window} className="companion-window-face" />
                <span>{window.name}</span>
              </button>
              <button
                type="button"
                className="companion-live"
                aria-label={`Live Talk with ${window.name}`}
                onClick={() => void beginLiveTalk(window.id)}
              >
                Live
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="companion-window new" aria-label="New Window" onClick={() => void createWindow()}>
          <span className="companion-plus">+</span>
          <span>New Window</span>
        </button>
        <Link className="companion-studio-link" href={activeCompanionId ? `/design?companion=${activeCompanionId}` : "/design"}>
          Studio
        </Link>
      </div>

      <div className="lounge-toolbar">
        <div>
          <p className="gold" style={{ margin: 0, letterSpacing: "0.16em", fontSize: 12 }}>AI COMPANION LOUNGE</p>
          <h1 className="serif" style={{ margin: "4px 0 0", fontSize: "clamp(30px, 5vw, 44px)" }}>
            Video call with {companion.name}
          </h1>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>{companion.name} is an AI character, not a real person.</p>
        </div>
        <label className="language-select">
          <span className="muted">Language</span>
          <select
            className="field"
            value={language}
            onChange={(event) => {
              const next = event.target.value as LanguageId;
              setLanguage(next);
              void persistPrefs({ language: next });
            }}
          >
            {LANGUAGES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id === "auto" ? "Auto-detect" : `${item.label} · ${item.native}`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="lounge-moods" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {VIBES.map((item) => {
          const locked = !canChooseVibe && item.id !== "warm";
          return (
            <button
              key={item.id}
              className={`chip ${vibe === item.id ? "active" : ""}`}
              disabled={locked}
              title={locked ? "Inner Circle unlocks every mood" : item.hint}
              onClick={() => {
                setVibe(item.id);
                void persistPrefs({ vibe: item.id });
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {inCall && deskTab === "chat" && !lastMember && (
        <div className="lounge-starters" aria-label="Conversation starters">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              className={`chip ${pendingStarter === starter ? "sending" : ""}`}
              disabled={busy}
              onPointerDown={() => unlockLoungeAudio()}
              onClick={() => {
                unlockLoungeAudio();
                setPendingStarter(starter);
                void send(starter);
              }}
            >
              {pendingStarter === starter ? "Sending…" : starter}
            </button>
          ))}
        </div>
      )}

      {error && <p className="lounge-error">{error}</p>}
      {micNote && <p className="lounge-error">{micNote}</p>}

      {inCall && (
        <div className="desk-tabs" role="tablist" aria-label="Companion workspace">
          {(["chat", "tasks", "files", "prefs"] as DeskTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={deskTab === tab}
              className={`chip ${deskTab === tab ? "active" : ""}`}
              onClick={() => setDeskTab(tab)}
            >
              {tab === "prefs" ? "Preferences" : tab[0].toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      )}

      {inCall && deskTab === "tasks" && (
        <section className="card desk-panel" ref={deskPanelRef}>
          <h2 className="serif">Tasks with {companion.name}</h2>
          <form
            className="desk-form"
            onSubmit={(event) => {
              event.preventDefault();
              const title = taskDraft.trim();
              if (!title || !activeCompanionId) return;
              void api<{ task: DeskTask }>("/api/companion-desk", {
                method: "POST",
                body: JSON.stringify({ companionId: activeCompanionId, title }),
              }).then((data) => {
                setTasks((prev) => [...prev, data.task]);
                setTaskDraft("");
              }).catch((err) => setError(err instanceof Error ? err.message : "Could not add that task"));
            }}
          >
            <input className="field" value={taskDraft} onChange={(e) => setTaskDraft(e.target.value)} placeholder="Add a task for this companion" />
            <button className="btn btn-gold" type="submit">Add</button>
          </form>
          <div className="desk-list">
            {tasks.map((task) => (
              <div key={task.id} className="desk-row">
                <label>
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => {
                      void api<{ task: DeskTask }>("/api/companion-desk", {
                        method: "PATCH",
                        body: JSON.stringify({ companionId: activeCompanionId, taskId: task.id, completed: !task.completed }),
                      }).then((data) => setTasks((prev) => prev.map((item) => (item.id === task.id ? data.task : item))));
                    }}
                  />
                  <span className={task.completed ? "done" : ""}>{task.title}</span>
                </label>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    void api("/api/companion-desk", {
                      method: "DELETE",
                      body: JSON.stringify({ companionId: activeCompanionId, taskId: task.id }),
                    }).then(() => setTasks((prev) => prev.filter((item) => item.id !== task.id)));
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
            {!tasks.length && <p className="muted">No tasks in this window yet.</p>}
          </div>
        </section>
      )}

      {inCall && deskTab === "files" && (
        <section className="card desk-panel" ref={deskPanelRef}>
          <h2 className="serif">Files with {companion.name}</h2>
          <form
            className="desk-stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (!activeCompanionId) return;
              void api<{ file: DeskFile }>("/api/companion-desk", {
                method: "POST",
                body: JSON.stringify({
                  companionId: activeCompanionId,
                  kind: "file",
                  name: fileName.trim() || "Lounge note.txt",
                  content: fileBody,
                }),
              }).then((data) => {
                setFiles((prev) => [data.file, ...prev]);
                setFileName("");
                setFileBody("");
              }).catch((err) => setError(err instanceof Error ? err.message : "Could not save that file"));
            }}
          >
            <input className="field" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="File name" />
            <textarea className="field" value={fileBody} onChange={(e) => setFileBody(e.target.value)} placeholder="Write a note" rows={4} />
            <button className="btn btn-gold" type="submit">Save note</button>
          </form>
          <label className={`btn btn-ghost file-pick ${uploading ? "busy" : ""}`}>
            {uploading ? "Uploading…" : "Upload a photo, PDF or document"}
            <input
              type="file"
              accept={UPLOAD_ACCEPT}
              hidden
              disabled={uploading}
              onChange={(event) => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                if (!file || !activeCompanionId) return;
                if (file.size > 4 * 1024 * 1024) {
                  setError("Files can be up to 4 MB");
                  input.value = "";
                  return;
                }
                const form = new FormData();
                form.set("companionId", activeCompanionId);
                form.set("file", file);
                setUploading(true);
                setError("");
                void fetch("/api/companion-desk", { method: "POST", body: form, credentials: "same-origin" })
                  .then(async (response) => {
                    const data = (await response.json().catch(() => ({}))) as { file?: DeskFile; error?: string };
                    if (!response.ok || !data.file) throw new Error(data.error || "Could not upload that file");
                    setFiles((prev) => [data.file as DeskFile, ...prev]);
                  })
                  .catch((err) => setError(err instanceof Error ? err.message : "Could not upload that file"))
                  .finally(() => {
                    setUploading(false);
                    input.value = "";
                  });
              }}
            />
          </label>
          <p className="muted desk-hint">Up to 4 MB each. Photos, PDFs, Word, Excel, PowerPoint, text and audio.</p>
          <div className="desk-list">
            {files.map((file) => (
              <div key={file.id} className="desk-row">
                <span className="desk-file">
                  <span>{file.name}</span>
                  <span className="muted desk-file-meta">{fileKind(file.mime)}{file.size ? ` · ${formatBytes(file.size)}` : ""}</span>
                </span>
                <div className="desk-actions">
                  <a className="btn btn-ghost" href={`/api/companion-desk?companionId=${encodeURIComponent(activeCompanionId)}&fileId=${encodeURIComponent(file.id)}`}>
                    Download
                  </a>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      void api("/api/companion-desk", {
                        method: "DELETE",
                        body: JSON.stringify({ companionId: activeCompanionId, fileId: file.id }),
                      }).then(() => setFiles((prev) => prev.filter((item) => item.id !== file.id)));
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {!files.length && <p className="muted">No saved files in this window yet.</p>}
          </div>
        </section>
      )}

      {inCall && deskTab === "prefs" && (
        <section className="card desk-panel" ref={deskPanelRef}>
          <h2 className="serif">{companion.name}&apos;s preferences</h2>
          <label className="muted">Mood</label>
          <div className="desk-moods">
            {VIBES.map((item) => {
              const locked = !canChooseVibe && item.id !== "warm";
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${vibe === item.id ? "active" : ""}`}
                  disabled={locked}
                  title={locked ? "Inner Circle unlocks every mood" : item.hint}
                  onClick={() => setVibe(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <label className="muted">Preferred language</label>
          <select className="field" value={language} onChange={(e) => setLanguage(e.target.value as LanguageId)}>
            {LANGUAGES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id === "auto" ? "Auto-detect" : `${item.label} · ${item.native}`}
              </option>
            ))}
          </select>
          <label className="muted">What she should call you</label>
          <input className="field" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Nickname" />
          <label className="muted">Standing notes</label>
          <textarea className="field" value={standingNotes} onChange={(e) => setStandingNotes(e.target.value)} rows={4} placeholder="How she should talk, remember, or show up" />
          <label className="muted">Voice speed · {voiceSpeed.toFixed(2)}</label>
          <input
            type="range"
            className="lux-range"
            min={0.7}
            max={1.4}
            step={0.05}
            value={voiceSpeed}
            style={{ "--fill": `${((voiceSpeed - 0.7) / 0.7) * 100}%` } as React.CSSProperties}
            onChange={(e) => setVoiceSpeed(Number(e.target.value))}
          />
          <label className="desk-check">
            <input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} />
            Voice replies on
          </label>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              void api<{ companion: CompanionWindow }>("/api/companion-desk", {
                method: "PATCH",
                body: JSON.stringify({
                  companionId: activeCompanionId,
                  kind: "prefs",
                  nickname,
                  standingNotes,
                  voiceSpeed,
                  voiceEnabled: voiceOn,
                  language,
                  vibe,
                }),
              }).then((data) => {
                applyLounge({
                  messages,
                  vibe: data.companion.vibe,
                  language: data.companion.language,
                  canChooseVibe,
                  companion: data.companion,
                  companions: companions.map((item) => (item.id === data.companion.id ? data.companion : item)),
                  activeCompanionId,
                });
                setError("");
              }).catch((err) => setError(err instanceof Error ? err.message : "Could not save preferences"));
            }}
          >
            Save preferences
          </button>
        </section>
      )}

      {(deskTab === "chat" || !inCall) && <div className="call-shell">
        <div className={`call-stage ${inCall ? "live" : "ended"}`}>
          <div className={`call-portrait ${inCall ? "breathing" : ""}`}>
            <CompanionPortrait
              companion={companion}
              speaking={speaking && inCall}
              className={inCall ? "" : "call-ended-portrait"}
              alt={inCall ? `${companion.name} on a private video call` : ""}
            />
          </div>

          {inCall && selfCamOn && (
            <video
              ref={pipRef}
              className="lounge-pip"
              autoPlay
              playsInline
              muted
              aria-label="Your camera"
              onLoadedMetadata={(event) => {
                void event.currentTarget.play().catch(() => undefined);
              }}
            />
          )}

          <div className="call-topbar">
            <div className="call-live">
              <span className={`live-dot ${inCall ? "on" : ""}`} />
              {inCall ? "Live" : "Ended"}
            </div>
            <div className="call-timer" aria-live="polite">{formatTimer(elapsed)}</div>
            <div className="call-meta muted">{nationality?.label ?? "Companion"}</div>
          </div>

          {(busy || speaking) && inCall && (
            <div className="call-wave" aria-label={`${companion.name} is speaking`}>
              {Array.from({ length: 7 }).map((_, index) => (
                <span key={index} style={{ animationDelay: `${index * 0.08}s` }} />
              ))}
            </div>
          )}

          {!inCall && (
            <div className="call-ended-card">
              <p className="serif" style={{ fontSize: 34, margin: 0 }}>Call ended</p>
              <p className="muted">The lounge kept your place.</p>
              <button className="btn btn-gold" onClick={startCall}>Call again</button>
            </div>
          )}
        </div>

        {inCall && (
          <div className="call-dock">
            <div className="call-captions" dir={rtl ? "rtl" : "ltr"}>
              {(busy || lastCompanion) && (
                <div className="caption-line companion">
                  <strong>{companion.name}</strong> {busy ? "is listening…" : lastCompanion?.content}
                  {!busy && lastCompanion && <ReplayButton text={lastCompanion.content} label={`Replay ${companion.name}'s reply`} />}
                </div>
              )}
              {!lastCompanion && !busy && (
                <div className="caption-line companion">
                  <strong>{companion.name}</strong> {WELCOME}
                  <ReplayButton text={WELCOME} label={`Play ${companion.name}'s welcome`} />
                </div>
              )}
              {lastCard && (
                <div className="caption-line desk-card">
                  <strong>{lastCard.kind === "task" ? "Task created" : "File saved"}</strong> {lastCard.title}
                  {lastCard.kind === "file" && (
                    <a className="btn btn-ghost" href={`/api/companion-desk?companionId=${encodeURIComponent(activeCompanionId)}&fileId=${encodeURIComponent(lastCard.id)}`}>
                      Download
                    </a>
                  )}
                </div>
              )}
            </div>

            {(recording || liveTalk) && (
              <div className="voice-status" aria-live="polite">
                <span className={`rec-dot ${recording || liveStatus === "listening" ? "on" : ""}`} />
                <span>
                  {liveTalk
                    ? liveMuted
                      ? "Mic muted"
                      : liveStatus === "thinking" || busy
                        ? "Thinking…"
                        : liveStatus === "speaking" || speaking
                          ? `${companion.name} is speaking…`
                          : "Listening…"
                    : liveTranscript || "Listening… tap Stop when you finish"}
                </span>
              </div>
            )}

            {liveTalk && (
              <div className="live-talk-bar">
                <button type="button" className="call-btn" onClick={toggleLiveMute}>{liveMuted ? "Unmute mic" : "Mute mic"}</button>
                <button type="button" className="call-btn end" onClick={endLiveTalk}>End Live Talk</button>
              </div>
            )}

            <form className={`call-composer ${busy ? "sending" : ""}`} onSubmit={onSubmit}>
              <input
                className="field"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onPointerDown={() => unlockLoungeAudio()}
                placeholder={busy ? "Sending…" : recording ? "Listening…" : "Say anything…"}
                disabled={busy || recording}
                dir={rtl ? "rtl" : "ltr"}
              />
              <div className="composer-actions">
                <button
                  type="button"
                  className={`composer-btn ${recording ? "recording" : ""}`}
                  disabled={busy || liveTalk}
                  onClick={() => void toggleVoiceMessage()}
                >
                  {recording ? "Stop" : "Voice msg"}
                </button>
                <button
                  type="button"
                  className={`composer-btn ${liveTalk ? "active" : ""}`}
                  disabled={busy && !liveTalk}
                  onClick={() => (liveTalk ? endLiveTalk() : startLiveTalk())}
                >
                  {liveTalk ? "End Live Talk" : "Live Talk"}
                </button>
                <button className="btn btn-gold" disabled={busy || recording} type="submit">{busy ? "Sending…" : "Send"}</button>
              </div>
            </form>

            <div className="call-controls" role="toolbar" aria-label="Call controls">
              <button className={`call-btn ${muted ? "off" : ""}`} onClick={() => setMuted((value) => !value)} aria-pressed={muted} aria-label={muted ? "Unmute microphone" : "Mute microphone"}>
                {muted ? "Unmute" : "Mute"}
              </button>
              <button className={`call-btn ${voiceOn ? "" : "off"}`} onClick={() => {
                unlockLoungeAudio();
                setVoiceOn((value) => {
                  if (value) stopVoice();
                  return !value;
                });
              }} aria-pressed={voiceOn} aria-label={voiceOn ? "Turn voice off" : "Turn voice on"}>
                {voiceOn ? "Voice" : "Voice off"}
              </button>
              <button
                className={`call-btn ${selfCamOn ? "active" : "off"}`}
                onClick={() => void toggleSelfCam()}
                aria-pressed={selfCamOn}
                aria-label={selfCamOn ? "Turn your camera off" : "Turn your camera on"}
              >
                {selfCamOn ? "Camera on" : "Camera"}
              </button>
              <button className="call-btn end" onClick={endCall} aria-label="End call">End call</button>
            </div>
          </div>
        )}
      </div>}

      {deskTab === "chat" && messages.length > 0 && (
        <button
          type="button"
          className="chip transcript-toggle"
          aria-expanded={showTranscript}
          onClick={() => setShowTranscript((value) => !value)}
        >
          {showTranscript ? "Hide transcript" : `Show transcript (${messages.filter((m) => !m.card).length})`}
        </button>
      )}

      {deskTab === "chat" && showTranscript && messages.length > 0 && (
        <div className="card call-chat">
          <div className="call-history" ref={historyRef}>
            {messages.map((message) => (
              <div key={message.id} className={`chat-row ${message.sender}`}>
                <div className={`chat-bubble ${message.card ? "desk-card" : ""}`} dir={rtl ? "rtl" : "ltr"}>
                  {message.card ? (
                    <>
                      <strong>{message.card.kind === "task" ? "Task created" : "File saved"}</strong>
                      <span>{message.card.title}</span>
                      {message.card.kind === "file" && (
                        <a className="btn btn-ghost" href={`/api/companion-desk?companionId=${encodeURIComponent(activeCompanionId)}&fileId=${encodeURIComponent(message.card.id)}`}>
                          Download
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <span>{message.content}</span>
                      {message.sender === "soraya" && (
                        <ReplayButton text={message.content} label={`Replay ${companion.name}'s line`} />
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sharesWithCompanionModel && deskTab === "chat" && (
        <p className="muted lounge-privacy-note">
          Your lounge messages are sent to an AI model so {companion.name} can reply. <Link href="/privacy" className="gold">Privacy</Link>
        </p>
      )}
    </div>
  );
}
