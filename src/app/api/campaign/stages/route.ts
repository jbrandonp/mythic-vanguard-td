// GET /api/campaign/stages — return full stage list for the client
import { STAGES } from "@/lib/campaign";

export async function GET() {
  return Response.json({ stages: STAGES });
}
