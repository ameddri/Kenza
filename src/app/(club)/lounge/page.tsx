"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useCompanionLook } from "@/components/PortraitProvider";
import { api } from "@/lib/client";
import { DEFAULT_COMPANION, nationalityById, type CompanionProfile } from "@/lib/companion-catalog";
import { recognitionLang } from "@/lib/parlor-speech";
import { isRtlLanguage, LANGUAGES, type LanguageId } from "@/lib/languages";
import {
  fetchNeuralSpeech,
  playLoungeBytes,
  speakWithBrowser,
  stopLoungePlayback,
  unlockLoungeAudio,
  whenVoicesReady,
} from "@/lib/lounge-voice";
import { isSignatureLook, portraitHdSrc, portraitSrc } from "@/lib/portrait";
import type { ChatMessage, CompanionWindow, Vibe } from "@/lib/types";
import { VIBES } from "@/lib/types";

type DeskTask = { id: string; title: string; completed: boolean };
type DeskFile = { id: string; name: string; mime: string };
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
  const [cameraOn, setCameraOn] = useState(true);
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
  const [nickname, setNickname] = useState("");
  const [standingNotes, setStandingNotes] = useState("");
  const [voiceSpeed, setVoiceSpeed] = useState(1);
  const historyRef = useRef<HTMLDivElement>(null);
  const deskPanelRef = useRef<HTMLElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const speakGenRef = useRef(0);
  const speechDoneRef = useRef<(() => void) | null>(null);
  const clipRef = useRef<{ text: string; bytes: ArrayBuffer; contentType: string } | null>(null);
  const listenModeRef = useRef<"idle" | "voice" | "live">("idle");
  const transcriptRef = useRef("");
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
      recognitionRef.current?.stop();
      liveTalkRef.current = false;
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
    recognitionRef.current?.stop();
    recognitionRef.current = null;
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
      const clip = await fetchNeuralSpeech({ text, language, look: companion?.look });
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
      const data = await api<{ member: ChatMessage; soraya: ChatMessage; card?: ChatMessage | null; language?: LanguageId; companion?: CompanionWindow }>(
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

  function speechRecognitionCtor() {
    type Recognition = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
      onerror: ((event: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
  }

  function noteMicProblem(code?: string) {
    if (code === "not-allowed" || code === "service-not-allowed") {
      setMicNote("Microphone access is blocked. Allow the mic for this site, then try Voice msg or Live Talk again.");
      return;
    }
    if (code === "audio-capture") {
      setMicNote("No microphone was found. You can still type your message.");
      return;
    }
    setMicNote("Voice listening stopped. You can tap Voice msg or Live Talk to try again.");
  }

  function startListening(mode: "voice" | "live") {
    if (!inCall || busyRef.current) return;
    const SpeechRecognition = speechRecognitionCtor();
    if (!SpeechRecognition) {
      setMicNote("Voice listening is not available in this browser. You can still type.");
      return;
    }
    stopListening();
    transcriptRef.current = "";
    setLiveTranscript("");
    setMicNote("");
    const recognition = new SpeechRecognition();
    recognition.lang = recognitionLang(languageRef.current);
    recognition.continuous = mode === "live";
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index]?.[0]?.transcript ?? "";
      }
      const clean = transcript.replace(/\s+/g, " ").trim();
      transcriptRef.current = clean;
      setLiveTranscript(clean);
      if (mode === "voice") setDraft(clean);
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      noteMicProblem(event.error);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        endLiveTalk();
        stopListening();
      }
    };
    recognition.onend = () => {
      const finishedMode = listenModeRef.current;
      const transcript = transcriptRef.current.trim();
      recognitionRef.current = null;
      setRecording(false);
      if (finishedMode === "voice") {
        listenModeRef.current = "idle";
        if (transcript) void send(transcript);
        return;
      }
      if (finishedMode === "live" && liveTalkRef.current && !liveMutedRef.current) {
        listenModeRef.current = "idle";
        if (transcript) void finishLiveTurn(transcript);
        else window.setTimeout(() => {
          if (liveTalkRef.current && !liveMutedRef.current && listenModeRef.current === "idle") startListening("live");
        }, 280);
      }
    };
    recognitionRef.current = recognition;
    listenModeRef.current = mode;
    try {
      recognition.start();
      setRecording(mode === "voice");
      if (mode === "live") setLiveStatus("listening");
    } catch {
      noteMicProblem();
      listenModeRef.current = "idle";
    }
  }

  function toggleVoiceMessage() {
    unlockLoungeAudio();
    if (liveTalkRef.current) endLiveTalk();
    if (listenModeRef.current === "voice") {
      recognitionRef.current?.stop();
      return;
    }
    startListening("voice");
  }

  async function finishLiveTurn(transcript: string) {
    const loop = liveLoopRef.current;
    if (!liveTalkRef.current || loop !== liveLoopRef.current) return;
    setLiveStatus("thinking");
    stopListening();
    await send(transcript, true);
    if (!liveTalkRef.current || loop !== liveLoopRef.current) return;
    if (liveMutedRef.current) {
      setLiveStatus("");
      return;
    }
    startListening("live");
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
    setVoiceOn(true);
    setMuted(false);
    setLiveMuted(false);
    liveMutedRef.current = false;
    liveLoopRef.current += 1;
    liveTalkRef.current = true;
    setLiveTalk(true);
    setMicNote("");
    startListening("live");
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
    if (liveTalkRef.current && !busyRef.current && !speaking) startListening("live");
  }

  function endCall() {
    setInCall(false);
    endLiveTalk();
    stopListening();
    stopVoice();
  }

  function startCall() {
    setInCall(true);
    setElapsed(0);
    setCameraOn(true);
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
                <img src={portraitSrc(window.look)} alt="" />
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
              title={locked ? "Membership unlocks every mood" : item.hint}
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

      {inCall && deskTab === "chat" && (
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
            <label className="btn btn-ghost file-pick">
              Upload a text file
              <input
                type="file"
                accept=".txt,.md,.json,text/plain"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  void file.text().then((content) => {
                    setFileName(file.name);
                    setFileBody(content.slice(0, 80000));
                  });
                }}
              />
            </label>
            <button className="btn btn-gold" type="submit">Save file</button>
          </form>
          <div className="desk-list">
            {files.map((file) => (
              <div key={file.id} className="desk-row">
                <span>{file.name}</span>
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
                  title={locked ? "Membership unlocks every mood" : item.hint}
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
          <input type="range" min={0.7} max={1.4} step={0.05} value={voiceSpeed} onChange={(e) => setVoiceSpeed(Number(e.target.value))} />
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
          <div className={`call-portrait ${cameraOn && inCall ? "breathing" : ""}`}>
            {inCall && cameraOn ? (
              <img src={portraitHdSrc(companion.look)} alt={`${companion.name} on a private video call`} />
            ) : inCall ? (
              <div className="call-camera-off">
                <div className="serif" style={{ fontSize: 46 }}>{companion.name}</div>
                <p className="muted">Camera is off</p>
              </div>
            ) : (
              <img src={portraitSrc(companion.look)} alt="" className="call-ended-portrait" />
            )}
          </div>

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
              {lastMember && (
                <p className="caption-line member">
                  <strong>You</strong> {lastMember.content}
                </p>
              )}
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
                    : liveTranscript || "Listening…"}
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
                  onClick={toggleVoiceMessage}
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
              <button className={`call-btn ${cameraOn ? "" : "off"}`} onClick={() => setCameraOn((value) => !value)} aria-pressed={cameraOn} aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}>
                {cameraOn ? "Camera" : "Camera off"}
              </button>
              <button className="call-btn end" onClick={endCall} aria-label="End call">End call</button>
            </div>
          </div>
        )}
      </div>}

      {(deskTab === "chat" && (messages.length > 0 || sharesWithCompanionModel)) && (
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
          {sharesWithCompanionModel && (
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              Your lounge messages and today&apos;s planner notes are sent to a companion model so {companion.name} can reply.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
