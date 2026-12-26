// Her live picture. Her voice goes out in small pieces; matching sound and video come back together.
const VOICE_RATE = 24000;
const PIECE_BYTES = (VOICE_RATE / 10) * 2;
const START_MS = 40_000;

export type AvatarPass = { sessionId: string; socket: string; room: string; token: string; minutes: number };

export type VoiceOutlet = {
  readonly alive: boolean;
  push: (pcmBase64: string) => void;
  endTurn: () => void;
  interrupt: () => void;
};

export type AvatarVideo = VoiceOutlet & { close: () => void };

type TrackEvent = { participant?: { local?: boolean } | null; track: MediaStreamTrack };
type Room = {
  on: (event: string, handler: (event: TrackEvent) => void) => unknown;
  join: (options: object) => Promise<unknown>;
  destroy: () => Promise<unknown>;
};

export async function openAvatarVideo(
  pass: AvatarPass,
  events: { onStream: (stream: MediaStream | null) => void; onSpeaking: (speaking: boolean) => void; onEnd: (reason: string) => void },
): Promise<AvatarVideo> {
  let alive = true;
  let ready = false;
  let talking = false;
  let pending = "";
  let room: Room | null = null;
  let stopTimer = 0;
  const socket = new WebSocket(pass.socket);
  const send = (message: object) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const sendAudio = (bytes: string) =>
    send({ command: "audio", audio: btoa(bytes), sampleRate: VOICE_RATE, encoding: "PCM16" });
  const setTalking = (next: boolean) => {
    if (talking === next) return;
    talking = next;
    events.onSpeaking(next);
  };

  function close() {
    if (!alive) return;
    alive = false;
    window.clearTimeout(stopTimer);
    window.removeEventListener("pagehide", close);
    setTalking(false);
    // Billing runs until the session is told to stop, so say it both ways.
    send({ command: "terminate" });
    socket.close();
    void fetch("/api/live/video", {
      method: "DELETE",
      credentials: "same-origin",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: pass.sessionId }),
    }).catch(() => undefined);
    void room?.destroy().catch(() => undefined);
    events.onStream(null);
  }
  const fail = (reason: string) => {
    if (!alive) return;
    close();
    if (ready) events.onEnd(reason);
  };
  window.addEventListener("pagehide", close);

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Her video took too long to start")), START_MS);
      const stream = new MediaStream();
      const drop = (reason: string) => {
        window.clearTimeout(timer);
        reject(new Error(reason));
        fail(reason);
      };
      const check = () => {
        if (!alive || ready || socket.readyState !== WebSocket.OPEN) return;
        if (!stream.getVideoTracks().length || !stream.getAudioTracks().length) return;
        ready = true;
        window.clearTimeout(timer);
        events.onStream(stream);
        resolve();
      };
      socket.onopen = check;
      socket.onclose = () => drop("Her video line closed");
      socket.onmessage = (event) => {
        const message = JSON.parse(String(event.data)) as { command?: string };
        if (message.command === "playback_finished") setTalking(false);
      };
      void (async () => {
        const daily = (await import("@daily-co/daily-js")).default as unknown as { createCallObject: (options: object) => Room };
        if (!alive) return;
        const joined = daily.createCallObject({ audioSource: false, videoSource: false, allowMultipleCallInstances: true });
        room = joined;
        joined.on("track-started", ({ participant, track }) => {
          if (!alive || participant?.local) return;
          for (const old of stream.getTracks()) if (old.kind === track.kind) stream.removeTrack(old);
          stream.addTrack(track);
          check();
        });
        joined.on("participant-left", () => drop("Her video ended"));
        joined.on("error", () => drop("Her video lost the connection"));
        await joined.join({ url: pass.room, token: pass.token });
      })().catch(() => drop("Her video could not connect"));
    });
  } catch (err) {
    close();
    throw err;
  }
  stopTimer = window.setTimeout(() => fail("time"), pass.minutes * 60_000);

  return {
    get alive() {
      return alive;
    },
    push(data) {
      if (!alive) return;
      setTalking(true);
      pending += atob(data);
      while (pending.length >= PIECE_BYTES) {
        sendAudio(pending.slice(0, PIECE_BYTES));
        pending = pending.slice(PIECE_BYTES);
      }
    },
    endTurn() {
      if (pending) sendAudio(pending);
      pending = "";
      send({ command: "audio_end" });
    },
    interrupt() {
      pending = "";
      if (talking) send({ command: "interrupt" });
      setTalking(false);
    },
    close,
  };
}
