import Fastify from "fastify";
import { Queue } from "bullmq";
import { handleStripeWebhook } from "./handlers/stripe.js";
import { handleShopifyWebhook } from "./handlers/shopify.js";

const app = Fastify({ logger: true });
const inventoryQueue = new Queue("inventory-sync", { connection: { host: "127.0.0.1" } });

app.post("/webhooks/stripe", handleStripeWebhook(inventoryQueue));
app.post("/webhooks/shopify", handleShopifyWebhook(inventoryQueue));
app.get("/health", async () => ({ ok: true }));

app.listen({ port: 3099, host: "0.0.0.0" });
