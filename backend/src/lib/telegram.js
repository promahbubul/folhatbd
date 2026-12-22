import { env } from "./env.js";
import { PAYMENT_NAMES } from "./payments.js";

const taka = (n) => `৳${n.toLocaleString("en-IN")}`;

// মেসেজ না গেলেও অর্ডার আটকায় না, শুধু লগে লেখা থাকে
async function send(text) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text.slice(0, 4000) }),
    });
    if (!res.ok) console.error("Telegram error:", res.status, await res.text());
  } catch (err) {
    console.error("Telegram error:", err.name); // err.message-এ টোকেনসহ URL থাকতে পারে
  }
}

export const notifyOrder = (o) =>
  send(
    [
      `New order ${o.code}: ${taka(o.total)}`,
      ...o.items.map((i) => `• ${i.productName}, ${i.label} × ${i.quantity}`),
      o.couponCode && `Coupon: ${o.couponCode} (${o.discount ? `-${taka(o.discount)}` : "free delivery"})`,
      o.paymentMethod !== "COD" && `Paying by ${PAYMENT_NAMES[o.paymentMethod]}`,
      "",
      o.customerName,
      o.phone,
      o.area ? `${o.address} (${o.area})` : o.address,
      o.deliveryDate && `Deliver on: ${o.deliveryDate.toISOString().slice(0, 10)}`,
      o.deliverySlot && `Time: ${o.deliverySlot}`,
      o.note && `Note: ${o.note}`,
      o.utmSource && `Source: ${[o.utmSource, o.utmCampaign].filter(Boolean).join(", ")}`,
      `${env.FRONTEND_URL}/admin/orders`,
    ]
      .filter((line) => line != null && line !== false)
      .join("\n"),
  );

export const notifyPayment = (o) =>
  send(`Payment to check: ${o.code}, ${taka(o.total)}\n${PAYMENT_NAMES[o.paymentMethod]} to ${o.paidTo}\nTransaction ID: ${o.trxId}\nSent from: ${o.paidFrom}\n\n${o.customerName}\n${o.phone}\n${env.FRONTEND_URL}/admin/orders?status=PAYMENT`);

export const notifyCustomOrder = (o) =>
  send(`Custom order ${o.code}\n${o.details}\n\n${o.customerName}\n${o.phone}\n${env.FRONTEND_URL}/admin/custom-orders`);

export const notifyMessage = (m) => send(`New message\n${m.body}\n\n${m.name}\n${m.phone}`);
