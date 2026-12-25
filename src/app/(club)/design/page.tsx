"use client";

import { useEffect, useMemo, useState } from "react";
import { CompanionPortrait } from "@/components/CompanionPortrait";
import { CompanionPreview } from "@/components/CompanionPreview";
import { useCompanionLook } from "@/components/PortraitProvider";
import { api } from "@/lib/client";
import {
  COMPANION_REGIONS,
  DEFAULT_COMPANION,
  nationalityById,
  shadeById,
  shapeById,
  type CompanionProfile,
  type Nationality,
} from "@/lib/companion-catalog";
import { isSignatureLook, type SignatureLookId } from "@/lib/portrait";

type Catalog = {
  nationalities: Nationality[];
  shapes: { id: CompanionProfile["shape"]; label: string; hint: string }[];
  shades: { id: CompanionProfile["shade"]; label: string; hex: string }[];
  tones: { id: CompanionProfile["tone"]; label: string; hint: string }[];
  looks: { id: SignatureLookId; label: string; hint: string; src: string }[];
};

export default function DesignPage() {
  const { setLook } = useCompanionLook();
  const [profile, setProfile] = useState<CompanionProfile>(DEFAULT_COMPANION);
  const [companionId, setCompanionId] = useState("");
  const [windows, setWindows] = useState<{ id: string; name: string; look: string }[]>([]);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<(typeof COMPANION_REGIONS)[number] | "All">("All");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("companion") ?? "";
    api<{ profile: CompanionProfile; catalog: Catalog; companionId?: string; companions?: { id: string; name: string; look: string }[] }>(
      requested ? `/api/companion?companionId=${encodeURIComponent(requested)}` : "/api/companion",
    )
      .then((data) => {
        setProfile(data.profile);
        setCatalog(data.catalog);
        setCompanionId(data.companionId ?? requested);
        setWindows(data.companions ?? []);
        if (isSignatureLook(data.profile.look)) setLook(data.profile.look);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not open the customizer"));
  }, [setLook]);

  const matches = useMemo(() => {
    const list = catalog?.nationalities ?? [];
    const needle = query.trim().toLowerCase();
    return list.filter((item) => {
      const regionOk = region === "All" || item.region === region;
      const textOk = !needle || item.label.toLowerCase().includes(needle) || item.region.toLowerCase().includes(needle);
      return regionOk && textOk;
    });
  }, [catalog, query, region]);

  async function save() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const data = await api<{ profile: CompanionProfile }>("/api/companion", {
        method: "PUT",
        body: JSON.stringify({ ...profile, companionId: companionId || undefined }),
      });
      setProfile(data.profile);
      setWindows((prev) => prev.map((item) => (item.id === companionId ? { ...item, name: data.profile.name, look: data.profile.look } : item)));
      if (isSignatureLook(data.profile.look)) setLook(data.profile.look);
      setStatus("Saved to this companion window.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  if (!catalog) return <p className="muted">{error || "Opening the atelier…"}</p>;

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", display: "grid", gap: 18 }}>
      <div>
        <p className="gold" style={{ margin: 0, letterSpacing: "0.16em", fontSize: 12 }}>COMPANION CUSTOMIZER</p>
        <h1 className="serif" style={{ margin: "6px 0", fontSize: 44 }}>Design Your Companion</h1>
        <p className="muted" style={{ maxWidth: 640 }}>
          Soraya remains the club host. Shape a companion of your own with a signature look, 100 nationalities, refined silhouettes, and an inclusive shade palette.
        </p>
        {windows.length > 0 && (
          <div className="companion-switcher-track" style={{ marginTop: 12 }}>
            {windows.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`companion-window ${item.id === companionId ? "active" : ""}`}
                onClick={() => {
                  window.location.href = `/design?companion=${item.id}`;
                }}
              >
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="design-mini" aria-hidden="true">
        <div className="design-mini-face"><CompanionPortrait companion={profile} /></div>
        <div className="design-mini-text">
          <strong className="serif">{profile.name || "Your companion"}</strong>
          <span className="muted">
            {nationalityById(profile.nationality)?.label ?? ""} · {shapeById(profile.shape)?.label ?? ""} · {shadeById(profile.shade)?.label ?? ""}
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gap: 18 }} className="design-grid">
        <CompanionPreview profile={profile} portrait />
        <div className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
          <label className="muted">Companion name</label>
          <input className="field" value={profile.name} maxLength={60} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          <label className="muted">Personality tone</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {catalog.tones.map((tone) => (
              <button key={tone.id} className={`chip ${profile.tone === tone.id ? "active" : ""}`} onClick={() => setProfile({ ...profile, tone: tone.id })} title={tone.hint}>
                {tone.label}
              </button>
            ))}
          </div>
          <button className="btn btn-gold" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save companion"}</button>
          {status && <p className="gold" style={{ margin: 0 }}>{status}</p>}
          {error && <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p>}
        </div>
      </div>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Signature looks</h2>
        <p className="muted" style={{ marginTop: 0 }}>Choose her evening look. Your nationality, shape and shade choices draw her portrait in the preview, the lounge and the parlor.</p>
        <div className="look-pick">
          {(catalog.looks ?? []).map((look) => (
            <button
              key={look.id}
              type="button"
              className={`look-pick-card ${profile.look === look.id ? "active" : ""}`}
              onClick={() => setProfile({ ...profile, look: look.id })}
            >
              <div className="look-pick-face">
                <CompanionPortrait companion={{ ...profile, look: look.id }} alt={`${look.label}, ${look.hint}`} />
              </div>
              <span className="serif" style={{ display: "block", fontSize: 24, marginTop: 10 }}>{look.label}</span>
              <span className="muted" style={{ display: "block", fontSize: 13 }}>{look.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>100 nationalities</h2>
        <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search nationalities or regions" />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
          <button className={`chip ${region === "All" ? "active" : ""}`} onClick={() => setRegion("All")}>All</button>
          {COMPANION_REGIONS.map((item) => (
            <button key={item} className={`chip ${region === item ? "active" : ""}`} onClick={() => setRegion(item)}>{item}</button>
          ))}
        </div>
        <p className="muted">{matches.length} shown</p>
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", maxHeight: 360, overflow: "auto" }}>
          {matches.map((item) => (
            <button
              key={item.id}
              className={`chip ${profile.nationality === item.id ? "active" : ""}`}
              style={{ justifyContent: "flex-start", borderRadius: 16, textAlign: "left" }}
              onClick={() => setProfile({ ...profile, nationality: item.id })}
            >
              <span>{item.label}</span>
              <span className="muted" style={{ display: "block", fontSize: 12 }}>{item.region}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Shapes</h2>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
          {catalog.shapes.map((shape) => (
            <button
              key={shape.id}
              className="card"
              onClick={() => setProfile({ ...profile, shape: shape.id })}
              style={{
                padding: 14,
                textAlign: "left",
                cursor: "pointer",
                borderColor: profile.shape === shape.id ? "var(--gold)" : "var(--line)",
                color: "inherit",
              }}
            >
              <div className="serif" style={{ fontSize: 24 }}>{shape.label}</div>
              <div className="muted" style={{ fontSize: 13 }}>{shape.hint}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 className="serif" style={{ marginTop: 0 }}>Shades</h2>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
          {catalog.shades.map((shade) => (
            <button
              key={shade.id}
              onClick={() => setProfile({ ...profile, shade: shade.id })}
              style={{
                border: profile.shade === shade.id ? "1px solid var(--gold)" : "1px solid var(--line)",
                borderRadius: 18,
                padding: 10,
                background: "transparent",
                color: "inherit",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{ display: "block", height: 42, borderRadius: 12, background: shade.hex, marginBottom: 8 }} />
              <span style={{ fontSize: 13 }}>{shade.label}</span>
            </button>
          ))}
        </div>
      </section>

      <style>{`
        @media (min-width: 900px) {
          .design-grid { grid-template-columns: 0.9fr 1.1fr; align-items: start; }
        }
      `}</style>
    </div>
  );
}
