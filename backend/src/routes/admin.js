import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import sharp from "sharp";
import { updateOrder } from "../lib/orders.js";
import { prisma } from "../lib/prisma.js";
import { getSettings, HttpError, uploadDir } from "../lib/utils.js";
import { requireAdmin } from "../middleware/index.js";
import * as s from "../schemas/index.js";

export const adminRoutes = Router();
adminRoutes.use(requireAdmin);

const PAGE_SIZE = 20;
const paramId = (req) => s.id.parse(req.params.id);

async function paginate(model, { page, q, status }, extra = {}) {
  const where = {
    ...(q && { OR: [{ code: { contains: q } }, { phone: { contains: q } }, { customerName: { contains: q } }] }),
    ...(status && { status }),
  };
  const [items, total] = await Promise.all([
    model.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, ...extra }),
    model.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

// ---------- ড্যাশবোর্ড ----------
const DAYS = 30;
const dhakaDay = (date) => new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

adminRoutes.get("/stats", async (_req, res) => {
  const days = Array.from({ length: DAYS }, (_, i) => dhakaDay(Date.now() - (DAYS - 1 - i) * 86_400_000));
  const since = new Date(`${days[0]}T00:00:00+06:00`);

  const [orders, newOrders, newCustomOrders, unreadMessages, lowStock] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since }, status: { not: "CANCELLED" } },
      include: { items: true },
    }),
    prisma.order.count({ where: { status: "NEW" } }),
    prisma.customOrder.count({ where: { status: "NEW" } }),
    prisma.message.count({ where: { isRead: false } }),
    prisma.variant.findMany({
      where: { stock: { lte: 5 }, isActive: true, product: { isActive: true } },
      select: { id: true, label: true, stock: true, product: { select: { name: true } } },
      orderBy: { stock: "asc" },
      take: 10,
    }),
  ]);

  const chart = new Map(days.map((date) => [date, { date, orders: 0, sales: 0, profit: 0 }]));
  const bySource = new Map();
  for (const o of orders) {
    const source = o.utmSource ?? "direct";
    bySource.set(source, (bySource.get(source) ?? 0) + 1);
    const row = chart.get(dhakaDay(o.createdAt));
    if (!row) continue;
    row.orders += 1;
    // বিক্রি ও লাভ শুধু ডেলিভারি সম্পন্ন অর্ডার থেকে, ডেলিভারি চার্জ বাদে
    if (o.status === "DELIVERED") {
      row.sales += o.subtotal;
      row.profit += o.items.reduce((sum, i) => sum + (i.price - i.costPrice) * i.quantity, 0);
    }
  }
  const rows = [...chart.values()];
  const sum = (key) => rows.reduce((total, r) => total + r[key], 0);
  res.json({
    newOrders,
    newCustomOrders,
    unreadMessages,
    today: rows.at(-1),
    month: { orders: sum("orders"), sales: sum("sales"), profit: sum("profit") },
    chart: rows,
    sources: [...bySource].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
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

adminRoutes.get("/blocked", async (_req, res) => {
  res.json(await prisma.blockedPhone.findMany({ orderBy: { createdAt: "desc" } }));
});
adminRoutes.post("/blocked", async (req, res) => {
  const data = s.blockInput.parse(req.body);
  res.status(201).json(await prisma.blockedPhone.upsert({ where: { phone: data.phone }, create: data, update: data }));
});
adminRoutes.delete("/blocked/:phone", async (req, res) => {
  await prisma.blockedPhone.deleteMany({ where: { phone: req.params.phone } });
  res.status(204).end();
});

adminRoutes.get("/orders", async (req, res) => {
  const result = await paginate(prisma.order, s.orderQuery.parse(req.query), { include: { items: true } });
  res.json({ ...result, items: await withHistory(result.items) });
});
adminRoutes.patch("/orders/:id", async (req, res) => {
  res.json(await updateOrder(paramId(req), s.orderPatch.parse(req.body)));
});

adminRoutes.get("/custom-orders", async (req, res) => {
  const result = await paginate(prisma.customOrder, s.customOrderQuery.parse(req.query));
  res.json({ ...result, items: await withHistory(result.items) });
});
adminRoutes.patch("/custom-orders/:id", async (req, res) => {
  const data = s.customOrderPatch.parse(req.body);
  res.json(await prisma.customOrder.update({ where: { id: paramId(req) }, data }));
});

// ---------- ক্যাটাগরি ----------
adminRoutes.get("/categories", async (_req, res) => {
  res.json(
    await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  );
});
adminRoutes.post("/categories", async (req, res) => {
  res.status(201).json(await prisma.category.create({ data: s.categoryInput.parse(req.body) }));
});
adminRoutes.put("/categories/:id", async (req, res) => {
  const data = s.categoryInput.parse(req.body);
  res.json(await prisma.category.update({ where: { id: paramId(req) }, data }));
});
adminRoutes.delete("/categories/:id", async (req, res) => {
  const id = paramId(req);
  if (await prisma.product.count({ where: { categoryId: id } }))
    throw new HttpError(409, "This category still has fruits. Move them first.");
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});

// ---------- ফল ----------
const productInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" } },
  variants: { orderBy: { sortOrder: "asc" } },
};
const imageRows = (images) => ({ create: images.map((url, sortOrder) => ({ url, sortOrder })) });

adminRoutes.get("/products", async (_req, res) => {
  res.json(await prisma.product.findMany({ include: productInclude, orderBy: { id: "desc" } }));
});

adminRoutes.post("/products", async (req, res) => {
  const { images, variants, ...data } = s.productInput.parse(req.body);
  const product = await prisma.product.create({
    data: {
      ...data,
      images: imageRows(images),
      variants: { create: variants.map(({ id: _id, ...v }, sortOrder) => ({ ...v, sortOrder })) },
    },
    include: productInclude,
  });
  res.status(201).json(product);
});

adminRoutes.put("/products/:id", async (req, res) => {
  const productId = paramId(req);
  const { images, variants, ...data } = s.productInput.parse(req.body);
  const product = await prisma.$transaction(async (tx) => {
    const keep = variants.flatMap((v) => (v.id ? [v.id] : []));
    await tx.variant.deleteMany({ where: { productId, id: { notIn: keep } } });
    for (const [sortOrder, { id, ...v }] of variants.entries()) {
      if (id) await tx.variant.update({ where: { id, productId }, data: { ...v, sortOrder } });
      else await tx.variant.create({ data: { ...v, sortOrder, productId } });
    }
    await tx.productImage.deleteMany({ where: { productId } });
    return tx.product.update({
      where: { id: productId },
      data: { ...data, images: imageRows(images) },
      include: productInclude,
    });
  });
  res.json(product);
});

adminRoutes.delete("/products/:id", async (req, res) => {
  await prisma.product.delete({ where: { id: paramId(req) } });
  res.status(204).end();
});

// প্রতিদিনের দ্রুত দাম ও স্টক বদল
adminRoutes.patch("/variants/:id", async (req, res) => {
  res.json(await prisma.variant.update({ where: { id: paramId(req) }, data: s.variantPatch.parse(req.body) }));
});

// ---------- সাইটের লেখা ----------
adminRoutes.get("/pages", async (_req, res) => {
  res.json(await prisma.page.findMany({ orderBy: { id: "asc" } }));
});
adminRoutes.put("/pages/:id", async (req, res) => {
  res.json(await prisma.page.update({ where: { id: paramId(req) }, data: s.pageInput.parse(req.body) }));
});

for (const [path, model, schema] of [
  ["faqs", prisma.faq, s.faqInput],
  ["banners", prisma.banner, s.bannerInput],
]) {
  adminRoutes.get(`/${path}`, async (_req, res) => {
    res.json(await model.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }));
  });
  adminRoutes.post(`/${path}`, async (req, res) => {
    res.status(201).json(await model.create({ data: schema.parse(req.body) }));
  });
  adminRoutes.put(`/${path}/:id`, async (req, res) => {
    res.json(await model.update({ where: { id: paramId(req) }, data: schema.parse(req.body) }));
  });
  adminRoutes.delete(`/${path}/:id`, async (req, res) => {
    await model.delete({ where: { id: paramId(req) } });
    res.status(204).end();
  });
}

adminRoutes.get("/messages", async (req, res) => {
  const { page } = s.messageQuery.parse(req.query);
  res.json(await paginate(prisma.message, { page }));
});
adminRoutes.patch("/messages/:id", async (req, res) => {
  res.json(await prisma.message.update({ where: { id: paramId(req) }, data: { isRead: true } }));
});
adminRoutes.delete("/messages/:id", async (req, res) => {
  await prisma.message.delete({ where: { id: paramId(req) } });
  res.status(204).end();
});

// ---------- ছবি ----------
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });

adminRoutes.post("/uploads", upload.single("image"), async (req, res) => {
  if (!req.file) throw new HttpError(400, "Choose a photo");
  const size = req.query.kind === "banner" ? 1600 : 1000;
  let image;
  try {
    image = await sharp(req.file.buffer)
      .rotate()
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new HttpError(400, "This file isn't a valid photo");
  }
  const filename = `${nanoid()}.webp`;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), image);
  res.status(201).json({ url: `/uploads/${filename}` });
});

// ---------- সেটিংস ----------
adminRoutes.get("/settings", async (_req, res) => {
  res.json(await getSettings());
});
adminRoutes.put("/settings", async (req, res) => {
  const data = s.settingInput.parse(req.body);
  res.json(await prisma.setting.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data }));
});
