"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Invite = { id: string; label: string; expires_at: string; used_at: string | null; email: string | null; guest_until: string | null };

function status(invite: Invite): string {
  if (invite.guest_until) {
    const until = new Date(invite.guest_until);
    return until > new Date() ? `Joined · free until ${until.toLocaleDateString()}` : "Free week ended";
  }
  if (invite.used_at) return "Used";
  return new Date(invite.expires_at) > new Date() ? "Not opened yet" : "Link expired";
}

export function InviteFriends() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [label, setLabel] = useState("");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setInvites((await api<{ invites: Invite[] }>("/api/founder/invites")).invites);
  }
  useEffect(() => {
    refresh().catch(() => undefined);
  }, []);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setNote("");
    try {
      await work();
      await refresh();
    } catch (err) {
      setNote(err instanceof Error ? err.message : "That didn't work");
    } finally {
      setBusy(false);
    }
  }

  function create(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const { token } = await api<{ token: string }>("/api/founder/invites", { method: "POST", body: JSON.stringify({ label }) });
      setLink(`${window.location.origin}/invite#${token}`);
      setLabel("");
    });
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: "Kenza Club", text: "Try my AI companion app. 18+ only.", url: link });
      else {
        await navigator.clipboard.writeText(link);
        setNote("Link copied");
      }
    } catch {
      // Closing the share sheet is fine.
    }
  }

  return (
    <section className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
      <h2 className="serif" style={{ margin: 0 }}>Invite a Friend</h2>
      <p className="muted" style={{ margin: 0 }}>Each link lets one adult in, free for a week. It stops working after 3 days if nobody uses it.</p>
      <form onSubmit={create} style={{ display: "grid", gap: 12 }}>
        <input className="field" required maxLength={60} placeholder="Friend's first name" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn btn-gold" disabled={busy || !label.trim()} type="submit">Make Invite Link</button>
      </form>
      {link && (
        <>
          <input className="field" readOnly value={link} aria-label="Invite link" onFocus={(e) => e.target.select()} />
          <button className="btn btn-gold" type="button" onClick={() => void share()}>Send It</button>
        </>
      )}
      {note && <p className="gold" style={{ margin: 0 }}>{note}</p>}
      {invites.map((invite) => (
        <div key={invite.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div>{invite.label}</div>
            <div className="muted" style={{ fontSize: 13 }}>{status(invite)}</div>
          </div>
          <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => void run(async () => {
            await api("/api/founder/invites", { method: "DELETE", body: JSON.stringify({ id: invite.id }) });
          })}>
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}
