import { NextResponse, type NextRequest } from "next/server";
import { gateDecision } from "@/lib/site-gate";

// Keeps the Netlify copy private until SITE_PUBLIC=yes. Kenza's host has its own sign-in wall.
export async function middleware(request: NextRequest) {
  const decision = await gateDecision({
    gated: process.env.HOST_GATE === "on",
    isPublic: process.env.SITE_PUBLIC,
    password: process.env.SITE_PASSWORD,
    path: request.nextUrl.pathname,
    authorization: request.headers.get("authorization"),
    signedIn: request.cookies.has("soraya_session"),
  });
  if (decision === "allow") return NextResponse.next();
  const headers: Record<string, string> = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  if (decision === "invite") {
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Please sign in" }, { status: 401, headers });
    }
    return NextResponse.redirect(new URL("/login", request.url), { headers });
  }
  if (decision === "closed") {
    return new NextResponse("Kenza Club is not open yet.", { status: 503, headers });
  }
  headers["www-authenticate"] = 'Basic realm="Kenza Club preview", charset="UTF-8"';
  return new NextResponse("Kenza Club is private for now.", { status: 401, headers });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
