import { connection } from "next/server";

/**
 * GET /api/lab/ping: an intentionally tiny, real endpoint. Pulse measures its
 * round-trip time as an ACTUAL metric next to the simulated ones (ADR 0010).
 */
export async function GET() {
  await connection(); // always run at request time, never prerendered
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "no-store", "server-timing": 'app;dur=0;desc="Handler"' } },
  );
}
