import {
  nationalityById,
  shadeById,
  shapeById,
  toneById,
  type CompanionProfile,
} from "@/lib/companion-catalog";
import { lookById, portraitSrc } from "@/lib/portrait";

export function silhouettePath(shape: CompanionProfile["shape"]): string {
  switch (shape) {
    case "petite":
      return "M50 18c6 0 10 5 10 11s-4 11-10 11-10-5-10-11 4-11 10-11zm-14 28c4-3 9-4 14-4s10 1 14 4c3 8 4 18 2 28-1 6-4 10-8 12v28H42V86c-4-2-7-6-8-12-2-10-1-20 2-28z";
    case "slim":
      return "M50 14c6 0 10 5 10 11s-4 11-10 11-10-5-10-11 4-11 10-11zm-12 26c3-2 8-3 12-3s9 1 12 3c2 10 2 22 1 32-1 7-3 12-6 14v36H43V86c-3-2-5-7-6-14-1-10-1-22 1-32z";
    case "athletic":
      return "M50 14c7 0 11 5 11 11s-4 11-11 11-11-5-11-11 4-11 11-11zm-18 26c5-3 11-4 18-4s13 1 18 4c4 9 5 20 3 30-1 6-4 10-8 12v40H37V82c-4-2-7-6-8-12-2-10-1-21 3-30z";
    case "curvy":
      return "M50 16c6 0 10 5 10 11s-4 10-10 10-10-4-10-10 4-11 10-11zm-16 26c5-3 10-4 16-4s11 1 16 4c6 8 8 16 6 24-1 5 1 10 4 14 2 4 1 9-3 12v30H27V92c-4-3-5-8-3-12 3-4 5-9 4-14-2-8 0-16 6-24z";
    case "hourglass":
      return "M50 15c6 0 10 5 10 11s-4 10-10 10-10-4-10-10 4-11 10-11zm-15 25c4-2 9-3 15-3s11 1 15 3c5 7 6 14 3 20-3 5-3 9 1 14 4 6 3 13-2 17v31H33V91c-5-4-6-11-2-17 4-5 4-9 1-14-3-6-2-13 3-20z";
    case "tall-runway":
      return "M50 10c6 0 9 4 9 10s-3 10-9 10-9-4-9-10 3-10 9-10zm-10 24c3-2 7-3 10-3s7 1 10 3c2 12 2 26 1 38 0 8-2 13-5 15v39H44V87c-3-2-5-7-5-15-1-12-1-26 1-38z";
    default:
      return "M50 15c6 0 10 5 10 11s-4 11-10 11-10-5-10-11 4-11 10-11zm-15 27c4-3 9-4 15-4s11 1 15 4c4 8 5 18 3 28-1 6-4 11-8 13v29H40V83c-4-2-7-7-8-13-2-10-1-20 3-28z";
  }
}

export function CompanionPreview({ profile, portrait = false }: { profile: CompanionProfile; portrait?: boolean }) {
  const nationality = nationalityById(profile.nationality);
  const shape = shapeById(profile.shape);
  const shade = shadeById(profile.shade);
  const tone = toneById(profile.tone);
  const look = lookById(profile.look);
  const showPortrait = portrait;

  return (
    <div className="card" style={{ padding: 20, display: "grid", gap: 14 }}>
      <p className="gold" style={{ margin: 0, letterSpacing: "0.16em", fontSize: 12 }}>LIVE PREVIEW</p>
      <div style={{ display: "grid", placeItems: "center", minHeight: 220, borderRadius: 20, background: "rgba(9,8,7,0.45)", border: "1px solid var(--line)" }}>
        {showPortrait ? (
          <img src={portraitSrc(profile.look)} alt={`${profile.name}, ${look?.label ?? "signature look"}`} style={{ width: 168, height: 220, objectFit: "cover", objectPosition: "center 18%", borderRadius: 24, border: "1px solid var(--line)" }} />
        ) : (
          <svg viewBox="0 0 100 140" width="132" height="184" aria-hidden="true">
            <path d={silhouettePath(profile.shape)} fill={shade?.hex ?? "#E4BE9E"} />
          </svg>
        )}
      </div>
      <div>
        <h2 className="serif" style={{ margin: 0, fontSize: 36 }}>{profile.name}</h2>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          {nationality?.label ?? "Nationality"} · {shape?.label ?? "Shape"} · {shade?.label ?? "Shade"}
        </p>
        <p className="gold" style={{ margin: "8px 0 0" }}>{look ? `${look.label} · ${look.hint}` : "Signature look"}</p>
        <p className="muted" style={{ margin: "6px 0 0" }}>{tone?.label ?? "Tone"}</p>
        {nationality && <p className="muted" style={{ margin: "8px 0 0", lineHeight: 1.5 }}>{nationality.flair}</p>}
      </div>
    </div>
  );
}
