import { DEFAULT_COMPANION, shadeById, type CompanionProfile } from "./companion-catalog";

/**
 * Draws an illustrated portrait of a member-designed companion as SVG markup, so the
 * customizer's nationality, shape, shade and signature look change what members see.
 * Everything comes from fixed palettes (no member text is ever put into the markup),
 * so it is safe to render inline. The look is elegant and fully clothed.
 */

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace("#", "");
  const value = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgbToHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
}

function mix(a: string, b: string, amount: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * amount, x[1] + (y[1] - x[1]) * amount, x[2] + (y[2] - x[2]) * amount]);
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const HAIR_COLORS = ["#1b1210", "#2b1a14", "#3b2418", "#4a2c1c", "#5c3320", "#6e3b22", "#8a5a34", "#a8733f", "#c9a067", "#24140f"];
const HAIR_STYLES = ["waves", "straight", "curls", "bob", "updo", "braid", "coils"] as const;
type HairStyle = (typeof HAIR_STYLES)[number];

const LOOKS = {
  burgundy: { glow: "#5a1a26", gown: "#7a1f30", gownLight: "#a43a4c", trim: "#d4b483", accent: "#d4b483" },
  black: { glow: "#22202a", gown: "#141216", gownLight: "#3a3540", trim: "#bfa27a", accent: "#e8d3ae" },
  arabian: { glow: "#0f3a2f", gown: "#d9c6a5", gownLight: "#efe2c8", trim: "#1f6b52", accent: "#2f8a68" },
} as const;

/** Shoulder half-width, neck length, waist pinch and face width per shape. */
const SHAPES: Record<CompanionProfile["shape"], { shoulder: number; neck: number; pinch: number; face: number; chin: number }> = {
  petite: { shoulder: 70, neck: 26, pinch: 6, face: 40, chin: 50 },
  slim: { shoulder: 74, neck: 30, pinch: 8, face: 39, chin: 54 },
  athletic: { shoulder: 92, neck: 28, pinch: 4, face: 43, chin: 54 },
  curvy: { shoulder: 86, neck: 26, pinch: 2, face: 44, chin: 51 },
  hourglass: { shoulder: 84, neck: 28, pinch: 14, face: 42, chin: 52 },
  "tall-runway": { shoulder: 76, neck: 40, pinch: 10, face: 38, chin: 56 },
  "soft-classic": { shoulder: 80, neck: 28, pinch: 8, face: 42, chin: 53 },
};

/** True when this is the club host's own default profile, which keeps her photographs. */
export function usesSignaturePhoto(profile: Pick<CompanionProfile, "nationality" | "shape" | "shade">): boolean {
  return (
    profile.nationality === DEFAULT_COMPANION.nationality &&
    profile.shape === DEFAULT_COMPANION.shape &&
    profile.shade === DEFAULT_COMPANION.shade
  );
}

export function companionArtSvg(profile: Pick<CompanionProfile, "nationality" | "shape" | "shade" | "look">): string {
  const skin = shadeById(profile.shade)?.hex ?? "#E4BE9E";
  const dark = luminance(skin) < 0.42;
  const skinShadow = mix(skin, "#2a120c", dark ? 0.32 : 0.22);
  const skinLight = mix(skin, "#fff4ea", dark ? 0.18 : 0.28);
  const lip = mix(skin, dark ? "#7a2a3a" : "#b4485c", dark ? 0.55 : 0.6);
  const blush = mix(skin, "#d26a6a", 0.25);
  const seed = hash(profile.nationality);
  const hair = HAIR_COLORS[seed % HAIR_COLORS.length];
  const hairLight = mix(hair, "#d8b07a", 0.22);
  const style: HairStyle = HAIR_STYLES[(seed >>> 4) % HAIR_STYLES.length];
  const look = LOOKS[profile.look] ?? LOOKS.burgundy;
  const shape = SHAPES[profile.shape] ?? SHAPES["soft-classic"];

  // Unique gradient ids so several portraits on one page don't borrow each other's colours.
  const uid = hash(`${profile.nationality}|${profile.shape}|${profile.shade}|${profile.look}`).toString(36);
  const cx = 150;
  const faceTop = 92;
  const faceCy = 150;
  const fw = shape.face;
  const fh = shape.chin + 6;
  const neckTop = faceCy + fh - 12;
  const neckBottom = neckTop + shape.neck;
  const sw = shape.shoulder;
  const neckW = fw * 0.42;

  // Hair behind the head.
  const backHair: Record<HairStyle, string> = {
    waves: `M${cx - fw - 18} ${faceCy - 10} C${cx - fw - 40} ${faceCy + 70}, ${cx - fw - 30} ${neckBottom + 60}, ${cx - fw + 6} ${neckBottom + 70} L${cx + fw - 6} ${neckBottom + 70} C${cx + fw + 30} ${neckBottom + 60}, ${cx + fw + 40} ${faceCy + 70}, ${cx + fw + 18} ${faceCy - 10} Z`,
    straight: `M${cx - fw - 14} ${faceCy - 20} L${cx - fw - 20} ${neckBottom + 74} L${cx + fw + 20} ${neckBottom + 74} L${cx + fw + 14} ${faceCy - 20} Z`,
    curls: `M${cx - fw - 30} ${faceCy} C${cx - fw - 52} ${faceCy + 40}, ${cx - fw - 40} ${neckBottom + 30}, ${cx - fw - 6} ${neckBottom + 34} L${cx + fw + 6} ${neckBottom + 34} C${cx + fw + 40} ${neckBottom + 30}, ${cx + fw + 52} ${faceCy + 40}, ${cx + fw + 30} ${faceCy} Z`,
    bob: `M${cx - fw - 14} ${faceCy - 16} C${cx - fw - 22} ${faceCy + 30}, ${cx - fw - 18} ${faceCy + fh}, ${cx - fw + 4} ${faceCy + fh + 6} L${cx + fw - 4} ${faceCy + fh + 6} C${cx + fw + 18} ${faceCy + fh}, ${cx + fw + 22} ${faceCy + 30}, ${cx + fw + 14} ${faceCy - 16} Z`,
    updo: `M${cx - fw - 8} ${faceCy - 4} C${cx - fw - 10} ${faceCy + 30}, ${cx - fw} ${faceCy + 40}, ${cx - fw + 6} ${faceCy + 36} L${cx + fw - 6} ${faceCy + 36} C${cx + fw} ${faceCy + 40}, ${cx + fw + 10} ${faceCy + 30}, ${cx + fw + 8} ${faceCy - 4} Z`,
    braid: `M${cx - fw - 10} ${faceCy - 10} C${cx - fw - 16} ${faceCy + 40}, ${cx - fw - 8} ${faceCy + 60}, ${cx - fw + 4} ${faceCy + 60} L${cx + fw - 4} ${faceCy + 60} C${cx + fw + 8} ${faceCy + 60}, ${cx + fw + 16} ${faceCy + 40}, ${cx + fw + 10} ${faceCy - 10} Z`,
    coils: `M${cx - fw - 34} ${faceCy - 6} C${cx - fw - 50} ${faceCy + 34}, ${cx - fw - 30} ${faceCy + fh + 16}, ${cx - fw} ${faceCy + fh + 10} L${cx + fw} ${faceCy + fh + 10} C${cx + fw + 30} ${faceCy + fh + 16}, ${cx + fw + 50} ${faceCy + 34}, ${cx + fw + 34} ${faceCy - 6} Z`,
  };

  // Crown and framing locks in front of the head.
  const crownRise = style === "coils" || style === "curls" ? 42 : style === "updo" ? 30 : 22;
  const crown = `M${cx - fw - (style === "coils" ? 30 : 12)} ${faceCy + 4} C${cx - fw - 20} ${faceTop - crownRise}, ${cx + fw + 20} ${faceTop - crownRise}, ${cx + fw + (style === "coils" ? 30 : 12)} ${faceCy + 4} C${cx + fw - 4} ${faceTop + 10}, ${cx + 10} ${faceTop + 4}, ${cx - 6} ${faceTop + 18} C${cx - 20} ${faceTop + 6}, ${cx - fw + 4} ${faceTop + 16}, ${cx - fw - (style === "coils" ? 30 : 12)} ${faceCy + 4} Z`;
  const bun = style === "updo" ? `<ellipse cx="${cx}" cy="${faceTop - crownRise + 4}" rx="${fw * 0.55}" ry="${fw * 0.42}" fill="${hair}"/>` : "";
  const braid =
    style === "braid"
      ? Array.from({ length: 6 }, (_, i) => `<ellipse cx="${cx + fw + 8}" cy="${faceCy + 50 + i * 22}" rx="11" ry="13" fill="${i % 2 ? hairLight : hair}"/>`).join("")
      : "";
  const texture =
    style === "curls" || style === "coils"
      ? Array.from({ length: 14 }, (_, i) => {
          const angle = Math.PI * (0.92 + (i / 13) * 1.16);
          const r = fw + (style === "coils" ? 30 : 20);
          return `<circle cx="${(cx + Math.cos(angle) * r).toFixed(1)}" cy="${(faceCy - 4 + Math.sin(angle) * (r * 0.9)).toFixed(1)}" r="${style === "coils" ? 13 : 10}" fill="${i % 3 ? hair : hairLight}"/>`;
        }).join("")
      : "";

  // Gown neckline per signature look.
  const shoulderY = neckBottom + 6;
  const hemY = 400;
  const waist = sw - shape.pinch - 16;
  const bodice = `M${cx - sw} ${shoulderY + 22} C${cx - sw + 4} ${shoulderY + 4}, ${cx - sw + 20} ${shoulderY}, ${cx - sw + 34} ${shoulderY} L${cx + sw - 34} ${shoulderY} C${cx + sw - 20} ${shoulderY}, ${cx + sw - 4} ${shoulderY + 4}, ${cx + sw} ${shoulderY + 22} L${cx + waist} ${hemY} L${cx - waist} ${hemY} Z`;
  let neckline = "";
  if (profile.look === "black") {
    neckline = `<path d="M${cx - neckW - 6} ${neckBottom - 8} L${cx - sw + 34} ${shoulderY + 30} L${cx - waist + 6} ${hemY} L${cx + waist - 6} ${hemY} L${cx + sw - 34} ${shoulderY + 30} L${cx + neckW + 6} ${neckBottom - 8} C${cx + 10} ${neckBottom + 2}, ${cx - 10} ${neckBottom + 2}, ${cx - neckW - 6} ${neckBottom - 8} Z" fill="${look.gown}"/>
<path d="M${cx - neckW - 6} ${neckBottom - 8} C${cx - 10} ${neckBottom + 2}, ${cx + 10} ${neckBottom + 2}, ${cx + neckW + 6} ${neckBottom - 8}" stroke="${look.trim}" stroke-width="2" fill="none"/>`;
  } else if (profile.look === "arabian") {
    neckline = `<path d="M${cx - sw + 22} ${shoulderY + 10} C${cx - 30} ${shoulderY + 6}, ${cx - 14} ${shoulderY + 34}, ${cx} ${shoulderY + 40} C${cx + 14} ${shoulderY + 34}, ${cx + 30} ${shoulderY + 6}, ${cx + sw - 22} ${shoulderY + 10} L${cx + waist} ${hemY} L${cx - waist} ${hemY} Z" fill="${look.gown}"/>
<path d="M${cx - sw + 10} ${shoulderY + 30} C${cx - 40} ${shoulderY + 70}, ${cx + 40} ${shoulderY + 90}, ${cx + sw - 6} ${hemY - 40} L${cx + sw - 30} ${hemY} C${cx + 20} ${shoulderY + 120}, ${cx - 40} ${shoulderY + 90}, ${cx - sw + 6} ${shoulderY + 52} Z" fill="${look.trim}" opacity="0.92"/>`;
  } else {
    neckline = `<path d="M${cx - sw + 26} ${shoulderY + 4} C${cx - 36} ${shoulderY + 8}, ${cx - 16} ${shoulderY + 30}, ${cx} ${shoulderY + 38} C${cx + 16} ${shoulderY + 30}, ${cx + 36} ${shoulderY + 8}, ${cx + sw - 26} ${shoulderY + 4} L${cx + waist} ${hemY} L${cx - waist} ${hemY} Z" fill="${look.gown}"/>
<path d="M${cx - sw + 26} ${shoulderY + 4} C${cx - 36} ${shoulderY + 8}, ${cx - 16} ${shoulderY + 30}, ${cx} ${shoulderY + 38} C${cx + 16} ${shoulderY + 30}, ${cx + 36} ${shoulderY + 8}, ${cx + sw - 26} ${shoulderY + 4}" stroke="${look.gownLight}" stroke-width="3" fill="none" opacity="0.7"/>`;
  }

  const eyeY = faceCy - 4;
  const eyeDx = fw * 0.42;
  const eye = (x: number, flip: number) =>
    `<path d="M${x - 10} ${eyeY} C${x - 5} ${eyeY - 6}, ${x + 5} ${eyeY - 6}, ${x + 10} ${eyeY} C${x + 5} ${eyeY + 4}, ${x - 5} ${eyeY + 4}, ${x - 10} ${eyeY} Z" fill="#fbf6ef"/>
<circle cx="${x + flip}" cy="${eyeY - 0.5}" r="4.6" fill="#2a1a12"/><circle cx="${x + flip + 1.4}" cy="${eyeY - 2}" r="1.3" fill="#fff"/>
<path d="M${x - 11} ${eyeY - 1} C${x - 5} ${eyeY - 8}, ${x + 6} ${eyeY - 8}, ${x + 12} ${eyeY - 2}" stroke="#1a100c" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M${x - 12} ${eyeY - 14} C${x - 4} ${eyeY - 19}, ${x + 6} ${eyeY - 18}, ${x + 12} ${eyeY - 14}" stroke="${hair}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;

  const mouthY = faceCy + fh * 0.52;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img">
<defs>
<radialGradient id="ca-bg-${uid}" cx="50%" cy="34%" r="75%"><stop offset="0%" stop-color="${look.glow}"/><stop offset="100%" stop-color="#090807"/></radialGradient>
<linearGradient id="ca-skin-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${skinLight}"/><stop offset="55%" stop-color="${skin}"/><stop offset="100%" stop-color="${skinShadow}"/></linearGradient>
<linearGradient id="ca-gown-${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${look.gownLight}"/><stop offset="60%" stop-color="${look.gown}"/></linearGradient>
</defs>
<rect width="300" height="400" fill="url(#ca-bg-${uid})"/>
<circle cx="${cx}" cy="${faceCy - 10}" r="140" fill="${look.accent}" opacity="0.05"/>
<g transform="translate(150 196) scale(1.3) translate(-150 -180)">
<path d="${backHair[style]}" fill="${hair}"/>
${texture}
<path d="M${cx - neckW} ${neckTop} L${cx - neckW - 2} ${neckBottom} L${cx + neckW + 2} ${neckBottom} L${cx + neckW} ${neckTop} Z" fill="${skinShadow}"/>
<path d="${bodice}" fill="url(#ca-skin-${uid})"/>
<g fill="url(#ca-gown-${uid})">${neckline}</g>
<ellipse cx="${cx}" cy="${faceCy}" rx="${fw}" ry="${fh}" fill="url(#ca-skin-${uid})"/>
<ellipse cx="${cx - eyeDx - 6}" cy="${faceCy + fh * 0.28}" rx="9" ry="5" fill="${blush}" opacity="0.45"/>
<ellipse cx="${cx + eyeDx + 6}" cy="${faceCy + fh * 0.28}" rx="9" ry="5" fill="${blush}" opacity="0.45"/>
${eye(cx - eyeDx, 1)}
${eye(cx + eyeDx, 1)}
<path d="M${cx - 2} ${eyeY + 8} C${cx - 4} ${eyeY + 20}, ${cx - 6} ${eyeY + 26}, ${cx + 3} ${eyeY + 27}" stroke="${skinShadow}" stroke-width="2" fill="none" stroke-linecap="round"/>
<g class="ca-mouth" style="transform-origin:${cx}px ${mouthY}px">
<path d="M${cx - 13} ${mouthY} C${cx - 6} ${mouthY - 5}, ${cx - 2} ${mouthY - 2}, ${cx} ${mouthY - 3} C${cx + 2} ${mouthY - 2}, ${cx + 6} ${mouthY - 5}, ${cx + 13} ${mouthY} C${cx + 6} ${mouthY + 7}, ${cx - 6} ${mouthY + 7}, ${cx - 13} ${mouthY} Z" fill="${lip}"/>
<path d="M${cx - 12} ${mouthY} C${cx - 4} ${mouthY + 1.5}, ${cx + 4} ${mouthY + 1.5}, ${cx + 12} ${mouthY}" stroke="${mix(lip, "#1a0a0a", 0.4)}" stroke-width="1.2" fill="none"/>
</g>
<path d="${crown}" fill="${hair}"/>
${bun}${braid}
<circle cx="${cx - fw + 2}" cy="${faceCy + fh * 0.32}" r="4" fill="${look.accent}"/>
<circle cx="${cx + fw - 2}" cy="${faceCy + fh * 0.32}" r="4" fill="${look.accent}"/>
</g>
</svg>`;
}
