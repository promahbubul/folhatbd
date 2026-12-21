// শুধু দেখানোর জন্য হিসাব। আসল হিসাব সার্ভারে, backend/src/lib/pricing.js-এর সাথে মিল রাখতে হবে।
export const freeFrom = (settings, zone) => (zone === "INSIDE_DHAKA" ? settings.freeInsideDhaka : settings.freeOutsideDhaka);

const saving = ({ type, value, maxDiscount }, subtotal) => {
  if (type === "FIXED") return Math.min(value, subtotal);
  if (type === "PERCENT") return Math.min(Math.floor((subtotal * value) / 100), maxDiscount ?? Infinity);
  return 0;
};

export function priceOrder({ settings, zone, charge, subtotal, coupon }) {
  const limit = freeFrom(settings, zone);
  const isFree = !!limit && subtotal >= limit;
  const active = coupon && subtotal >= coupon.minOrder ? coupon : null;
  const discount = active ? saving(active, subtotal) : 0;
  const delivery = isFree || active?.type === "FREE_DELIVERY" ? 0 : charge;
  return {
    coupon: active,
    discount,
    delivery,
    isFree,
    total: subtotal - discount + delivery,
    toFree: limit && !isFree ? limit - subtotal : 0,
    toCoupon: coupon && !active ? coupon.minOrder - subtotal : 0,
  };
}
