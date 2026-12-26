"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatedCompanion } from "@/components/AnimatedCompanion";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import { CHAT_LIMIT_MESSAGE } from "@/lib/daily-limits";
import { DEFAULT_COMPANION } from "@/lib/companion-catalog";
import { languageById, type LanguageId } from "@/lib/languages";
import {
  fetchNeuralSpeech,
  playLoungeBytes,
  primeBrowserSpeech,
  readSpeechAmplitude,
  setSpeechEnergy,
  speakWithBrowser,
  stopLoungePlayback,
  unlockLoungeAudio,
  whenVoicesReady,
} from "@/lib/lounge-voice";
import {
  micErrorMessage,
  preflightMicrophone,
  recognitionLang,
  normalizeSseBuffer,
  recorderMime,
  releaseAudioTracks,
  requestCallCamera,
  requestMicrophone,
  speechRecognitionCtor,
  stopStream,
  transcribeRecording,
  type SpeechRecognitionLike,
} from "@/lib/parlor-speech";
import { openAvatarVideo, type AvatarPass, type AvatarVideo } from "@/lib/avatar-video";
import { openLiveCall, type LiveCall } from "@/lib/live-call";
import { safetyReply } from "@/lib/safety";
import type { ChatMessage, CompanionWindow, Vibe } from "@/lib/types";

type LoungePayload = {
  messages: ChatMessage[];
  vibe: Vibe;
  language?: LanguageId;
  companion?: CompanionWindow;
};

const SPOKEN: { id: LanguageId; label: string }[] = [
  { id: "ary", label: "الدارجة" },
  { id: "fr", label: "Français" },
  { id: "en", label: "English" },
];

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function revealWords(text: string, onText: (value: string) => void) {
  let shown = "";
  for (const part of text.split(/(\s+)/).filter(Boolean)) {
    shown += part;
    onText(shown);
    await delay(part.trim() ? 28 : 8);
  }
}

export function ParlorLiveChat() {
  const [companion, setCompanion] = useState<CompanionWindow | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [autoSend, setAutoSend] = useState(true);
  const [micNote, setMicNote] = useState("");
  const [inCall, setInCall] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [callMuted, setCallMuted] = useState(false);
  const [callStatus, setCallStatus] = useState<"listening" | "thinking" | "speaking" | "">("");
  const [callCaption, setCallCaption] = useState("");
  const historyRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const micStreamRef = useRef<MediaStream | null>(null);
  const callStreamRef = useRef<MediaStream | null>(null);
  const transcriptRef = useRef("");
  const listenModeRef = useRef<"idle" | "chat" | "call">("idle");
  const callActiveRef = useRef(false);
  const liveRef = useRef<LiveCall | null>(null);
  const [live, setLive] = useState(false);
  const avatarRef = useRef<AvatarVideo | null>(null);
  const avatarRunRef = useRef(0);
  const avatarVideoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [videoState, setVideoState] = useState<"off" | "starting" | "on">("off");
  const [avatarStream, setAvatarStream] = useState<MediaStream | null>(null);
  const callMutedRef = useRef(false);
  const speakingRef = useRef(false);
  const busyRef = useRef(false);
  const voiceOnRef = useRef(true);
  const autoSendRef = useRef(true);
  const [language, setLanguage] = useState<LanguageId>("auto");
  const languageRef = useRef<LanguageId>("auto");
  const companionIdRef = useRef("");
  const speakGenRef = useRef(0);
  const callLoopRef = useRef(0);
  const silenceTimerRef = useRef<number | null>(null);
  const voiceSpeedRef = useRef(1);
  const fallbackLockRef = useRef(false);
  const ignoreRecognitionEndRef = useRef(false);
  const chatMicActiveRef = useRef(false);
  const chatRestartsRef = useRef(0);
  const callUtteranceSentRef = useRef(false);
  const callRestartTimerRef = useRef<number | null>(null);

  const companionName = companion?.name ?? DEFAULT_COMPANION.name;
  const look = companion?.look ?? DEFAULT_COMPANION.look;
  const lookRef = useRef(look);
  lookRef.current = look;

  useEffect(() => {
    voiceOnRef.current = voiceOn;
  }, [voiceOn]);
  useEffect(() => {
    autoSendRef.current = autoSend;
  }, [autoSend]);
  useEffect(() => {
    callMutedRef.current = callMuted;
  }, [callMuted]);
  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    api<LoungePayload>("/api/chat")
      .then((data) => {
        setMessages(data.messages.filter((message) => !message.card).slice(-12));
        if (data.companion && "id" in data.companion) {
          setCompanion(data.companion);
          companionIdRef.current = data.companion.id;
          const saved = data.language ?? data.companion.language ?? "auto";
          // The microphone hears one language at a time, so "auto" needs a real starting point.
          const start = saved === "auto" && data.companion.nationality === "moroccan" ? "ary" : saved;
          languageRef.current = start;
          setLanguage(start);
          setVoiceOn(data.companion.voiceEnabled !== false);
          voiceOnRef.current = data.companion.voiceEnabled !== false;
          voiceSpeedRef.current = data.companion.voiceSpeed || 1;
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    historyRef.current?.scrollTo({ top: historyRef.current.scrollHeight });
  }, [messages, busy]);

  useEffect(() => {
    if (!inCall) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [inCall]);

  useEffect(() => {
    const video = pipRef.current;
    const stream = callStreamRef.current;
    if (!video || !stream || !cameraOn) return;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    const play = () => {
      void video.play().catch(() => undefined);
    };
    video.onloadedmetadata = play;
    play();
  }, [cameraOn, inCall]);

  useEffect(() => {
    const video = avatarVideoRef.current;
    if (!video || !avatarStream) return;
    video.srcObject = avatarStream;
    void video.play().catch(() => undefined);
  }, [avatarStream]);

  useEffect(() => {
    return () => {
      hangUpInternal();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseLanguage(next: LanguageId) {
    languageRef.current = next;
    setLanguage(next);
    void api("/api/chat", {
      method: "PATCH",
      body: JSON.stringify({ language: next, companionId: companionIdRef.current }),
    }).catch(() => undefined);
    if (liveRef.current) {
      // Her voice is set for one language per call, so reopen the line in the new one.
      closeLive();
      void beginTalking();
      return;
    }
    if (callActiveRef.current && !callMutedRef.current && !speakingRef.current && !busyRef.current) {
      stopListening();
      transcriptRef.current = "";
      setInterim("");
      scheduleCallRestart(300);
    }
  }

  function stopListening() {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (callRestartTimerRef.current) {
      window.clearTimeout(callRestartTimerRef.current);
      callRestartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Recognition may already be idle.
    }
    recognitionRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Recorder may already be stopped.
      }
    }
    recorderRef.current = null;
    stopStream(micStreamRef.current);
    micStreamRef.current = null;
    releaseAudioTracks(callStreamRef.current);
    listenModeRef.current = "idle";
    setListening(false);
  }

  function stopSpeech() {
    speakGenRef.current += 1;
    stopLoungePlayback();
    setSpeechEnergy(0);
    speakingRef.current = false;
    setSpeaking(false);
  }

  async function speakReply(text: string): Promise<void> {
    const line = text.trim();
    if (!line || !voiceOnRef.current) return;
    stopSpeech();
    const gen = speakGenRef.current;
    speakingRef.current = true;
    setSpeaking(true);
    const finished = new Promise<void>((resolve) => {
      const maxMs = Math.min(24000, 2200 + line.length * 75);
      const timeout = window.setTimeout(() => {
        if (speakGenRef.current === gen) stopSpeech();
      }, maxMs);
      const watch = window.setInterval(() => {
        if (speakGenRef.current !== gen) {
          window.clearInterval(watch);
          window.clearTimeout(timeout);
          resolve();
        }
      }, 80);
      const done = () => {
        window.clearInterval(watch);
        window.clearTimeout(timeout);
        if (speakGenRef.current === gen) {
          speakingRef.current = false;
          setSpeaking(false);
          setSpeechEnergy(0);
        }
        resolve();
      };
      void (async () => {
        try {
          const fetched = await fetchNeuralSpeech({
            text: line,
            language: languageRef.current,
            look: lookRef.current,
          });
          if (speakGenRef.current !== gen) {
            resolve();
            return;
          }
          if (fetched.ok) {
            const played = await playLoungeBytes({
              bytes: fetched.bytes,
              contentType: fetched.contentType,
              rate: voiceSpeedRef.current,
              isCurrent: () => speakGenRef.current === gen,
              onStart: () => {
                if (speakGenRef.current === gen) {
                  speakingRef.current = true;
                  setSpeaking(true);
                }
              },
              onEnd: done,
            });
            if (played) return;
          }
        } catch {
          // Fall through to the browser voice.
        }
        if (speakGenRef.current !== gen) {
          resolve();
          return;
        }
        await whenVoicesReady();
        if (speakGenRef.current !== gen) {
          resolve();
          return;
        }
        let cadence = 0;
        const tick = window.setInterval(() => {
          cadence = 0.25 + Math.abs(Math.sin(performance.now() / 90)) * 0.55;
          setSpeechEnergy(cadence);
        }, 50);
        const utterance = speakWithBrowser({
          text: line,
          language: languageRef.current,
          onStart: () => {
            if (speakGenRef.current === gen) {
              speakingRef.current = true;
              setSpeaking(true);
            }
          },
          onEnd: () => {
            window.clearInterval(tick);
            done();
          },
        });
        if (!utterance) {
          window.clearInterval(tick);
          done();
        }
      })();
    });
    await finished;
  }

  async function fallbackReply(content: string, onPartial: (text: string) => void, alreadySaved: boolean): Promise<string> {
    if (!alreadySaved) {
      try {
        const fallback = await api<{ soraya: ChatMessage }>("/api/chat", {
          method: "POST",
          body: JSON.stringify({
            content,
            companionId: companionIdRef.current || undefined,
            language: languageRef.current,
          }),
        });
        const text = fallback.soraya?.content?.trim();
        if (text) {
          await revealWords(text, onPartial);
          return text;
        }
      } catch (err) {
        if (err instanceof Error && err.message === CHAT_LIMIT_MESSAGE) {
          await revealWords(CHAT_LIMIT_MESSAGE, onPartial);
          return CHAT_LIMIT_MESSAGE;
        }
        setError(err instanceof Error ? err.message : "The live reply paused. Showing a local answer.");
      }
    }
    const local = "I'm right here. Say that again and I'll stay with you.";
    await revealWords(local, onPartial);
    return local;
  }

  async function streamReply(content: string, onPartial: (text: string) => void): Promise<string> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 16000);
    let sawMember = false;
    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          content,
          companionId: companionIdRef.current || undefined,
          language: languageRef.current,
        }),
        signal: controller.signal,
      });
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !response.body || !type.includes("text/event-stream")) {
        return fallbackReply(content, onPartial, false);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamed = "";
      let finalText = "";
      let streamError = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer = normalizeSseBuffer(buffer + decoder.decode(value, { stream: true }));
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";
        for (const chunk of chunks) {
          const event = chunk.match(/^event:\s*(.+)$/m)?.[1]?.trim() ?? "message";
          const dataLine = chunk.match(/^data:\s*(.+)$/m)?.[1];
          if (!dataLine) continue;
          try {
            const data = JSON.parse(dataLine) as { text?: string; content?: string; error?: string };
            if (event === "member") sawMember = true;
            if (event === "token" && data.text) {
              streamed += data.text;
              onPartial(streamed);
            } else if (event === "done" && data.content) {
              finalText = data.content;
            } else if (event === "error") {
              streamError = data.error || "Message did not send";
            }
          } catch {
            // A split or malformed event should not drop the rest of the reply.
          }
        }
      }
      const reply = (finalText || streamed).trim();
      if (reply) {
        if (reply !== streamed) onPartial(reply);
        return reply;
      }
      if (streamError) setError(streamError);
      return fallbackReply(content, onPartial, sawMember);
    } catch {
      return fallbackReply(content, onPartial, sawMember);
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function sendMessage(raw: string, fromCall = false) {
    const content = raw.trim();
    if (!content || busyRef.current) return;
    unlockLoungeAudio();
    primeBrowserSpeech();
    chatMicActiveRef.current = false;
    stopListening();
    setBusy(true);
    busyRef.current = true;
    setError("");
    setDraft("");
    setInterim("");
    const member: ChatMessage = {
      id: `local-${Date.now()}`,
      sender: "member",
      content,
      vibe: companion?.vibe ?? "warm",
      createdAt: new Date().toISOString(),
    };
    const pendingId = `stream-${Date.now()}`;
    setMessages((prev) => [...prev, member, { id: pendingId, sender: "soraya", content: "", vibe: member.vibe, createdAt: member.createdAt }]);
    if (fromCall) {
      setCallStatus("thinking");
      setCallCaption("…");
    }
    try {
      const reply = await streamReply(content, (text) => {
        setMessages((prev) => prev.map((message) => (message.id === pendingId ? { ...message, content: text } : message)));
        if (fromCall) setCallCaption(text);
      });
      setMessages((prev) => prev.map((message) => (message.id === pendingId ? { ...message, content: reply } : message)));
      setBusy(false);
      busyRef.current = false;
      if (fromCall) setCallStatus("speaking");
      const spoken = speakReply(reply);
      if (fromCall) await spoken;
      else void spoken;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Message did not send");
      const local = "I'm right here. Say that again and I'll stay with you.";
      setMessages((prev) => prev.map((message) => (message.id === pendingId ? { ...message, content: local } : message)));
      setBusy(false);
      busyRef.current = false;
      if (fromCall) await speakReply(local);
      else void speakReply(local);
    } finally {
      setBusy(false);
      busyRef.current = false;
    }
  }

  async function startRecorder(stream: MediaStream, mode: "chat" | "call") {
    const audioStream = new MediaStream(stream.getAudioTracks());
    const mime = recorderMime();
    const recorder = mime ? new MediaRecorder(audioStream, { mimeType: mime }) : new MediaRecorder(audioStream);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
      stopStream(micStreamRef.current);
      micStreamRef.current = null;
      releaseAudioTracks(stream);
      void (async () => {
        try {
          const text = await transcribeRecording(blob);
          transcriptRef.current = text;
          setInterim(text);
          setDraft(text);
          if (mode === "call" && callActiveRef.current) await finishCallTurn(text);
          else if (autoSendRef.current) await sendMessage(text);
        } catch (err) {
          const message = err instanceof Error ? err.message : "";
          setMicNote(
            message.includes("OpenAI")
              ? "I could not turn that recording into text. Tap Mic to try again, or type your message."
              : message || "Could not transcribe that recording",
          );
        }
      })();
    };
    recorderRef.current = recorder;
    recorder.start();
    listenModeRef.current = mode;
    setListening(true);
  }

  function armSilenceSend(mode: "chat" | "call", recognition: SpeechRecognitionLike) {
    if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = window.setTimeout(() => {
      const text = transcriptRef.current.trim();
      if (!text) return;
      if (mode === "chat" && !autoSendRef.current) {
        setDraft(text);
        try {
          recognition.stop();
        } catch {
          // Recognition may already have ended.
        }
        return;
      }
      try {
        recognition.stop();
      } catch {
        // Recognition may already have ended.
      }
    }, mode === "call" ? 1100 : 1600);
  }

  function scheduleCallRestart(delayMs = 300) {
    if (callRestartTimerRef.current) window.clearTimeout(callRestartTimerRef.current);
    callRestartTimerRef.current = window.setTimeout(() => {
      callRestartTimerRef.current = null;
      if (callActiveRef.current && !callMutedRef.current && !speakingRef.current && !busyRef.current) {
        void startCallListening();
      }
    }, delayMs);
  }

  async function finishCallTurn(transcript: string) {
    const loop = callLoopRef.current;
    if (!callActiveRef.current || loop !== callLoopRef.current) return;
    if (callUtteranceSentRef.current) return;
    callUtteranceSentRef.current = true;
    stopListening();
    await sendMessage(transcript, true);
    if (!callActiveRef.current || loop !== callLoopRef.current) return;
    if (callMutedRef.current) {
      setCallStatus("");
      return;
    }
    setCallStatus("listening");
    scheduleCallRestart(300);
  }

  function startRecognition(mode: "chat" | "call") {
    const Ctor = speechRecognitionCtor();
    if (!Ctor) return false;
    releaseAudioTracks(callStreamRef.current);
    releaseAudioTracks(micStreamRef.current);
    const recognition = new Ctor();
    recognition.lang = recognitionLang(languageRef.current);
    recognition.continuous = mode !== "call";
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let transcript = "";
      let heardFinal = false;
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        transcript += result?.[0]?.transcript ?? "";
        if (result?.isFinal) heardFinal = true;
      }
      const clean = transcript.replace(/\s+/g, " ").trim();
      if (!clean) return;
      transcriptRef.current = clean;
      setInterim(clean);
      if (mode === "chat") setDraft(clean);
      if (mode === "call") {
        setCallCaption(`Hearing you: ${clean}`);
        setMicNote("");
      }
      if (mode === "call" && heardFinal) {
        void finishCallTurn(clean);
        return;
      }
      armSilenceSend(mode, recognition);
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      const message = micErrorMessage({ error: event.error });
      setMicNote(message);
      if (mode === "call") setCallCaption(message);
      if (event.error === "not-allowed" || event.error === "service-not-allowed" || event.error === "network") {
        stopListening();
        return;
      }
      const failedMode = mode;
      recognitionRef.current = null;
      ignoreRecognitionEndRef.current = true;
      void beginRecorderFallback(failedMode);
    };
    recognition.onend = () => {
      if (ignoreRecognitionEndRef.current) {
        ignoreRecognitionEndRef.current = false;
        return;
      }
      const finishedMode = listenModeRef.current;
      const transcript = transcriptRef.current.trim();
      recognitionRef.current = null;
      if (finishedMode === "chat") {
        if (transcript && autoSendRef.current) {
          chatMicActiveRef.current = false;
          setListening(false);
          listenModeRef.current = "idle";
          void sendMessage(transcript);
          return;
        }
        if (transcript) {
          chatMicActiveRef.current = false;
          setListening(false);
          listenModeRef.current = "idle";
          setDraft(transcript);
          return;
        }
        if (chatMicActiveRef.current && chatRestartsRef.current < 4) {
          chatRestartsRef.current += 1;
          listenModeRef.current = "idle";
          window.setTimeout(() => {
            if (chatMicActiveRef.current) startRecognition("chat");
          }, 180);
          return;
        }
        chatMicActiveRef.current = false;
        setListening(false);
        listenModeRef.current = "idle";
        setMicNote("I didn't catch that. Tap Mic and speak again, or type your message.");
        return;
      }
      if (finishedMode === "call" && callActiveRef.current && !callMutedRef.current && !speakingRef.current && !busyRef.current) {
        listenModeRef.current = "idle";
        if (transcript && !callUtteranceSentRef.current) void finishCallTurn(transcript);
        else if (!callUtteranceSentRef.current) scheduleCallRestart(300);
      }
    };
    recognitionRef.current = recognition;
    listenModeRef.current = mode;
    try {
      recognition.start();
      setListening(true);
      if (mode === "call") {
        setCallStatus("listening");
        if (!transcriptRef.current) setCallCaption("Listening…");
      }
      return true;
    } catch (err) {
      recognitionRef.current = null;
      listenModeRef.current = "idle";
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      if (name === "InvalidStateError" && mode === "call") {
        scheduleCallRestart(320);
        return true;
      }
      return false;
    }
  }

  async function beginRecorderFallback(mode: "chat" | "call") {
    if (fallbackLockRef.current) return;
    fallbackLockRef.current = true;
    try {
      const stream = await requestMicrophone();
      micStreamRef.current = stream;
      await startRecorder(stream, mode);
      setMicNote(mode === "chat" ? "Listening… tap Mic again when you finish speaking." : "Listening with the recorder. Speak now.");
      if (mode === "call") {
        window.setTimeout(() => {
          if (recorderRef.current && listenModeRef.current === "call" && recorderRef.current.state !== "inactive") {
            recorderRef.current.stop();
          }
        }, 4200);
      }
    } catch (err) {
      setMicNote(micErrorMessage(err));
      setListening(false);
      listenModeRef.current = "idle";
    } finally {
      fallbackLockRef.current = false;
    }
  }

  async function startChatMic() {
    unlockLoungeAudio();
    primeBrowserSpeech();
    setMicNote("");
    if (listening && listenModeRef.current === "chat") {
      chatMicActiveRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          stopListening();
        }
        return;
      }
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
        setListening(false);
        listenModeRef.current = "idle";
        return;
      }
      stopListening();
      return;
    }
    stopListening();
    transcriptRef.current = "";
    setInterim("");
    chatMicActiveRef.current = true;
    chatRestartsRef.current = 0;
    try {
      const stream = await requestMicrophone();
      stopStream(stream);
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        chatMicActiveRef.current = false;
        setMicNote(micErrorMessage(err));
        return;
      }
    }
    if (startRecognition("chat")) return;
    await beginRecorderFallback("chat");
  }

  async function startCallListening() {
    if (!callActiveRef.current || callMutedRef.current || speakingRef.current || busyRef.current) return;
    stopListening();
    releaseAudioTracks(callStreamRef.current);
    callUtteranceSentRef.current = false;
    transcriptRef.current = "";
    setInterim("");
    setCallCaption("Listening…");
    if (startRecognition("call")) return;
    await beginRecorderFallback("call");
  }

  function tapCallSpeak() {
    unlockLoungeAudio();
    primeBrowserSpeech();
    if (!callActiveRef.current || callMutedRef.current || speakingRef.current || busyRef.current) return;
    const pending = transcriptRef.current.trim();
    if (pending) {
      void finishCallTurn(pending);
      return;
    }
    setMicNote("");
    releaseAudioTracks(callStreamRef.current);
    releaseAudioTracks(micStreamRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Recognition may already be idle.
      }
      recognitionRef.current = null;
    }
    callUtteranceSentRef.current = false;
    if (startRecognition("call")) return;
    void beginRecorderFallback("call");
  }

  async function startCall() {
    unlockLoungeAudio();
    primeBrowserSpeech();
    setError("");
    setMicNote("");
    stopSpeech();
    stopListening();
    try {
      await preflightMicrophone();
    } catch (err) {
      const message = micErrorMessage(err);
      setMicNote(message);
    }
    let stream: MediaStream | null = null;
    try {
      stream = await requestCallCamera();
    } catch {
      stream = null;
    }
    if (stream) releaseAudioTracks(stream);
    callStreamRef.current = stream;
    callActiveRef.current = true;
    callLoopRef.current += 1;
    callUtteranceSentRef.current = false;
    setCameraOn(Boolean(stream && stream.getVideoTracks().length > 0));
    setCallMuted(false);
    callMutedRef.current = false;
    setInCall(true);
    await beginTalking();
  }

  function stopVideo() {
    avatarRunRef.current += 1;
    liveRef.current?.setOutlet(null);
    const video = avatarRef.current;
    avatarRef.current = null;
    setAvatarStream(null);
    setVideoState("off");
    video?.close();
  }

  async function toggleVideo() {
    if (videoState !== "off") {
      stopVideo();
      return;
    }
    const run = (avatarRunRef.current += 1);
    const current = () => run === avatarRunRef.current && Boolean(liveRef.current);
    setVideoState("starting");
    setMicNote("Her video is starting. The first time takes a little longer.");
    try {
      const pass = await api<AvatarPass>("/api/live/video", {
        method: "POST",
        body: JSON.stringify({ companionId: companionIdRef.current || undefined }),
      });
      if (!current()) {
        // Hung up while it was starting: stop the meter.
        void api("/api/live/video", { method: "DELETE", body: JSON.stringify({ sessionId: pass.sessionId }) }).catch(() => undefined);
        return;
      }
      const video = await openAvatarVideo(pass, {
        onStream: (stream) => {
          if (!stream || current()) setAvatarStream(stream);
        },
        onSpeaking: (value) => {
          if (!current()) return;
          speakingRef.current = value;
          setSpeaking(value);
          setCallStatus(value ? "speaking" : "listening");
        },
        onEnd: (reason) => {
          if (!current()) return;
          stopVideo();
          setMicNote(reason === "time" ? "Video time is up. She's still on the line." : `${reason}. She's still on the line.`);
        },
      });
      if (!current()) {
        video.close();
        return;
      }
      avatarRef.current = video;
      liveRef.current?.setOutlet(video);
      setVideoState("on");
      setMicNote("");
    } catch (err) {
      if (run !== avatarRunRef.current) return;
      stopVideo();
      setMicNote(err instanceof Error ? err.message : "Her video could not start");
    }
  }

  function closeLive() {
    if (avatarRunRef.current) stopVideo();
    const call = liveRef.current;
    liveRef.current = null;
    setLive(false);
    call?.close();
  }

  async function beginTalking() {
    const loop = (callLoopRef.current += 1);
    const current = () => callActiveRef.current && loop === callLoopRef.current;
    setCallStatus("");
    setCallCaption("Connecting…");
    if (await startLive(current)) return;
    if (!current()) return;
    setCallStatus("listening");
    setCallCaption("Listening…");
    scheduleCallRestart(180);
  }

  /** The live line: she hears and answers directly. False means use the turn-by-turn call instead. */
  async function startLive(current: () => boolean): Promise<boolean> {
    try {
      const pass = await api<{ token: string; model: string; video?: boolean }>("/api/live/start", {
        method: "POST",
        body: JSON.stringify({ companionId: companionIdRef.current || undefined, language: languageRef.current }),
      });
      if (!current()) return false;
      const call = await openLiveCall(pass, {
        onSpeaking: (value) => {
          if (!current()) return;
          speakingRef.current = value;
          setSpeaking(value);
          setCallStatus(value ? "speaking" : "listening");
        },
        onHeard: (text) => {
          if (!current()) return;
          setInterim(text);
          // The call goes on, and the real help stays on screen.
          const help = safetyReply({ message: text, companionName, language: languageRef.current });
          if (help) setMicNote(help);
        },
        onSaid: (text) => {
          if (!current()) return;
          setInterim("");
          setCallCaption(text);
        },
        onTurn: (turn) => {
          setInterim("");
          const createdAt = new Date().toISOString();
          const lines = (["member", "soraya"] as const)
            .filter((sender) => turn[sender])
            .map((sender) => ({ id: `live-${sender}-${createdAt}-${Math.random()}`, sender, content: turn[sender], vibe: companion?.vibe ?? "warm", createdAt }));
          setMessages((prev) => [...prev, ...lines]);
          void api("/api/live/save", {
            method: "POST",
            body: JSON.stringify({ ...turn, companionId: companionIdRef.current || undefined }),
          }).catch(() => undefined);
        },
        onEnd: () => {
          if (!current()) return;
          hangUpInternal();
          setMicNote("The live call ended. Tap Call to talk again.");
        },
      });
      if (!current()) {
        call.close();
        return false;
      }
      liveRef.current = call;
      setLive(true);
      setVideoReady(Boolean(pass.video));
      call.setMuted(callMutedRef.current);
      setCallStatus("listening");
      setCallCaption("Listening…");
      return true;
    } catch (err) {
      // Only the owner is told why; everyone else simply gets the ordinary call.
      const reason = err instanceof Error ? err.message : "";
      if (reason.startsWith("Live voice failed") || reason.startsWith("The live line")) setMicNote(reason);
      return false;
    }
  }

  function hangUpInternal() {
    callActiveRef.current = false;
    callLoopRef.current += 1;
    closeLive();
    stopListening();
    stopSpeech();
    stopStream(callStreamRef.current);
    callStreamRef.current = null;
    if (pipRef.current) pipRef.current.srcObject = null;
    setInCall(false);
    setCameraOn(false);
    setCallStatus("");
    setCallCaption("");
    setListening(false);
  }

  async function toggleCamera() {
    const stream = callStreamRef.current;
    if (cameraOn && stream) {
      stream.getVideoTracks().forEach((track) => {
        track.stop();
        stream.removeTrack(track);
      });
      setCameraOn(false);
      if (pipRef.current) pipRef.current.srcObject = null;
      return;
    }
    try {
      const next = await requestCallCamera();
      releaseAudioTracks(next);
      if (stream) {
        const track = next.getVideoTracks()[0];
        if (track) stream.addTrack(track);
        setCameraOn(Boolean(track));
      } else {
        callStreamRef.current = next;
        setCameraOn(next.getVideoTracks().length > 0);
      }
    } catch {
      setCameraOn(false);
      setMicNote("Camera is off. The call continues with the microphone.");
    }
  }

  function toggleCallMute() {
    const next = !callMutedRef.current;
    callMutedRef.current = next;
    setCallMuted(next);
    if (liveRef.current) {
      liveRef.current.setMuted(next);
      setCallCaption(next ? "Mic muted" : "Listening…");
      return;
    }
    if (next) {
      stopListening();
      setCallStatus("");
      setCallCaption("Mic muted");
      return;
    }
    if (!speakingRef.current && !busyRef.current) scheduleCallRestart(300);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    unlockLoungeAudio();
    primeBrowserSpeech();
    void sendMessage(draft);
  }

  const spoken = language === "auto" || SPOKEN.some((item) => item.id === language)
    ? SPOKEN
    : [{ id: language, label: languageById(language)?.native ?? language }, ...SPOKEN];
  const languagePicker = (
    <div className="parlor-langs" role="group" aria-label="Language you speak">
      {spoken.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`chip ${language === item.id ? "active" : ""}`}
          aria-pressed={language === item.id}
          onClick={() => chooseLanguage(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <section className="card parlor-live" aria-label="Parlor live chat">
        <div className="parlor-live-head">
          <div className="parlor-live-who">
            <Avatar size={52} look={look} alt={companionName} />
            <div>
              <p className="gold parlor-live-kicker">LIVE CHAT</p>
              <h2 className="serif parlor-live-name">{companionName}</h2>
            </div>
          </div>
          <div className="parlor-live-actions">
            <button
              type="button"
              className={`chip ${voiceOn ? "active" : ""}`}
              onClick={() => {
                unlockLoungeAudio();
                setVoiceOn((value) => {
                  const next = !value;
                  if (!next) stopSpeech();
                  return next;
                });
              }}
            >
              {voiceOn ? "Voice On" : "Muted"}
            </button>
            <button
              type="button"
              className="btn btn-gold parlor-call-btn"
              onPointerDown={() => {
                unlockLoungeAudio();
                primeBrowserSpeech();
              }}
              onClick={() => void startCall()}
            >
              Call
            </button>
          </div>
        </div>

        {languagePicker}

        <div className="parlor-live-status" aria-live="polite">
          {listening && <span className="parlor-listen-pill">Listening… {interim}</span>}
          {speaking && <span className="parlor-speak-pill">Speaking…</span>}
          {!listening && !speaking && <span className="muted">Talk or type. She answers in her own voice.</span>}
        </div>

        <div className="parlor-live-log" ref={historyRef}>
          {messages.length === 0 && <p className="muted">The parlor is quiet. Say hello.</p>}
          {messages.map((message) => (
            <div key={message.id} className={`parlor-bubble ${message.sender}`}>
              <span>{message.sender === "member" ? "You" : companionName}</span>
              <p>{message.content || (busy ? "…" : "")}</p>
            </div>
          ))}
        </div>

        <form className="parlor-composer" onSubmit={onSubmit}>
          <textarea
            className="field"
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Message ${companionName}`}
            aria-label={`Message ${companionName}`}
          />
          <div className="parlor-composer-actions">
            <button
              type="button"
              className={`parlor-mic ${listening ? "listening" : ""}`}
              onPointerDown={() => {
                unlockLoungeAudio();
                primeBrowserSpeech();
              }}
              onClick={() => void startChatMic()}
              aria-pressed={listening}
              aria-label={listening ? "Stop listening" : "Start microphone"}
            >
              {listening ? "Stop" : "Mic"}
            </button>
            <button
              className="btn btn-gold"
              type="submit"
              disabled={busy || !draft.trim()}
              onPointerDown={() => {
                unlockLoungeAudio();
                primeBrowserSpeech();
              }}
            >
              Send
            </button>
          </div>
        </form>
        <label className="parlor-autosend">
          <input type="checkbox" checked={autoSend} onChange={(event) => setAutoSend(event.target.checked)} />
          Auto-send after I speak
        </label>
        {micNote && <p className="parlor-mic-note" role="status">{micNote}</p>}
        {error && <p className="parlor-mic-note" role="alert">{error}</p>}
      </section>

      {inCall && createPortal(
        <div className="parlor-call" role="dialog" aria-modal="true" aria-label={`${companionName} video call`}>
          <div className="parlor-call-stage">
            <AnimatedCompanion
              look={look}
              speaking={speaking}
              getAmplitude={readSpeechAmplitude}
              alt={`${companionName} on a live call`}
            />
            {avatarStream && <video ref={avatarVideoRef} className="parlor-avatar-video" autoPlay playsInline />}
            <div className="parlor-call-top">
              <span className="parlor-speak-pill">{callStatus === "speaking" || speaking ? "Speaking…" : callStatus === "thinking" ? "Thinking…" : callMuted ? "Mic muted" : "Listening…"}</span>
              <strong className="serif">{companionName}</strong>
              <span className="parlor-ai-tag">AI character</span>
              {languagePicker}
            </div>
            {cameraOn ? (
              <video
                ref={pipRef}
                className="parlor-pip"
                autoPlay
                playsInline
                muted
                onLoadedMetadata={(event) => {
                  void event.currentTarget.play().catch(() => undefined);
                }}
              />
            ) : (
              <div className="parlor-camera-off">Camera Off</div>
            )}
            <div className="parlor-call-caption" aria-live="polite">
              {interim ? `Hearing you: ${interim}` : callCaption || (callStatus === "listening" ? "Listening…" : "")}
            </div>
            {micNote && <p className="parlor-call-note" role="status">{micNote}</p>}
          </div>
          <div className="parlor-call-bar">
            {!live && <button
              type="button"
              className="call-btn speak"
              onPointerDown={() => {
                unlockLoungeAudio();
                primeBrowserSpeech();
              }}
              onClick={() => void tapCallSpeak()}
            >
              {interim ? "Tap to Send" : "Tap to Speak"}
            </button>}
            <button type="button" className="call-btn" onClick={toggleCallMute}>
              {callMuted ? "Unmute" : "Mute"}
            </button>
            <button type="button" className="call-btn" onClick={() => void toggleCamera()}>
              {cameraOn ? "Camera On" : "Camera Off"}
            </button>
            {live && videoReady && (
              <button type="button" className="call-btn" onClick={() => void toggleVideo()}>
                {videoState === "on" ? "Stop Her Video" : videoState === "starting" ? "Starting…" : "See Her Live"}
              </button>
            )}
            <button type="button" className="call-btn end" onClick={hangUpInternal}>
              Hang Up
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
