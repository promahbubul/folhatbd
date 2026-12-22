import { prisma } from "./prisma.js";
import { claimCoupon, findCoupon, priceOrder, recountCoupon } from "./pricing.js";
import { itemParts, liveCategory, packCost, partsOf, perProduct, takeStock, withParts } from "./stock.js";
import { getSettings, HttpError, orderCode, slotList } from "./utils.js";

export async function assertNotBlocked(phone) {
  if (await prisma.blockedPhone.findUnique({ where: { phone } }))
    throw new HttpError(403, "We can't take online orders from this number. Please contact us.");
}

export async function createOrder({ items, areaId, zone, deliveryDate, deliverySlot, coupon: code, fbp: _fbp, fbc: _fbc, ...customer }) {
  await assertNotBlocked(customer.phone);
  const settings = await getSettings();
  const area = areaId ? await prisma.deliveryArea.findFirst({ where: { id: areaId, zone, isActive: true } }) : null;
  if (areaId && !area) throw new HttpError(409, "This delivery area has changed. Please choose it again.");
  if (deliverySlot && !slotList(settings).includes(deliverySlot))
    throw new HttpError(409, "This delivery time has changed. Please choose it again.");

  if (customer.paymentMethod !== "COD" && !(await prisma.paymentMethod.count({ where: { type: customer.paymentMethod, isActive: true } })))
    throw new HttpError(409, "This way to pay is not available now. Please choose another.");

  const quantities = new Map();
  for (const i of items) quantities.set(i.variantId, (quantities.get(i.variantId) ?? 0) + i.quantity);
  const ids = [...quantities.keys()];

  return prisma.$transaction(async (tx) => {
    const variants = await tx.variant.findMany({
      where: { id: { in: ids }, isActive: true, price: { gt: 0 }, product: { isActive: true, category: liveCategory } },
      include: { product: { include: withParts } },
      orderBy: { id: "asc" },
    });
    if (variants.length !== ids.length) throw new HttpError(409, "Something in your cart is no longer available");

    const parts = new Map(variants.map((v) => [v.id, partsOf(v.product, v.size)]));
    const wanted = variants.flatMap((v) =>
      parts.get(v.id).map(({ product, quantity }) => ({ productId: product.id, name: product.name, quantity: quantity.mul(quantities.get(v.id)) })),
    );
    for (const w of perProduct(wanted)) await takeStock(tx, w.productId, w.quantity, w.name);

    const subtotal = variants.reduce((sum, v) => sum + v.price * quantities.get(v.id), 0);
    const coupon = code ? await findCoupon(tx, code, customer.phone) : null;
    const price = priceOrder({ settings, area, zone, subtotal, coupon });
    if (price.couponCode) await claimCoupon(tx, coupon);

    return tx.order.create({
      data: {
        ...customer,
        code: orderCode(),
        zone,
        area: area?.name,
        deliveryDate,
        deliverySlot,
        subtotal,
        ...price,
        items: {
          create: variants.map((v) => ({
            variantId: v.id,
            productId: v.productId,
            productName: v.product.name,
            label: v.label,
            size: v.size,
            price: v.price,
            costPrice: packCost(parts.get(v.id)),
            ...(v.product.components.length && {
              uses: parts.get(v.id).map(({ product, quantity }) => ({ productId: product.id, name: product.name, quantity: quantity.toNumber() })),
            }),
            quantity: quantities.get(v.id),
          })),
        },
      },
      include: { items: true },
    });
  });
}

// মাল এখনো দোকানে আছে এমন অবস্থা
export const WAITING = ["NEW", "CONFIRMED"];
const SENT = ["SHIPPED", "DELIVERED"];
export const STATUS_NAMES = { NEW: "New", CONFIRMED: "Confirmed", SHIPPED: "On the way", DELIVERED: "Delivered", CANCELLED: "Cancelled" };

// { order, log }: log হলো কাজের রেকর্ডের লেখা
export async function updateOrder(id, { status, ...data }) {
  if (data.riderId) {
    const rider = await prisma.user.findFirst({ where: { id: data.riderId, NOT: { banned: true } } });
    if (!rider) throw new HttpError(400, "Choose a delivery person");
  }
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    let log = `Order ${order.code}: details updated`;

    if (status && status !== order.status) {
      const deliveredAt = status === "DELIVERED" ? new Date() : null;
      const { count } = await tx.order.updateMany({ where: { id, status: order.status }, data: { status, deliveredAt } });
      if (!count) throw new HttpError(409, "This order was just changed. Refresh the page.");
      log = `Order ${order.code}: ${STATUS_NAMES[order.status]} → ${STATUS_NAMES[status]}`;

      // বাতিল হলে স্টক ফেরত যায়, বাতিল থেকে ফেরালে আবার কমে
      const parts = order.items.map(itemParts);
      const products = new Map((await tx.product.findMany({ where: { id: { in: parts.flat().map((p) => p.productId) } } })).map((p) => [p.id, p]));
      const totals = perProduct(order.items.flatMap((i, n) => parts[n].map((p) => ({ ...p, quantity: p.quantity.mul(i.quantity) })))).filter((t) => products.has(t.productId));
      if (status === "CANCELLED") {
        for (const t of totals) await tx.product.update({ where: { id: t.productId }, data: { stock: { increment: t.quantity } } });
      } else if (order.status === "CANCELLED") {
        for (const t of totals) await takeStock(tx, t.productId, t.quantity, t.name);
      }
      if (order.couponCode && status === "CANCELLED") await recountCoupon(tx, order.couponCode, -1);
      else if (order.couponCode && order.status === "CANCELLED") await recountCoupon(tx, order.couponCode, 1);

      // মাল অনেক সময় অর্ডারের পরে কেনা হয়, তাই পাঠানোর সময়ের কেনা দামটাই আসল
      if (SENT.includes(status) && !SENT.includes(order.status)) {
        for (const [n, i] of order.items.entries()) {
          const now = parts[n].map((p) => ({ product: products.get(p.productId), quantity: p.quantity }));
          if (now.length && now.every((p) => p.product?.unitCost.gt(0)))
            await tx.orderItem.update({ where: { id: i.id }, data: { costPrice: packCost(now) } });
        }
      }
    }
    return { order: await tx.order.update({ where: { id }, data, include: { items: true } }), log };
  });
}
