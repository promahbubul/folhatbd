const number = new Intl.NumberFormat("en-IN");
const date = (options) => {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...options });
  return (d) => format.format(new Date(d));
};

export const num = (n) => number.format(n);
export const taka = (n) => (n < 0 ? `-${taka(-n)}` : `৳${number.format(n)}`);
// ডাটাবেজের দশমিক সংখ্যা "5.000" আকারে আসে
export const qty = (n, unit) => `${number.format(Number(n))} ${unit}`;
export const dateTime = date({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
export const day = date({ weekday: "short", day: "numeric", month: "short" });
export const shortDate = date({ day: "numeric", month: "short" });

// ঢাকার আজকের দিন, "2026-12-21" আকারে
export const today = (plus = 0) => new Date(Date.now() + plus * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
export const slotList = (settings) => (settings?.deliverySlots ?? "").split("\n").map((s) => s.trim()).filter(Boolean);

export const whatsappLink = (phone, text = "") => `https://wa.me/88${phone}?text=${encodeURIComponent(text)}`;

export const ORDER_STATUS = {
  NEW: "New",
  CONFIRMED: "Confirmed",
  SHIPPED: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
export const CUSTOM_STATUS = {
  NEW: "New",
  QUOTED: "Price sent",
  ACCEPTED: "Accepted",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
export const PAYMENT = { COD: "Cash on delivery", BKASH: "bKash", NAGAD: "Nagad", ROCKET: "Rocket", BANK: "Bank transfer" };
export const PAYMENT_STATUS = { UNPAID: "Not paid yet", PENDING: "Check payment", PAID: "Paid", REJECTED: "Not found", REFUNDED: "Refunded" };
export const ACCOUNT_TYPES = { PERSONAL: "Personal (Send Money)", AGENT: "Agent (Cash Out)", MERCHANT: "Merchant (Payment)" };
// ডেলিভারির সময় হাতে যা তুলতে হবে
export const dueOf = (order) => Math.max(0, order.total - order.paidAmount);
export const ROLES = { owner: "Owner", manager: "Order manager", rider: "Delivery person" };
export const EXPENSES = { ADS: "Facebook ads", DELIVERY: "Delivery and transport", PACKAGING: "Packaging", STAFF: "Staff", OTHER: "Other" };
export const ZONES = { INSIDE_DHAKA: "Inside Dhaka", OUTSIDE_DHAKA: "Outside Dhaka" };
