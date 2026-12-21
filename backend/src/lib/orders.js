import { prisma } from "./prisma.js";
import { getSettings, HttpError, orderCode } from "./utils.js";

// stock >= quantity শর্তসহ এক কুয়েরিতে কমে, তাই একসাথে দুজন অর্ডার করলেও স্টক মাইনাস হয় না।
async function takeStock(tx, variantId, quantity, name) {
  const { count } = await tx.variant.updateMany({
    where: { id: variantId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
  if (!count) throw new HttpError(409, `Sorry, we don't have that much "${name}" in stock`);
}

export async function assertNotBlocked(phone) {
  if (await prisma.blockedPhone.findUnique({ where: { phone } }))
    throw new HttpError(403, "We can't take online orders from this number. Please contact us.");
}

export async function createOrder({ items, customerName, phone, address, zone, note, utmSource, utmCampaign }) {
  await assertNotBlocked(phone);
  const settings = await getSettings();
  const quantities = new Map();
  for (const i of items) quantities.set(i.variantId, (quantities.get(i.variantId) ?? 0) + i.quantity);
  // সব অর্ডার একই ক্রমে সারি লক করে, তাই deadlock-এর ঝুঁকি কমে
  const ids = [...quantities.keys()].sort((a, b) => a - b);

  return prisma.$transaction(async (tx) => {
    const variants = await tx.variant.findMany({
      where: { id: { in: ids }, isActive: true, product: { isActive: true, category: { isActive: true } } },
      include: { product: true },
      orderBy: { id: "asc" },
    });
    if (variants.length !== ids.length) throw new HttpError(409, "Something in your cart is no longer available");

    for (const v of variants) await takeStock(tx, v.id, quantities.get(v.id), `${v.product.name} (${v.label})`);

    const subtotal = variants.reduce((sum, v) => sum + v.price * quantities.get(v.id), 0);
    const deliveryCharge = zone === "INSIDE_DHAKA" ? settings.deliveryInsideDhaka : settings.deliveryOutsideDhaka;

    return tx.order.create({
      data: {
        code: orderCode(),
        customerName,
        phone,
        address,
        zone,
        note,
        utmSource,
        utmCampaign,
        subtotal,
        deliveryCharge,
        total: subtotal + deliveryCharge,
        items: {
          create: variants.map((v) => ({
            variantId: v.id,
            productName: v.product.name,
            label: v.label,
            price: v.price,
            costPrice: v.costPrice,
            quantity: quantities.get(v.id),
          })),
        },
      },
      include: { items: true },
    });
  });
}

export async function updateOrder(id, { status, adminNote }) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { items: { orderBy: { variantId: "asc" } } },
    });

    if (status && status !== order.status) {
      const { count } = await tx.order.updateMany({ where: { id, status: order.status }, data: { status } });
      if (!count) throw new HttpError(409, "This order was just changed. Refresh the page.");

      // বাতিল হলে স্টক ফেরত যায়, বাতিল থেকে ফেরালে আবার কমে
      const items = order.items.filter((i) => i.variantId);
      if (status === "CANCELLED") {
        for (const i of items)
          await tx.variant.updateMany({ where: { id: i.variantId }, data: { stock: { increment: i.quantity } } });
      } else if (order.status === "CANCELLED") {
        for (const i of items) await takeStock(tx, i.variantId, i.quantity, `${i.productName} (${i.label})`);
      }
    }
    return tx.order.update({ where: { id }, data: { adminNote }, include: { items: true } });
  });
}
