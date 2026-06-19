export function handleShopifyWebhook(queue) {
  return async (req, reply) => {
    const topic = req.headers["x-shopify-topic"];
    if (topic === "orders/create") {
      await queue.add("sync-inventory", { source: "shopify", payload: req.body });
    }
    return { received: true };
  };
}
