import type { VoiceOutlet } from "./avatar-video";
import { getLoungeAudioContext, loungeOutput, resumeLoungeAudio } from "./lounge-voice";

const SOCKET =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained";
const MIC_RATE = 16000;
const VOICE_RATE = 24000;
const KEEPALIVE_MS = 45_000;

// Runs off the main thread: turns the phone's sound into the 16 kHz pieces Google expects.
const MIC_WORKLET = `
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.step = sampleRate / ${MIC_RATE}; this.need = this.step; this.sum = 0; this.n = 0; this.out = new Int16Array(640); this.at = 0; }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    for (let i = 0; i < channel.length; i++) {
      this.sum += channel[i]; this.n++; this.need--;
      if (this.need <= 0) {
        const v = Math.max(-1, Math.min(1, this.sum / this.n));
        this.out[this.at++] = v * 32767;
        this.sum = 0; this.n = 0; this.need += this.step;
        if (this.at === this.out.length) { this.port.postMessage(this.out.slice(0)); this.at = 0; }
      }
    }
    return true;
  }
}
registerProcessor("kenza-mic", Mic);`;

export type LiveEvents = {
  onSpeaking: (speaking: boolean) => void;
  onHeard: (text: string) => void;
  onSaid: (text: string) => void;
  onTurn: (turn: { member: string; soraya: string }) => void;
  onEnd: (reason: string) => void;
};

export type LiveCall = {
  setMuted: (muted: boolean) => void;
  /** Send her voice through the live video instead of the speaker, from her next sentence on. */
  setOutlet: (outlet: VoiceOutlet | null) => void;
  close: () => void;
};

export function toBase64(samples: Int16Array): string {
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
}

export function fromBase64(data: string): Float32Array<ArrayBuffer> {
  const text = atob(data);
  const count = text.length >> 1;
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const value = text.charCodeAt(i * 2) | (text.charCodeAt(i * 2 + 1) << 8);
    out[i] = (value >= 0x8000 ? value - 0x10000 : value) / 0x8000;
  }
  return out;
}

// A page can only register the microphone code once, so later calls reuse it.
const micReady = new WeakMap<AudioContext, Promise<void>>();

function loadMic(context: AudioContext): Promise<void> {
  const known = micReady.get(context);
  if (known) return known;
  const url = URL.createObjectURL(new Blob([MIC_WORKLET], { type: "text/javascript" }));
  const loading = context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
  loading.catch(() => micReady.delete(context));
  micReady.set(context, loading);
  return loading;
}

export async function openLiveCall(pass: { token: string; model: string }, events: LiveEvents): Promise<LiveCall> {
  const context = getLoungeAudioContext();
  if (!context?.audioWorklet || !(await resumeLoungeAudio())) throw new Error("This browser can't run a live call");
  const mic = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

  let closed = false;
  let ready = false;
  let muted = false;
  let heard = "";
  let said = "";
  let playAt = 0;
  let outlet: VoiceOutlet | null = null;
  let turnOutlet: VoiceOutlet | null = null;
  let turnOpen = false;
  const playing = new Set<AudioBufferSourceNode>();
  let source: MediaStreamAudioSourceNode | null = null;
  let worklet: AudioWorkletNode | null = null;
  let keepalive = 0;

  const socket = new WebSocket(`${SOCKET}?access_token=${encodeURIComponent(pass.token)}`);
  const send = (message: unknown) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const sendAudio = (samples: Int16Array) =>
    send({ realtimeInput: { audio: { data: toBase64(samples), mimeType: `audio/pcm;rate=${MIC_RATE}` } } });

  function hush() {
    for (const node of playing) {
      node.onended = null;
      try {
        node.stop();
      } catch {
        // Already finished.
      }
    }
    playing.clear();
    playAt = 0;
    events.onSpeaking(false);
  }

  function play(data: string) {
    const samples = fromBase64(data);
    if (!samples.length || !context) return;
    const buffer = context.createBuffer(1, samples.length, VOICE_RATE);
    buffer.copyToChannel(samples, 0);
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(loungeOutput(context));
    // A small head start on the first piece hides network jitter.
    playAt = Math.max(playAt, context.currentTime + (playing.size ? 0 : 0.08));
    node.start(playAt);
    playAt += buffer.duration;
    if (!playing.size) events.onSpeaking(true);
    playing.add(node);
    node.onended = () => {
      playing.delete(node);
      if (!playing.size) events.onSpeaking(false);
    };
  }

  function voice(data: string) {
    // One turn stays on one path, so switching never cuts a sentence in half.
    if (!turnOpen) {
      turnOpen = true;
      turnOutlet = outlet;
    }
    if (turnOutlet?.alive) turnOutlet.push(data);
    else play(data);
  }

  function endVoice() {
    if (turnOpen && turnOutlet?.alive) turnOutlet.endTurn();
    turnOpen = false;
  }

  function finishTurn() {
    const turn = { member: heard.trim(), soraya: said.trim() };
    heard = "";
    said = "";
    if (turn.member || turn.soraya) events.onTurn(turn);
  }

  function close() {
    if (closed) return;
    closed = true;
    window.clearInterval(keepalive);
    finishTurn();
    hush();
    worklet?.port.close();
    worklet?.disconnect();
    source?.disconnect();
    mic.getTracks().forEach((track) => track.stop());
    socket.close(1000);
  }

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("The live line took too long to open")), 10_000);
      const fail = (reason: string) => {
        window.clearTimeout(timer);
        reject(new Error(reason));
      };
      socket.onopen = () => send({ setup: { model: pass.model } });
      socket.onerror = () => {
        if (!ready) fail("The live line could not open");
      };
      socket.onclose = (event) => {
        if (closed) return;
        if (!ready) return fail(event.reason || `The live line closed (${event.code})`);
        close();
        events.onEnd(event.reason);
      };
      // Handled one at a time, so pieces of her voice can't play out of order.
      let queue = Promise.resolve();
      socket.onmessage = (event) => {
        queue = queue.then(async () => {
          const raw = typeof event.data === "string" ? event.data : await (event.data as Blob).text();
          if (closed) return;
          const message = JSON.parse(raw) as {
            setupComplete?: unknown;
            serverContent?: {
              interrupted?: boolean;
              generationComplete?: boolean;
              turnComplete?: boolean;
              inputTranscription?: { text?: string };
              outputTranscription?: { text?: string };
              modelTurn?: { parts?: { inlineData?: { data?: string }; thought?: boolean }[] };
            };
          };
          if (message.setupComplete) {
            ready = true;
            window.clearTimeout(timer);
            resolve();
          }
          const content = message.serverContent;
          if (!content) return;
          if (content.inputTranscription?.text) {
            // New words from the member after she answered start a new exchange.
            if (said) finishTurn();
            heard += content.inputTranscription.text;
            events.onHeard(heard.trim());
          }
          if (content.interrupted) {
            hush();
            if (turnOutlet?.alive) turnOutlet.interrupt();
            turnOpen = false;
          }
          for (const part of content.modelTurn?.parts ?? []) {
            if (part.inlineData?.data && !part.thought) voice(part.inlineData.data);
          }
          if (content.outputTranscription?.text) {
            said += content.outputTranscription.text;
            events.onSaid(said.trim());
          }
          if (content.generationComplete || content.turnComplete) endVoice();
          if (content.turnComplete) finishTurn();
        }).catch(() => undefined);
      };
    });

    await loadMic(context);
    // Hung up, or dropped, while the microphone was getting ready.
    if (closed) throw new Error("The live line closed");
    source = context.createMediaStreamSource(mic);
    worklet = new AudioWorkletNode(context, "kenza-mic", { numberOfOutputs: 0 });
    worklet.port.onmessage = (event) => {
      if (!muted && !closed) sendAudio(event.data as Int16Array);
    };
    source.connect(worklet);
  } catch (err) {
    close();
    throw err;
  }

  // Google hangs up after two silent minutes, so a muted call sends a blink of silence.
  keepalive = window.setInterval(() => {
    if (muted) sendAudio(new Int16Array(640));
  }, KEEPALIVE_MS);
  send({ realtimeInput: { text: "(The call just connected. Greet the member in one short, natural line.)" } });

  return {
    setMuted(next) {
      muted = next;
      mic.getAudioTracks().forEach((track) => {
        track.enabled = !next;
      });
      if (next) send({ realtimeInput: { audioStreamEnd: true } });
    },
    setOutlet(next) {
      outlet = next;
    },
    close,
  };
}
