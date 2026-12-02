import { fail, MAX_DELAY_MS, rateLimit, respond } from "@/features/api-explorer/server/http";

/** GET /api/lab/demo/slow?delay=ms: waits (capped) before answering, to demonstrate timeouts. */
export async function GET(request: Request) {
  const started = performance.now();
  const limited = rateLimit(request, started);
  if (limited) return limited;

  const value = new URL(request.url).searchParams.get("delay") ?? "500";
  const delay = Number(value);
  if (!/^\d+$/.test(value) || delay > MAX_DELAY_MS) {
    return fail(
      400,
      "invalid_delay",
      `delay must be a whole number of milliseconds from 0 to ${MAX_DELAY_MS}.`,
      started,
      {
        fields: { delay: `0–${MAX_DELAY_MS}` },
      },
    );
  }
  await new Promise((resolve) => setTimeout(resolve, delay));
  return respond(
    200,
    { data: { requestedDelay: delay, waited: Math.round(performance.now() - started) } },
    started,
  );
}
