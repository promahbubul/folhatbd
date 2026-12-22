import { fromNodeHeaders } from "better-auth/node";
import { Router } from "express";
import { auth } from "../lib/auth.js";
import { paginate } from "../lib/paginate.js";
import { prisma } from "../lib/prisma.js";
import { addPurchased, removePurchased } from "../lib/stock.js";
import { addDays, dayStart, HttpError } from "../lib/utils.js";
import * as s from "../schemas/index.js";

// শুধু মালিক: ক্রয়, খরচ, লাভের হিসাব ও কর্মচারী
export const businessRoutes = Router();

const paramId = (req) => s.id.parse(req.params.id);
const byDate = [{ date: "desc" }, { id: "desc" }];

// ---------- ক্রয় ----------
businessRoutes.get("/purchases", async (req, res) => {
  const { cursor, limit } = s.pageQuery.parse(req.query);
  res.json(await paginate(prisma.purchase, { cursor, limit }, { orderBy: byDate, include: { items: true } }));
});
businessRoutes.get("/suppliers", async (_req, res) => {
  const rows = await prisma.purchase.findMany({ distinct: ["supplier"], select: { supplier: true }, orderBy: { supplier: "asc" } });
  res.json(rows.map((r) => r.supplier));
});
businessRoutes.post("/purchases", async (req, res) => {
  const { items, ...data } = s.purchaseInput.parse(req.body);
  const total = items.reduce((sum, i) => sum + i.total, 0);
  const purchase = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, components: { none: {} } } });
    const rows = [];
    for (const i of items.toSorted((a, b) => a.productId - b.productId)) {
      const p = products.find((x) => x.id === i.productId);
      if (!p) throw new HttpError(400, "Choose a fruit in every row");
      // গাড়ি ভাড়া দামের অনুপাতে প্রতিটি ফলে ভাগ হয়
      const cost = (i.total + (data.transport * i.total) / total).toFixed(2);
      await addPurchased(tx, p.id, i.quantity, cost);
      rows.push({ ...i, cost, productName: p.name, unit: p.unit });
    }
    return tx.purchase.create({ data: { ...data, total, items: { create: rows } }, include: { items: true } });
  });
  res.locals.log = `Purchase from ${purchase.supplier}: ৳${total + purchase.transport}`;
  res.status(201).json(purchase);
});
businessRoutes.delete("/purchases/:id", async (req, res) => {
  const id = paramId(req);
  const purchase = await prisma.$transaction(async (tx) => {
    const old = await tx.purchase.findUniqueOrThrow({ where: { id }, include: { items: { orderBy: { productId: "asc" } } } });
    await tx.purchase.delete({ where: { id } });
    for (const item of old.items) await removePurchased(tx, item);
    return old;
  });
  res.locals.log = `Deleted the purchase from ${purchase.supplier}: ৳${purchase.total + purchase.transport}`;
  res.status(204).end();
});

businessRoutes.delete("/wastes/:id", async (req, res) => {
  const id = paramId(req);
  await prisma.$transaction(async (tx) => {
    const w = await tx.waste.delete({ where: { id } });
    if (w.productId) await tx.product.update({ where: { id: w.productId }, data: { stock: { increment: w.quantity } } });
    res.locals.log = `Deleted wastage: ${w.productName}, ${w.quantity} ${w.unit}`;
  });
  res.status(204).end();
});

// ---------- খরচ ----------
businessRoutes.get("/expenses", async (req, res) => {
  const { cursor, limit } = s.pageQuery.parse(req.query);
  res.json(await paginate(prisma.expense, { cursor, limit }, { orderBy: byDate }));
});
businessRoutes.post("/expenses", async (req, res) => {
  const data = s.expenseInput.parse(req.body);
  res.locals.log = `Added expense: ${data.category.toLowerCase()}, ৳${data.amount}`;
  res.status(201).json(await prisma.expense.create({ data }));
});
businessRoutes.put("/expenses/:id", async (req, res) => {
  const data = s.expenseInput.parse(req.body);
  res.locals.log = `Updated expense: ${data.category.toLowerCase()}, ৳${data.amount}`;
  res.json(await prisma.expense.update({ where: { id: paramId(req) }, data }));
});
businessRoutes.delete("/expenses/:id", async (req, res) => {
  const e = await prisma.expense.delete({ where: { id: paramId(req) } });
  res.locals.log = `Deleted expense: ${e.category.toLowerCase()}, ৳${e.amount}`;
  res.status(204).end();
});

// ---------- আসল লাভ ----------
businessRoutes.get("/report", async (req, res) => {
  const { from, to } = s.reportQuery.parse(req.query);
  const deliveredAt = { gte: dayStart(from), lt: dayStart(addDays(to, 1)) };
  const date = { gte: new Date(from), lte: new Date(to) };
  const [orders, customOrders, wastes, expenses, purchases] = await Promise.all([
    prisma.order.findMany({ where: { status: "DELIVERED", deliveredAt }, include: { items: { include: { product: { select: { unit: true } } } } } }),
    prisma.customOrder.findMany({ where: { status: "DELIVERED", deliveredAt } }),
    prisma.waste.findMany({ where: { date } }),
    prisma.expense.groupBy({ by: ["category"], where: { date }, _sum: { amount: true } }),
    prisma.purchase.aggregate({ where: { date }, _sum: { total: true, transport: true } }),
  ]);

  const fruits = new Map();
  const fruit = (id, name, unit) => {
    const key = id ?? name;
    if (!fruits.has(key)) fruits.set(key, { name, unit, quantity: 0, sales: 0, cost: 0, waste: 0 });
    return fruits.get(key);
  };
  for (const i of orders.flatMap((o) => o.items)) {
    const row = fruit(i.productId, i.productName, i.product?.unit ?? "");
    row.quantity += i.size.toNumber() * i.quantity;
    row.sales += i.price * i.quantity;
    row.cost += i.costPrice * i.quantity;
  }
  for (const w of wastes) fruit(w.productId, w.productName, w.unit).waste += w.cost;

  const add = (rows, key) => rows.reduce((n, r) => n + (r[key] ?? 0), 0);
  const rows = [...fruits.values()].map((r) => ({ ...r, quantity: Math.round(r.quantity * 1000) / 1000, profit: r.sales - r.cost - r.waste }));
  const costs = Object.fromEntries(expenses.map((e) => [e.category, e._sum.amount]));
  const income = { fruit: add(orders, "subtotal"), delivery: add(orders, "deliveryCharge"), custom: add(customOrders, "quotedPrice"), discount: -add(orders, "discount") };
  const spent = { fruit: add(rows, "cost"), custom: add(customOrders, "cost"), waste: add(wastes, "cost"), ...costs };
  const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  res.json({
    orders: orders.length,
    income,
    spent,
    profit: total(income) - total(spent),
    purchased: (purchases._sum.total ?? 0) + (purchases._sum.transport ?? 0),
    // এগুলোর খরচ লেখা নেই, তাই লাভ বেশি দেখাতে পারে
    missingCost: orders.flatMap((o) => o.items).filter((i) => !i.costPrice).length + customOrders.filter((o) => o.cost == null).length,
    fruits: rows.sort((a, b) => b.profit - a.profit),
  });
});

// ---------- কোন অ্যাডে কত লাভ ----------
// যেদিন অর্ডার এসেছে সেই দিন ধরে, কারণ অ্যাডের খরচও সেই দিনের
businessRoutes.get("/ads", async (req, res) => {
  const { from, to } = s.reportQuery.parse(req.query);
  const [orders, spends] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: dayStart(from), lt: dayStart(addDays(to, 1)) } },
      select: {
        status: true, subtotal: true, discount: true, utmSource: true, utmCampaign: true, landing: true,
        items: { select: { price: true, costPrice: true, quantity: true } },
      },
    }),
    prisma.expense.groupBy({ by: ["campaign"], where: { category: "ADS", date: { gte: new Date(from), lte: new Date(to) } }, _sum: { amount: true } }),
  ]);

  const group = (rows, key, base) => {
    if (!rows.has(key)) rows.set(key, { ...base, placed: 0, open: 0, cancelled: 0, delivered: 0, sales: 0, profit: 0, spend: 0 });
    return rows.get(key);
  };
  const count = (row, o) => {
    row.placed += 1;
    if (o.status === "CANCELLED") row.cancelled += 1;
    else if (o.status !== "DELIVERED") row.open += 1;
    else {
      row.delivered += 1;
      row.sales += o.subtotal - o.discount;
      row.profit += o.items.reduce((n, i) => n + (i.price - i.costPrice) * i.quantity, 0) - o.discount;
    }
  };
  const byName = (name) => `campaign:${name.trim().toLowerCase()}`;
  const campaigns = new Map();
  const landings = new Map();
  for (const o of orders) {
    const { utmCampaign: campaign, utmSource: source } = o;
    count(group(campaigns, campaign ? byName(campaign) : `source:${source ?? ""}`, { campaign, source }), o);
    if (o.landing) count(group(landings, o.landing, { landing: o.landing }), o);
  }
  let unmatchedSpend = 0;
  for (const { campaign, _sum } of spends) {
    if (campaign) group(campaigns, byName(campaign), { campaign, source: null }).spend += _sum.amount;
    else unmatchedSpend += _sum.amount;
  }
  const list = (rows) => [...rows.values()].map((r) => ({ ...r, net: r.profit - r.spend })).sort((a, b) => b.net - a.net || b.placed - a.placed);
  res.json({ campaigns: list(campaigns), landings: list(landings), unmatchedSpend });
});
// খরচ লেখার সময় নাম বেছে নেওয়ার জন্য
businessRoutes.get("/campaigns", async (_req, res) => {
  const rows = await prisma.order.findMany({
    where: { utmCampaign: { not: null } },
    distinct: ["utmCampaign"],
    select: { utmCampaign: true },
    orderBy: { utmCampaign: "asc" },
  });
  res.json(rows.map((r) => r.utmCampaign));
});

// ---------- কর্মচারী ----------
businessRoutes.get("/staff", async (_req, res) => {
  res.json(await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, banned: true }, orderBy: { createdAt: "asc" } }));
});
businessRoutes.post("/staff", async (req, res) => {
  const body = s.staffInput.parse(req.body);
  const { user } = await auth.api.createUser({ body, headers: fromNodeHeaders(req.headers) });
  res.locals.log = `Added staff: ${user.name} (${body.role})`;
  res.status(201).json({ id: user.id });
});
businessRoutes.patch("/staff/:id", async (req, res) => {
  const userId = req.params.id;
  const { role, banned, password } = s.staffPatch.parse(req.body);
  if (userId === req.user.id) throw new HttpError(400, "Change your own account from My account");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const headers = fromNodeHeaders(req.headers);
  const done = [];
  if (role) {
    await auth.api.setRole({ body: { userId, role }, headers });
    done.push(`role is now ${role}`);
  }
  if (password) {
    await auth.api.setUserPassword({ body: { userId, newPassword: password }, headers });
    await auth.api.revokeUserSessions({ body: { userId }, headers });
    done.push("new password");
  }
  if (banned !== undefined) {
    await auth.api[banned ? "banUser" : "unbanUser"]({ body: { userId }, headers });
    done.push(banned ? "login turned off" : "login turned on");
  }
  res.locals.log = `Staff ${user.name}: ${done.join(", ")}`;
  res.json({ ok: true });
});

businessRoutes.get("/activity", async (req, res) => {
  const { cursor, limit } = s.pageQuery.parse(req.query);
  res.json(await paginate(prisma.activity, { cursor, limit }));
});
