import { z } from "zod";

const StripeEvent = z.object({
  type: z.string(),
  data: z.object({ object: z.record(z.unknown()) }),
});

export function handleStripeWebhook(queue) {
  return async (req, reply) => {
    const parsed = StripeEvent.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid" });

    if (parsed.data.type === "checkout.session.completed") {
      await queue.add("sync-inventory", { source: "stripe", payload: parsed.data });
    }
    return { received: true };
  };
}
