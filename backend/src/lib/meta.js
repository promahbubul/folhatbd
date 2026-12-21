import { createHash } from "node:crypto";
import { env } from "./env.js";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

// Pixel আর এখানে একই event_id (অর্ডার কোড), তাই Meta একবারই গোনে।
export async function sendPurchaseEvent(order, { ip, userAgent, fbp, fbc }) {
  if (!env.META_PIXEL_ID || !env.META_ACCESS_TOKEN) return;
  try {
    const res = await fetch(`https://graph.facebook.com/${env.META_API_VERSION}/${env.META_PIXEL_ID}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.META_ACCESS_TOKEN}` },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        ...(env.META_TEST_EVENT_CODE && { test_event_code: env.META_TEST_EVENT_CODE }),
        data: [
          {
            event_name: "Purchase",
            event_time: Math.floor(order.createdAt.getTime() / 1000),
            event_id: order.code,
            action_source: "website",
            event_source_url: `${env.FRONTEND_URL}/checkout`,
            user_data: {
              ph: [sha256(`88${order.phone}`)],
              client_ip_address: ip,
              client_user_agent: userAgent,
              ...(fbp && { fbp }),
              ...(fbc && { fbc }),
            },
            custom_data: {
              currency: "BDT",
              value: order.total,
              content_type: "product",
              contents: order.items.map((i) => ({ id: String(i.variantId), quantity: i.quantity, item_price: i.price })),
            },
          },
        ],
      }),
    });
    if (!res.ok) console.error("Meta CAPI error:", res.status, await res.text());
  } catch (err) {
    console.error("Meta CAPI error:", err.message);
  }
}
