"use client";

import { useCompanionLook } from "@/components/PortraitProvider";
import { portraitSrc } from "@/lib/portrait";

export function Avatar({
  size = 48,
  alt = "Soraya",
  look,
}: {
  size?: number;
  alt?: string;
  look?: string;
}) {
  const clubLook = useCompanionLook();
  const src = portraitSrc(look ?? clubLook.look);
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="portrait"
      style={{ width: size, height: size }}
    />
  );
}
