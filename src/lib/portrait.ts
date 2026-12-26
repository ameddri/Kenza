export const PORTRAIT_CACHE = "looks-20261224b";

export const SIGNATURE_LOOKS = [
  {
    id: "burgundy",
    label: "Burgundy Satin",
    hint: "Signature Evening",
    src: `/soraya-burgundy.jpg?v=${PORTRAIT_CACHE}`,
  },
  {
    id: "black",
    label: "Black Silk",
    hint: "Midnight Couture",
    src: `/soraya-black.jpg?v=${PORTRAIT_CACHE}`,
  },
  {
    id: "arabian",
    label: "Beige & Emerald Green",
    hint: "Arabian Couture",
    src: `/soraya-arabian.jpg?v=${PORTRAIT_CACHE}`,
  },
] as const;

export type SignatureLookId = (typeof SIGNATURE_LOOKS)[number]["id"];

export const DEFAULT_LOOK: SignatureLookId = "burgundy";

export function isSignatureLook(value: string): value is SignatureLookId {
  return SIGNATURE_LOOKS.some((item) => item.id === value);
}

export function lookById(id: string) {
  return SIGNATURE_LOOKS.find((item) => item.id === id);
}

export function portraitSrc(look?: string | null): string {
  return lookById(look ?? "")?.src ?? lookById(DEFAULT_LOOK)!.src;
}

// Double-size versions for full-screen views. Small pictures keep the lighter files.
export function portraitHdSrc(look?: string | null): string {
  return `/soraya-${lookById(look ?? "")?.id ?? DEFAULT_LOOK}-hd.webp?v=${PORTRAIT_CACHE}`;
}

export const SORAYA_PORTRAIT = portraitSrc(DEFAULT_LOOK);
