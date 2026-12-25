"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, todayLocal } from "@/lib/client";

type Task = { id: string; title: string; category: string; isPriority: boolean; completed: boolean };
type Block = { id: string; slot: string; title: string; completed: boolean };
type Habit = { id: string; name: string; doneToday: boolean; streak: number };
type Plan = {
  summary: string;
  priorities: string[];
  morning: string[];
  afternoon: string[];
  evening: string[];
  sharesWithCompanionModel?: boolean;
};

const CATEGORIES = ["work", "life", "selfcare", "goals"];
const SLOTS = ["morning", "afternoon", "evening"];
const MOODS = ["low", "steady", "bright", "electric"];

export default function ConciergePage() {
  const day = todayLocal();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [schedule, setSchedule] = useState<Block[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [mood, setMood] = useState("steady");
  const [energy, setEnergy] = useState(3);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("life");
  const [blockTitle, setBlockTitle] = useState("");
  const [slot, setSlot] = useState("morning");
  const [habitName, setHabitName] = useState("");
  const [brainDump, setBrainDump] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [sharesWithCompanionModel, setSharesWithCompanionModel] = useState(false);

  async function load() {
    const data = await api<{
      tasks: Task[];
      schedule: Block[];
      habits: Habit[];
      mood: { mood: string; energy: number } | null;
    }>(`/api/planner?day=${day}`);
    setTasks(data.tasks);
    setSchedule(data.schedule);
    setHabits(data.habits);
    if (data.mood) {
      setMood(data.mood.mood);
      setEnergy(data.mood.energy);
    }
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : "Could not open concierge"));
    api<{ sharesWithCompanionModel?: boolean }>("/api/me")
      .then((data) => setSharesWithCompanionModel(Boolean(data.sharesWithCompanionModel)))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function act(body: Record<string, unknown>) {
    setError("");
    try {
      const data = await api<{
        tasks: Task[];
        schedule: Block[];
        habits: Habit[];
        mood: { mood: string; energy: number } | null;
      }>("/api/planner", { method: "POST", body: JSON.stringify({ ...body, day }) });
      setTasks(data.tasks);
      setSchedule(data.schedule);
      setHabits(data.habits);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function addTask(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    await act({ action: "add-task", title, category, isPriority: tasks.filter((t) => t.isPriority && !t.completed).length < 3 });
    setTitle("");
  }

  async function planDay() {
    setError("");
    try {
      const data = await api<Plan>("/api/planner/plan", {
        method: "POST",
        body: JSON.stringify({ brainDump }),
      });
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not plan the day");
    }
  }

  const priorities = tasks.filter((t) => t.isPriority).slice(0, 3);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", display: "grid", gap: 18 }}>
      <div>
        <p className="gold" style={{ letterSpacing: "0.16em", fontSize: 12, margin: 0 }}>CONCIERGE</p>
        <h1 className="serif" style={{ margin: "6px 0", fontSize: 42 }}>A calmer command of the day</h1>
      </div>
      {error && <p style={{ color: "var(--danger)" }}>{error}</p>}

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Today&apos;s Top 3</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {priorities.length === 0 && <p className="muted">Star three tasks. That&apos;s the ritual.</p>}
          {priorities.map((task) => (
            <label key={task.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input type="checkbox" checked={task.completed} onChange={() => void act({ action: "toggle-task", id: task.id })} />
              <span style={{ textDecoration: task.completed ? "line-through" : "none" }}>{task.title}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Tasks</h2>
        <form onSubmit={addTask} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <input className="field" style={{ flex: 1, minWidth: 180 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task" />
          <select className="field" style={{ width: 140 }} value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn btn-gold" type="submit">Add</button>
        </form>
        <div style={{ display: "grid", gap: 8 }}>
          {tasks.map((task) => (
            <div key={task.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input type="checkbox" checked={task.completed} onChange={() => void act({ action: "toggle-task", id: task.id })} />
              {editing === task.id ? (
                <>
                  <input className="field" style={{ flex: 1 }} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                  <button className="btn btn-ghost" onClick={() => { void act({ action: "edit-task", id: task.id, title: editTitle }); setEditing(null); }}>Save</button>
                </>
              ) : (
                <span style={{ flex: 1, textDecoration: task.completed ? "line-through" : "none" }}>{task.title}</span>
              )}
              <span className="muted" style={{ fontSize: 12 }}>{task.category}</span>
              <button className="chip" onClick={() => void act({ action: "priority-task", id: task.id })}>{task.isPriority ? "★" : "☆"}</button>
              <button className="chip" onClick={() => { setEditing(task.id); setEditTitle(task.title); }}>Edit</button>
              <button className="chip" onClick={() => void act({ action: "delete-task", id: task.id })}>Delete</button>
            </div>
          ))}
        </div>
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Time blocks</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!blockTitle.trim()) return;
            void act({ action: "add-block", title: blockTitle, slot });
            setBlockTitle("");
          }}
          style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}
        >
          <input className="field" style={{ flex: 1, minWidth: 180 }} value={blockTitle} onChange={(e) => setBlockTitle(e.target.value)} placeholder="What belongs here?" />
          <select className="field" style={{ width: 150 }} value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-gold" type="submit">Place</button>
        </form>
        {SLOTS.map((s) => (
          <div key={s} style={{ marginBottom: 12 }}>
            <div className="gold" style={{ textTransform: "capitalize", marginBottom: 6 }}>{s}</div>
            {schedule.filter((b) => b.slot === s).map((block) => (
              <div key={block.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="checkbox" checked={block.completed} onChange={() => void act({ action: "toggle-block", id: block.id })} />
                <span style={{ flex: 1, textDecoration: block.completed ? "line-through" : "none" }}>{block.title}</span>
                <button className="chip" onClick={() => void act({ action: "delete-block", id: block.id })}>Delete</button>
              </div>
            ))}
          </div>
        ))}
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Habits & mood</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {MOODS.map((m) => (
            <button key={m} className={`chip ${mood === m ? "active" : ""}`} onClick={() => { setMood(m); void act({ action: "mood", mood: m, energy }); }}>{m}</button>
          ))}
        </div>
        <label className="lux-range-label">
          <span className="muted">Energy</span>
          <span className="gold lux-range-value">{energy} / 5</span>
          <input
            type="range"
            className="lux-range"
            min={1}
            max={5}
            step={1}
            value={energy}
            aria-valuetext={`Energy ${energy} of 5`}
            style={{ "--fill": `${((energy - 1) / 4) * 100}%` } as React.CSSProperties}
            onChange={(e) => setEnergy(Number(e.target.value))}
            // Save once the member lets go, not on every step of the drag.
            onPointerUp={(e) => void act({ action: "mood", mood, energy: Number(e.currentTarget.value) })}
            onKeyUp={(e) => void act({ action: "mood", mood, energy: Number(e.currentTarget.value) })}
          />
          <span className="lux-range-scale muted" aria-hidden="true"><span>Low</span><span>High</span></span>
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!habitName.trim()) return;
            void act({ action: "add-habit", name: habitName });
            setHabitName("");
          }}
          style={{ display: "flex", gap: 8, margin: "12px 0" }}
        >
          <input className="field" value={habitName} onChange={(e) => setHabitName(e.target.value)} placeholder="New habit" />
          <button className="btn btn-ghost" type="submit">Add habit</button>
        </form>
        {habits.map((habit) => (
          <label key={habit.id} style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
            <input type="checkbox" checked={habit.doneToday} onChange={() => void act({ action: "toggle-habit", id: habit.id })} />
            <span>{habit.name}</span>
            <span className="muted">{habit.streak} kept</span>
          </label>
        ))}
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Plan My Day with Soraya</h2>
        <textarea className="field" rows={4} value={brainDump} onChange={(e) => setBrainDump(e.target.value)} placeholder="Dump the day here. Messy is welcome." />
        <button className="btn btn-gold" style={{ marginTop: 10 }} onClick={() => void planDay()}>Plan My Day with Soraya</button>
        {sharesWithCompanionModel && (
          <p className="muted" style={{ fontSize: 13 }}>
            This brain dump and your open tasks are sent to a companion model so Soraya can draft the plan.
          </p>
        )}
        {plan && (
          <div style={{ marginTop: 14 }}>
            <p>{plan.summary}</p>
            <p className="muted">Priorities: {plan.priorities.join(" · ")}</p>
            <button className="btn btn-ghost" onClick={() => void act({ action: "apply-plan", ...plan })}>Apply to my schedule</button>
          </div>
        )}
      </section>
    </div>
  );
}
