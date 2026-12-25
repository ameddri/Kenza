"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";

function VerifyInner() {
  const ok = useSearchParams().get("status") === "ok";
  return (
    <div className="shell auth-shell">
      <div className="card fade-up auth-card" style={{ textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Avatar size={72} /></div>
        <h1 className="serif auth-title" style={{ marginTop: 16 }}>{ok ? "Email confirmed" : "That link has expired"}</h1>
        <p className="muted">
          {ok
            ? "Thank you. Your seat is tied to this address now."
            : "Verification links work for 3 days and only once. Send a fresh one from your profile."}
        </p>
        <Link href={ok ? "/lounge" : "/profile"} className="btn btn-gold">{ok ? "Enter the Lounge" : "Open my profile"}</Link>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="shell" />}>
      <VerifyInner />
    </Suspense>
  );
}
