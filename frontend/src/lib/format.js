const number = new Intl.NumberFormat("en-IN");
const date = (options) => {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...options });
  return (d) => format.format(new Date(d));
};

export const num = (n) => number.format(n);
export const taka = (n) => `৳${number.format(n)}`;
export const dateTime = date({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
export const shortDate = date({ day: "numeric", month: "short" });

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
export const ZONES = { INSIDE_DHAKA: "Inside Dhaka", OUTSIDE_DHAKA: "Outside Dhaka" };
