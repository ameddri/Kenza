import {
  micErrorMessage,
  recorderMime,
  requestMicrophone,
  speechRecognitionCtor,
  stopStream,
  transcribeRecording,
  type SpeechRecognitionLike,
} from "./parlor-speech";

export type TurnResult = {
  text: string;
  /** Something went wrong but the next turn may work. */
  error?: string;
  /** Mic permission is blocked: stop the loop and tell the member. */
  fatal?: boolean;
};

export type Turn = {
  done: Promise<TurnResult>;
  /** Finish now and keep whatever was heard. */
  stop: () => void;
  /** Finish now and throw away whatever was heard. */
  cancel: () => void;
};

/**
 * Listens for exactly one spoken turn, then lets go of the microphone.
 *
 * Android Chrome can't share the mic between getUserMedia and SpeechRecognition and
 * gets stuck with long continuous sessions, so each turn is a short, non-continuous
 * recognition session that ends on a final result or a pause. If recognition errors,
 * it falls back to a short MediaRecorder clip sent to /api/transcribe. Nothing is
 * listening while the companion speaks, which also keeps her voice out of the mic.
 */
export function listenOneTurn(options: {
  lang: string;
  onInterim?: (text: string) => void;
  onListening?: (mode: "recognition" | "recorder") => void;
  /** Pause after speech before the turn ends (default 1100 ms). */
  silenceMs?: number;
  /** Hard cap for one turn (default 15 s). */
  maxMs?: number;
  /** Recorder fallback clip length (default 4.5 s). */
  recorderMs?: number;
}): Turn {
  const silenceMs = options.silenceMs ?? 1100;
  const maxMs = options.maxMs ?? 15000;
  const recorderMs = options.recorderMs ?? 4500;

  let settled = false;
  let cancelled = false;
  let transcript = "";
  let recognition: SpeechRecognitionLike | null = null;
  let recorder: MediaRecorder | null = null;
  let recorderStream: MediaStream | null = null;
  let silenceTimer: number | null = null;
  let capTimer: number | null = null;
  let recorderTimer: number | null = null;
  let resolveTurn: (result: TurnResult) => void = () => undefined;

  const done = new Promise<TurnResult>((resolve) => {
    resolveTurn = resolve;
  });

  function clearTimers() {
    if (silenceTimer) window.clearTimeout(silenceTimer);
    if (capTimer) window.clearTimeout(capTimer);
    if (recorderTimer) window.clearTimeout(recorderTimer);
    silenceTimer = capTimer = recorderTimer = null;
  }

  function finish(result: TurnResult) {
    if (settled) return;
    settled = true;
    clearTimers();
    stopStream(recorderStream);
    recorderStream = null;
    resolveTurn(cancelled ? { text: "" } : result);
  }

  async function startRecorder() {
    if (settled) return;
    if (typeof MediaRecorder === "undefined") {
      finish({ text: "", error: "Voice listening is not available in this browser. You can still type." });
      return;
    }
    try {
      const stream = await requestMicrophone();
      if (settled) {
        stopStream(stream);
        return;
      }
      recorderStream = stream;
      const mime = recorderMime();
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      rec.onstop = () => {
        stopStream(recorderStream);
        recorderStream = null;
        if (cancelled) {
          finish({ text: "" });
          return;
        }
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        if (blob.size < 800) {
          finish({ text: "" });
          return;
        }
        transcribeRecording(blob)
          .then((text) => {
            options.onInterim?.(text);
            finish({ text });
          })
          .catch((err) => finish({ text: "", error: err instanceof Error ? err.message : "Could not hear that clip" }));
      };
      recorder = rec;
      rec.start();
      options.onListening?.("recorder");
      recorderTimer = window.setTimeout(() => {
        if (rec.state !== "inactive") rec.stop();
      }, recorderMs);
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      finish({
        text: "",
        error: micErrorMessage(err),
        fatal: name === "NotAllowedError" || name === "SecurityError",
      });
    }
  }

  function startRecognition(retried = false): boolean {
    const Ctor = speechRecognitionCtor();
    if (!Ctor) return false;
    const rec = new Ctor();
    rec.lang = options.lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let heard = "";
      let final = false;
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        heard += result?.[0]?.transcript ?? "";
        if (result?.isFinal) final = true;
      }
      const clean = heard.replace(/\s+/g, " ").trim();
      if (!clean) return;
      transcript = clean;
      options.onInterim?.(clean);
      if (final) {
        try {
          rec.stop();
        } catch {
          // Already stopping.
        }
        return;
      }
      if (silenceTimer) window.clearTimeout(silenceTimer);
      silenceTimer = window.setTimeout(() => {
        try {
          rec.stop();
        } catch {
          // Already stopping.
        }
      }, silenceMs);
    };
    rec.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        recognition = null;
        finish({ text: "", error: micErrorMessage({ error: event.error }), fatal: true });
        return;
      }
      // audio-capture, network and friends: try the recorder for this turn.
      recognition = null;
      rec.onend = null;
      void startRecorder();
    };
    rec.onend = () => {
      recognition = null;
      finish({ text: transcript });
    };
    try {
      rec.start();
      recognition = rec;
      options.onListening?.("recognition");
      return true;
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
      if (name === "InvalidStateError" && !retried) {
        // The previous session hasn't fully released yet; give it a beat.
        window.setTimeout(() => {
          if (!settled && !startRecognition(true)) void startRecorder();
        }, 320);
        return true;
      }
      return false;
    }
  }

  capTimer = window.setTimeout(() => stop(), maxMs);
  if (!startRecognition()) void startRecorder();

  function stop() {
    if (settled) return;
    if (recognition) {
      try {
        recognition.stop();
        return;
      } catch {
        // Fall through.
      }
    }
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
      return;
    }
    finish({ text: transcript });
  }

  function cancel() {
    cancelled = true;
    if (recognition) {
      try {
        recognition.onend = null;
        recognition.stop();
      } catch {
        // Already idle.
      }
      recognition = null;
    }
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    finish({ text: "" });
  }

  return { done, stop, cancel };
}
