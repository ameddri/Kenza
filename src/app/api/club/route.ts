import { foundingStats } from "@/lib/club";
import { json } from "@/lib/http";
import { stripeConfigured } from "@/lib/integrations";

export async function GET() {
  const founding = await foundingStats();
  return json({ founding, stripeReady: stripeConfigured() });
}
