import { Router } from "express";
import { updateOrder, WAITING } from "../lib/orders.js";
import { paginate } from "../lib/paginate.js";
import { prisma } from "../lib/prisma.js";
import { takeStock } from "../lib/stock.js";
import { dayStart, dhakaDay } from "../lib/utils.js";
import * as s from "../schemas/index.js";

// মালিক ও ম্যানেজারের কাজ। কেনা দাম, খরচ ও লাভ শুধু মালিক দেখেন।
export const orderRoutes = Router();

const paramId = (req) => s.id.parse(req.params.id);
const isOwner = (req) => req.user.role === "owner";
const hideCost = (req, { items, cost, ...order }) =>
  isOwner(req) ? { ...order, cost, ...(items && { items }) } : { ...order, ...(items && { items: items.map(({ costPrice: _, ...i }) => i) }) };

const search = ({ q, status }) => ({
  ...(q && { OR: [{ code: { contains: q } }, { phone: { contains: q } }, { customerName: { contains: q } }] }),
  ...(status && { status }),
});

// ---------- ড্যাশবোর্ড ----------
const DAYS = 30;

orderRoutes.get("/stats", async (req, res) => {
  const days = Array.from({ length: DAYS }, (_, i) => dhakaDay(Date.now() - (DAYS - 1 - i) * 86_400_000));
  const since = dayStart(days[0]);

  const [placed, delivered, newOrders, newCustomOrders, unreadMessages, lowStock] = await Promise.all([
    prisma.order.findMany({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } }, select: { createdAt: true, utmSource: true } }),
    isOwner(req) ? prisma.order.findMany({ where: { status: "DELIVERED", deliveredAt: { gte: since } }, include: { items: true } }) : [],
    prisma.order.count({ where: { status: "NEW" } }),
    prisma.customOrder.count({ where: { status: "NEW" } }),
    prisma.message.count({ where: { isRead: false } }),
    prisma.product.findMany({
      where: { stock: { lte: 5 }, isActive: true, preorder: false },
      select: { id: true, name: true, unit: true, stock: true },
      orderBy: { stock: "asc" },
      take: 10,
    }),
  ]);

  const chart = new Map(days.map((date) => [date, { date, orders: 0, sales: 0, profit: 0 }]));
  const bySource = new Map();
  for (const o of placed) {
    const source = o.utmSource ?? "direct";
    bySource.set(source, (bySource.get(source) ?? 0) + 1);
    const row = chart.get(dhakaDay(o.createdAt));
    if (row) row.orders += 1;
  }
  for (const o of delivered) {
    const row = chart.get(dhakaDay(o.deliveredAt));
    if (!row) continue;
    row.sales += o.subtotal;
    row.profit += o.items.reduce((sum, i) => sum + (i.price - i.costPrice) * i.quantity, 0);
  }
  const rows = [...chart.values()];
  const sum = (key) => rows.reduce((total, r) => total + r[key], 0);
  res.json({
    newOrders,
    newCustomOrders,
    unreadMessages,
    ordersToday: rows.at(-1).orders,
    ...(isOwner(req) && {
      today: rows.at(-1),
      month: { orders: sum("orders"), sales: sum("sales"), profit: sum("profit") },
      chart: rows,
      sources: [...bySource].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
    }),
    lowStock,
  });
});

// ---------- অর্ডার ----------
// ভুয়া অর্ডার চেনার জন্য নম্বরটির আগের অর্ডারের হিসাব ও ব্লকের অবস্থা
async function withHistory(orders) {
  const phones = [...new Set(orders.map((o) => o.phone))];
  const [counts, blocked] = await Promise.all([
    prisma.order.groupBy({ by: ["phone", "status"], where: { phone: { in: phones } }, _count: true }),
    prisma.blockedPhone.findMany({ where: { phone: { in: phones } } }),
  ]);
  return orders.map((o) => {
    const own = counts.filter((c) => c.phone === o.phone);
    const count = (status) => own.find((c) => c.status === status)?._count ?? 0;
    return {
      ...o,
      customer: {
        total: own.reduce((n, c) => n + c._count, 0),
        delivered: count("DELIVERED"),
        cancelled: count("CANCELLED"),
        blocked: blocked.some((b) => b.phone === o.phone),
      },
    };
  });
}

orderRoutes.get("/blocked", async (_req, res) => {
  res.json(await prisma.blockedPhone.findMany({ orderBy: { createdAt: "desc" } }));
});
orderRoutes.post("/blocked", async (req, res) => {
  const data = s.blockInput.parse(req.body);
  res.locals.log = `Blocked number ${data.phone}`;
  res.status(201).json(await prisma.blockedPhone.upsert({ where: { phone: data.phone }, create: data, update: data }));
});
orderRoutes.delete("/blocked/:phone", async (req, res) => {
  res.locals.log = `Unblocked number ${req.params.phone}`;
  await prisma.blockedPhone.deleteMany({ where: { phone: req.params.phone } });
  res.status(204).end();
});

const orderInclude = { items: true, rider: { select: { id: true, name: true } } };

orderRoutes.get("/orders", async (req, res) => {
  const { page, date, ...query } = s.orderQuery.parse(req.query);
  const result = await paginate(prisma.order, page, { where: { ...search(query), ...(date && { deliveryDate: date }) }, include: orderInclude });
  res.json({ ...result, items: (await withHistory(result.items)).map((o) => hideCost(req, o)) });
});
// প্রিন্টের জন্য: ?ids=1,2,3
orderRoutes.get("/orders/print", async (req, res) => {
  const ids = String(req.query.ids ?? "").split(",").slice(0, 100).map((v) => s.id.parse(v));
  const orders = await prisma.order.findMany({ where: { id: { in: ids } }, include: orderInclude, orderBy: { id: "asc" } });
  res.json(orders.map((o) => hideCost(req, o)));
});
orderRoutes.patch("/orders/:id", async (req, res) => {
  const { order, log } = await updateOrder(paramId(req), s.orderPatch.parse(req.body));
  res.locals.log = log;
  res.json(hideCost(req, order));
});

orderRoutes.get("/custom-orders", async (req, res) => {
  const { page, ...query } = s.customOrderQuery.parse(req.query);
  const result = await paginate(prisma.customOrder, page, { where: search(query) });
  res.json({ ...result, items: (await withHistory(result.items)).map((o) => hideCost(req, o)) });
});
orderRoutes.patch("/custom-orders/:id", async (req, res) => {
  const id = paramId(req);
  const { cost, ...data } = s.customOrderPatch.parse(req.body);
  const before = await prisma.customOrder.findUniqueOrThrow({ where: { id } });
  const moved = data.status && data.status !== before.status;
  const order = await prisma.customOrder.update({
    where: { id },
    data: { ...data, ...(isOwner(req) && { cost }), ...(moved && { deliveredAt: data.status === "DELIVERED" ? new Date() : null }) },
  });
  res.locals.log = `Custom order ${order.code}: ${moved ? `${before.status} → ${order.status}`.toLowerCase() : "details updated"}`;
  res.json(hideCost(req, order));
});

orderRoutes.get("/riders", async (_req, res) => {
  res.json(
    await prisma.user.findMany({
      where: { role: { in: ["owner", "manager", "rider"] }, NOT: { banned: true } },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  );
});

orderRoutes.get("/messages", async (req, res) => {
  const { page } = s.pageQuery.parse(req.query);
  res.json(await paginate(prisma.message, page));
});
orderRoutes.patch("/messages/:id", async (req, res) => {
  const message = await prisma.message.update({ where: { id: paramId(req) }, data: { isRead: true } });
  res.locals.log = `Read the message from ${message.name}`;
  res.json(message);
});
orderRoutes.delete("/messages/:id", async (req, res) => {
  const message = await prisma.message.delete({ where: { id: paramId(req) } });
  res.locals.log = `Deleted the message from ${message.name}`;
  res.status(204).end();
});

// ---------- কেনার তালিকা ----------
// হাতে আছে = stock + এখনো না পাঠানো অর্ডার (stock থেকে অর্ডার আগেই বাদ যায়)
orderRoutes.get("/buying", async (req, res) => {
  const { until } = s.buyingQuery.parse(req.query);
  const [items, customOrders] = await Promise.all([
    prisma.orderItem.findMany({
      where: { productId: { not: null }, order: { status: { in: WAITING } } },
      include: { product: true, order: { select: { status: true, deliveryDate: true } } },
    }),
    prisma.customOrder.findMany({
      where: { status: "ACCEPTED" },
      select: { id: true, code: true, details: true, customerName: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const rows = new Map();
  for (const { product: p, order, ...i } of items) {
    if (!rows.has(p.id))
      rows.set(p.id, { id: p.id, name: p.name, unit: p.unit, unitCost: p.unitCost.toNumber(), onHand: p.stock.toNumber(), confirmed: 0, unconfirmed: 0, packs: {} });
    const row = rows.get(p.id);
    const quantity = i.size.toNumber() * i.quantity;
    row.onHand += quantity;
    if (until && order.deliveryDate && order.deliveryDate > new Date(until)) continue;
    if (order.status === "CONFIRMED") {
      row.confirmed += quantity;
      row.packs[i.label] = (row.packs[i.label] ?? 0) + i.quantity;
    } else row.unconfirmed += quantity;
  }
  const round = (n) => Math.round(n * 1000) / 1000;
  const fruits = [...rows.values()]
    .map(({ unitCost, onHand, confirmed, unconfirmed, packs, ...r }) => {
      const buy = Math.max(0, round(confirmed - onHand));
      return {
        ...r,
        onHand: round(onHand),
        confirmed: round(confirmed),
        unconfirmed: round(unconfirmed),
        packs: Object.entries(packs).map(([label, count]) => ({ label, count })),
        buy,
        buyWithNew: Math.max(0, round(confirmed + unconfirmed - onHand)),
        ...(isOwner(req) && { estimate: Math.round(buy * unitCost) }),
      };
    })
    .filter((r) => r.confirmed || r.unconfirmed)
    .sort((a, b) => b.buyWithNew - a.buyWithNew || a.name.localeCompare(b.name, "bn"));
  res.json({ fruits, customOrders });
});

// ---------- নষ্ট ফল ----------
orderRoutes.get("/stock", async (_req, res) => {
  res.json(await prisma.product.findMany({ select: { id: true, name: true, unit: true, stock: true, isActive: true }, orderBy: [{ isActive: "desc" }, { name: "asc" }] }));
});
orderRoutes.get("/wastes", async (req, res) => {
  const { page } = s.pageQuery.parse(req.query);
  const result = await paginate(prisma.waste, page, { orderBy: [{ date: "desc" }, { id: "desc" }] });
  res.json({ ...result, items: result.items.map((w) => hideCost(req, w)) });
});
orderRoutes.post("/wastes", async (req, res) => {
  const { productId, quantity, ...data } = s.wasteInput.parse(req.body);
  const waste = await prisma.$transaction(async (tx) => {
    const p = await tx.product.findUniqueOrThrow({ where: { id: productId } });
    await takeStock(tx, p.id, quantity, p.name, { allowPreorder: false });
    return tx.waste.create({
      data: { ...data, productId, quantity, productName: p.name, unit: p.unit, cost: Math.round(p.unitCost.mul(quantity).toNumber()) },
    });
  });
  res.locals.log = `Wastage: ${waste.productName}, ${quantity} ${waste.unit}`;
  res.status(201).json(hideCost(req, waste));
});

