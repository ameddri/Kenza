"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ParlorLiveChat } from "@/components/ParlorLiveChat";
import { api } from "@/lib/client";
import { neuralVoiceConfigured, playNeuralSpeech, speakWithBrowser, stopLoungePlayback, unlockLoungeAudio, whenVoicesReady } from "@/lib/lounge-voice";

type Leader = { rank: number; name: string; xp: number; streak: number; inner: boolean; memberNumber: number | null };
type TriviaQ = { id: string; category: string; prompt: string; choices: string[] };
type Wyr = { id: string; left: string; right: string; voted: string | null; splits: { left: number; right: number } };

export default function ParlorPage() {
  const [tab, setTab] = useState<"trivia" | "wyr" | "mystery">("trivia");
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [you, setYou] = useState({ xp: 0, streak: 0 });
  const [hostLine, setHostLine] = useState("Welcome to the parlor. Pick a game. I'll keep score and commentary.");
  const [hostSpeaking, setHostSpeaking] = useState(false);
  const speakGen = useRef(0);

  async function refreshBoard() {
    const data = await api<{ leaders: Leader[]; you: { xp: number; streak: number } }>("/api/games/leaderboard");
    setLeaders(data.leaders);
    setYou(data.you);
  }

  function stopHostVoice() {
    speakGen.current += 1;
    stopLoungePlayback();
    setHostSpeaking(false);
  }

  async function speakHost(text: string) {
    const line = text.trim();
    if (!line) return;
    unlockLoungeAudio();
    stopHostVoice();
    const gen = speakGen.current;
    setHostSpeaking(true);
    try {
      const played = await playNeuralSpeech({
        text: line,
        language: "en",
        isCurrent: () => speakGen.current === gen,
        onStart: () => {
          if (speakGen.current === gen) setHostSpeaking(true);
        },
        onEnd: () => {
          if (speakGen.current === gen) setHostSpeaking(false);
        },
      });
      if (speakGen.current !== gen) return;
      if (played.ok) return;
    } catch {
      if (speakGen.current !== gen) return;
    }
    // A configured neural voice that hiccups stays quiet rather than switching to the robotic browser voice.
    if (await neuralVoiceConfigured()) {
      if (speakGen.current === gen) setHostSpeaking(false);
      return;
    }
    void whenVoicesReady().then(() => {
      if (speakGen.current !== gen) return;
      speakWithBrowser({
        text: line,
        language: "en",
        onStart: () => {
          if (speakGen.current === gen) setHostSpeaking(true);
        },
        onEnd: () => {
          if (speakGen.current === gen) setHostSpeaking(false);
        },
      });
    });
  }

  function hostReact(line: string) {
    setHostLine(line);
    void speakHost(line);
  }

  useEffect(() => {
    refreshBoard().catch(() => undefined);
    const unlock = () => unlockLoungeAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      stopHostVoice();
    };
  }, []);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", display: "grid", gap: 18 }}>
      <div className="card" style={{ padding: 18, display: "flex", gap: 14, alignItems: "center" }}>
        <Avatar size={72} />
        <div style={{ flex: 1 }}>
          <p className="gold" style={{ margin: 0, letterSpacing: "0.16em", fontSize: 13 }}>GAME PARLOR HOST</p>
          <h1 className="serif" style={{ margin: "4px 0", fontSize: 40 }}>Soraya</h1>
          <p className="muted" style={{ margin: 0 }}>{hostLine}</p>
          <button
            type="button"
            className={`speak-replay ${hostSpeaking ? "playing" : ""}`}
            style={{ marginTop: 10 }}
            onClick={() => {
              unlockLoungeAudio();
              void speakHost(hostLine);
            }}
          >
            {hostSpeaking ? "Playing" : "Replay"}
          </button>
        </div>
      </div>

      <ParlorLiveChat />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className={`chip ${tab === "trivia" ? "active" : ""}`} onClick={() => setTab("trivia")}>Speed Trivia</button>
        <button className={`chip ${tab === "wyr" ? "active" : ""}`} onClick={() => setTab("wyr")}>Would You Rather</button>
        <button className={`chip ${tab === "mystery" ? "active" : ""}`} onClick={() => setTab("mystery")}>Mystery Word</button>
      </div>

      {tab === "trivia" && <TriviaGame onHost={hostReact} onDone={refreshBoard} />}
      {tab === "wyr" && <WyrGame onHost={hostReact} onDone={refreshBoard} />}
      {tab === "mystery" && <MysteryGame onHost={hostReact} onDone={refreshBoard} />}

      <section className="card" style={{ padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <h2 className="serif" style={{ margin: 0, fontSize: 30 }}>Club Leaderboard</h2>
          <div className="muted">You · {you.xp} XP · {you.streak} day streak</div>
        </div>
        <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
          {leaders.map((leader) => (
            <div key={`${leader.rank}-${leader.name}`} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <span>{leader.rank}. {leader.name} {leader.inner ? "✦" : ""}</span>
              <span className="gold">{leader.xp} XP</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function TriviaGame({ onHost, onDone }: { onHost: (s: string) => void; onDone: () => Promise<void> }) {
  const [roundId, setRoundId] = useState("");
  const [questions, setQuestions] = useState<TriviaQ[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [seconds, setSeconds] = useState(12);
  const [feedback, setFeedback] = useState("");
  const [summary, setSummary] = useState("");
  const lock = useRef(false);
  const [paused, setPaused] = useState(false);
  const current = questions[index];

  async function start() {
    const data = await api<{ roundId: string; questions: TriviaQ[] }>("/api/games/trivia", {
      method: "POST",
      body: JSON.stringify({ action: "start" }),
    });
    setRoundId(data.roundId);
    setQuestions(data.questions);
    setIndex(0);
    setAnswers([]);
    setSeconds(12);
    setFeedback("");
    setSummary("");
    lock.current = false;
    setPaused(false);
    onHost("Eight questions. Twelve seconds each. No hiding behind 'I was going to say that.'");
  }

  useEffect(() => {
    if (!current || summary || paused) return;
    setSeconds(12);
    const timer = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(timer);
          void choose(-1);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, roundId, paused]);

  async function choose(choice: number) {
    if (!current || lock.current) return;
    lock.current = true;
    setPaused(true);
    const nextAnswers = [...answers, choice];
    setAnswers(nextAnswers);
    try {
      const instant = await api<{ correct: boolean; reaction: string }>("/api/games/trivia", {
        method: "POST",
        body: JSON.stringify({ action: "answer", roundId, index, choice }),
      });
      setFeedback(instant.reaction);
      onHost(instant.reaction);
    } catch {
      setFeedback(choice < 0 ? "Time. I will pretend I did not see that." : "Locked in.");
    }
    setTimeout(async () => {
      setFeedback("");
      lock.current = false;
      setPaused(false);
      if (index + 1 < questions.length) setIndex(index + 1);
      else {
        const result = await api<{ score: number; total: number; xpEarned: number; streak: number; hostLine?: string }>("/api/games/trivia", {
          method: "POST",
          body: JSON.stringify({ roundId, answers: nextAnswers }),
        });
        setSummary(`You scored ${result.score}/${result.total}. +${result.xpEarned} XP. Streak ${result.streak}.`);
        onHost(result.hostLine || (result.score >= 6 ? "Haha. Show-off. Elegant show-off." : "A respectable round. Rematch?"));
        await onDone();
      }
    }, 1400);
  }

  if (!roundId) {
    return (
      <div className="card" style={{ padding: 22 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Speed Trivia</h2>
        <p className="muted">Pop Culture, Movies, World, Wildcards. Instant reactions included.</p>
        <button className="btn btn-gold" onClick={() => { unlockLoungeAudio(); void start(); }}>Start a round</button>
      </div>
    );
  }

  if (summary) {
    return (
      <div className="card" style={{ padding: 22 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>{summary}</h2>
        <button className="btn btn-gold" onClick={() => { unlockLoungeAudio(); void start(); }}>Play again</button>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 22 }}>
      <div className="muted">{current?.category} · {index + 1}/8 · {seconds}s</div>
      <h2 className="serif" style={{ fontSize: 32 }}>{current?.prompt}</h2>
      <div style={{ display: "grid", gap: 8 }}>
        {current?.choices.map((choice, i) => (
          <button key={choice} className="btn btn-ghost" style={{ justifyContent: "flex-start" }} onClick={() => { unlockLoungeAudio(); void choose(i); }}>
            {choice}
          </button>
        ))}
      </div>
      {feedback && <p className="gold" aria-live="polite">{feedback}</p>}
    </div>
  );
}

function WyrGame({ onHost, onDone }: { onHost: (s: string) => void; onDone: () => Promise<void> }) {
  const [prompts, setPrompts] = useState<Wyr[]>([]);
  const [index, setIndex] = useState(0);
  const [take, setTake] = useState("");
  const prompt = prompts[index];

  useEffect(() => {
    api<{ prompts: Wyr[] }>("/api/games/wyr").then((data) => setPrompts(data.prompts)).catch(() => undefined);
  }, []);

  async function vote(choice: "left" | "right") {
    if (!prompt) return;
    const data = await api<{ take: string; splits: { left: number; right: number } }>("/api/games/wyr", {
      method: "POST",
      body: JSON.stringify({ promptId: prompt.id, choice }),
    });
    setTake(data.take);
    setPrompts((prev) => prev.map((p) => (p.id === prompt.id ? { ...p, voted: choice, splits: data.splits } : p)));
    onHost(data.take);
    await onDone();
  }

  if (!prompt) return <div className="card" style={{ padding: 22 }}>Setting the table…</div>;

  return (
    <div className="card" style={{ padding: 22 }}>
      <div className="muted">Club Edition · {index + 1}/{prompts.length}</div>
      <h2 className="serif" style={{ fontSize: 30 }}>Would you rather…</h2>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <button className="btn btn-ghost" style={{ minHeight: 110, whiteSpace: "normal" }} onClick={() => { unlockLoungeAudio(); void vote("left"); }}>{prompt.left}</button>
        <button className="btn btn-ghost" style={{ minHeight: 110, whiteSpace: "normal" }} onClick={() => { unlockLoungeAudio(); void vote("right"); }}>{prompt.right}</button>
      </div>
      {prompt.voted && (
        <p className="muted">Club split: {prompt.splits.left}% / {prompt.splits.right}%</p>
      )}
      {take && <p className="gold" aria-live="polite">{take}</p>}
      <button className="btn btn-gold" style={{ marginTop: 8 }} onClick={() => { setIndex((index + 1) % prompts.length); setTake(""); }}>
        Next dilemma
      </button>
    </div>
  );
}

function MysteryGame({ onHost, onDone }: { onHost: (s: string) => void; onDone: () => Promise<void> }) {
  const [roundId, setRoundId] = useState("");
  const [clues, setClues] = useState<string[]>([]);
  const [guess, setGuess] = useState("");
  const [note, setNote] = useState("");
  const [solved, setSolved] = useState(false);
  const remaining = useMemo(() => Math.max(0, 8 - clues.length), [clues.length]);

  async function start() {
    const data = await api<{ roundId: string; clues: string[] }>("/api/games/mystery", {
      method: "POST",
      body: JSON.stringify({ action: "start" }),
    });
    setRoundId(data.roundId);
    setClues(data.clues);
    setGuess("");
    setNote("");
    setSolved(false);
    onHost("I'll give you a clue. Fewer clues, more glory.");
  }

  async function moreClue() {
    const data = await api<{ clues: string[] }>("/api/games/mystery", {
      method: "POST",
      body: JSON.stringify({ action: "clue", roundId }),
    });
    setClues(data.clues);
  }

  async function submitGuess() {
    const data = await api<{ correct: boolean; reaction: string; xpEarned?: number }>("/api/games/mystery", {
      method: "POST",
      body: JSON.stringify({ roundId, guess }),
    });
    setNote(data.reaction);
    onHost(data.reaction);
    if (data.correct) {
      setSolved(true);
      await onDone();
    }
  }

  if (!roundId) {
    return (
      <div className="card" style={{ padding: 22 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Mystery Word</h2>
        <p className="muted">Twenty clues would be generous. You get eight, and my raised eyebrow.</p>
        <button className="btn btn-gold" onClick={() => { unlockLoungeAudio(); void start(); }}>Begin the mystery</button>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 22 }}>
      <h2 className="serif" style={{ marginTop: 0 }}>What am I?</h2>
      <ol className="muted" style={{ lineHeight: 1.7 }}>
        {clues.map((clue) => <li key={clue}>{clue}</li>)}
      </ol>
      {!solved && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input className="field" style={{ flex: 1, minWidth: 180 }} value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Your guess" />
            <button className="btn btn-gold" onClick={() => { unlockLoungeAudio(); void submitGuess(); }}>Guess</button>
            <button className="btn btn-ghost" onClick={() => { unlockLoungeAudio(); void moreClue(); }} disabled={remaining === 0}>Another clue</button>
          </div>
          <p className="muted">{remaining} clues left in the envelope.</p>
        </>
      )}
      {note && <p className="gold" aria-live="polite">{note}</p>}
      {solved && <button className="btn btn-gold" onClick={() => { unlockLoungeAudio(); void start(); }}>Another mystery</button>}
    </div>
  );
}
