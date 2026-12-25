import Link from "next/link";

export const AI_NOTICE =
  "Soraya and every companion here are AI characters, not real people. Their faces, voices, and replies are made by computer.";

export function AiNotice() {
  return (
    <p role="note" className="card" style={{ padding: "12px 14px", margin: "14px 0", fontSize: 14, lineHeight: 1.5 }}>
      <strong className="gold">AI companion.</strong> {AI_NOTICE}
    </p>
  );
}

export function SiteFooter() {
  return (
    <footer className="muted" style={{ textAlign: "center", fontSize: 13, lineHeight: 1.7, padding: "20px 20px 32px" }}>
      <p style={{ margin: "0 auto 8px", maxWidth: 560 }}>{AI_NOTICE} Adults 18+ only.</p>
      <nav aria-label="Legal" style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 16 }}>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/refunds">Refunds</Link>
        <Link href="/support">Support</Link>
        <Link href="/account">Cancel membership</Link>
      </nav>
    </footer>
  );
}
