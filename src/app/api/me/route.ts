import { getCurrentUser } from "@/lib/auth";
import { foundingStats } from "@/lib/club";
import { json } from "@/lib/http";
import { aiProvider, integrationStatus } from "@/lib/integrations";

export async function GET() {
  const user = await getCurrentUser();
  const stats = await foundingStats();
  return json({
    user,
    founding: stats,
    stripeReady: (await integrationStatus()).stripe === "connected",
    sharesWithCompanionModel: Boolean(await aiProvider()),
  });
}
