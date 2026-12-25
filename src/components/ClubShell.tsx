"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SiteFooter } from "./SiteFooter";
import { Avatar } from "./Avatar";
import { api } from "@/lib/client";
import type { PublicUser } from "@/lib/types";
import { hasClubAccess, trialDaysLeft } from "@/lib/types";

const LINKS = [
  { href: "/lounge", label: "Lounge" },
  { href: "/parlor", label: "Parlor" },
  { href: "/design", label: "Design" },
  { href: "/concierge", label: "Concierge" },
  { href: "/profile", label: "You" },
];

export function ClubShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    api<{ user: PublicUser | null }>("/api/me")
      .then((data) => {
        if (!data.user) {
          router.replace("/login");
          return;
        }
        if (!hasClubAccess(data.user)) {
          router.replace("/join");
          return;
        }
        setUser(data.user);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!user) {
    return (
      <div className="shell" style={{ display: "grid", placeItems: "center" }}>
        <p className="muted">Opening the club…</p>
      </div>
    );
  }

  const links = user.role === "founder" ? [...LINKS, { href: "/founder", label: "Founder" }] : LINKS;
  const daysLeft = user.subscriptionStatus === "trialing" ? trialDaysLeft(user.trialEndsAt) : null;

  return (
    <div className="club-frame">
      <header className="club-top">
        <Link href="/lounge" className="club-brand">
          <Avatar size={40} />
          <div>
            <div className="serif club-brand-name">Soraya Club</div>
            <div className="muted club-brand-sub">
              {daysLeft === null
                ? "AI companions"
                : daysLeft === 0
                  ? "Free trial · last day"
                  : `Free trial · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
            </div>
          </div>
        </Link>
        <nav className={`top-nav ${links.length > 5 ? "many" : ""}`} aria-label="Club">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={`top-pill ${pathname === link.href ? "active" : ""}`}>
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="club-main fade-up">{children}</main>
      <SiteFooter />
    </div>
  );
}
