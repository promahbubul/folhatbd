import { dhakaDay, HttpError } from "./utils.js";

const saving = ({ type, value, maxDiscount }, subtotal) => {
  if (type === "FIXED") return Math.min(value, subtotal);
  if (type === "PERCENT") return Math.min(Math.floor((subtotal * value) / 100), maxDiscount ?? Infinity);
  return 0;
};

// কুপনটি এখন চলে কি না। একই নম্বরে একবারের নিয়ম phone থাকলে দেখা হয়।
export async function findCoupon(db, code, phone) {
  const coupon = await db.coupon.findUnique({ where: { code } });
  const today = dhakaDay();
  const day = (date) => date.toISOString().slice(0, 10);
  if (!coupon?.isActive || (coupon.startsOn && day(coupon.startsOn) > today)) throw new HttpError(409, "This coupon code isn't valid");
  if (coupon.endsOn && day(coupon.endsOn) < today) throw new HttpError(409, "This coupon has expired");
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new HttpError(409, "This coupon has been fully used");
  if (phone && coupon.oncePerPhone && (await db.order.count({ where: { couponCode: code, phone, status: { not: "CANCELLED" } } })))
    throw new HttpError(409, "You have already used this coupon");
  return coupon;
}

// ফ্রি ডেলিভারির সীমা কুপনের ছাড়ের আগের দামে ধরা হয়
export function priceOrder({ settings, area, zone, subtotal, coupon }) {
  const [charge, freeFrom] =
    zone === "INSIDE_DHAKA"
      ? [settings.deliveryInsideDhaka, settings.freeInsideDhaka]
      : [settings.deliveryOutsideDhaka, settings.freeOutsideDhaka];
  const normal = freeFrom && subtotal >= freeFrom ? 0 : (area?.charge ?? charge);
  if (coupon && subtotal < coupon.minOrder) throw new HttpError(409, `This coupon needs an order of at least ৳${coupon.minOrder}`);

  const discount = coupon ? saving(coupon, subtotal) : 0;
  const deliveryCharge = coupon?.type === "FREE_DELIVERY" ? 0 : normal;
  // কোনো সুবিধা না দিলে কুপনটি খরচ হয় না
  const couponCode = discount || deliveryCharge < normal ? coupon.code : null;
  return { couponCode, discount, deliveryCharge, total: subtotal - discount + deliveryCharge };
}

// সীমার শর্তসহ এক কুয়েরিতে বাড়ে, তাই একসাথে অনেকে নিলেও সীমা পার হয় না
export async function claimCoupon(tx, { code, usageLimit }) {
  const { count } = await tx.coupon.updateMany({
    where: { code, ...(usageLimit && { usedCount: { lt: usageLimit } }) },
    data: { usedCount: { increment: 1 } },
  });
  if (!count) throw new HttpError(409, "This coupon has been fully used");
}

// অর্ডার বাতিল হলে -1, বাতিল থেকে ফেরালে +1
export const recountCoupon = (tx, code, change) =>
  tx.coupon.updateMany({ where: { code, ...(change < 0 && { usedCount: { gt: 0 } }) }, data: { usedCount: { increment: change } } });
