"use client";

import { useMemo } from "react";
import { DEFAULT_COMPANION, type CompanionProfile } from "@/lib/companion-catalog";
import { companionArtSvg, usesSignaturePhoto } from "@/lib/companion-art";
import { portraitSrc } from "@/lib/portrait";

type PortraitProfile = Partial<Pick<CompanionProfile, "nationality" | "shape" | "shade" | "look">>;

/**
 * The companion's face everywhere in the club. Soraya's own default profile keeps her
 * signature photographs; any companion a member designs gets an illustrated portrait
 * drawn from their chosen nationality, shape, shade and look.
 */
export function CompanionPortrait({
  companion,
  alt = "",
  className = "",
  speaking = false,
}: {
  companion: PortraitProfile;
  alt?: string;
  className?: string;
  speaking?: boolean;
}) {
  const nationality = companion.nationality ?? DEFAULT_COMPANION.nationality;
  const shape = companion.shape ?? DEFAULT_COMPANION.shape;
  const shade = companion.shade ?? DEFAULT_COMPANION.shade;
  const look = companion.look ?? DEFAULT_COMPANION.look;
  const photo = usesSignaturePhoto({ nationality, shape, shade });
  const svg = useMemo(
    () => (photo ? "" : companionArtSvg({ nationality, shape, shade, look })),
    [photo, nationality, shape, shade, look],
  );
  if (photo) return <img src={portraitSrc(look)} alt={alt} className={className} />;
  return (
    <div
      className={`companion-art ${speaking ? "speaking" : ""} ${className}`}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      // Markup is built only from fixed palettes in companion-art.ts, never from member text.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
