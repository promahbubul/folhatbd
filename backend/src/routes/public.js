import { Router } from "express";
import { sendPurchaseEvent } from "../lib/meta.js";
import { assertNotBlocked, createOrder } from "../lib/orders.js";
import { prisma } from "../lib/prisma.js";
import { notifyCustomOrder, notifyMessage, notifyOrder } from "../lib/telegram.js";
import { customOrderCode, getSettings, HttpError } from "../lib/utils.js";
import { limit } from "../middleware/index.js";
import { customOrderInput, messageInput, orderInput, productQuery, trackInput } from "../schemas/index.js";

export const publicRoutes = Router();

// costPrice যেন ক্রেতার কাছে কখনো না যায়, তাই ফিল্ড বেছে দেওয়া
const productSelect = {
  id: true,
  name: true,
  slug: true,
  emoji: true,
  origin: true,
  description: true,
  storageTips: true,
  taste: true,
  season: true,
  isFeatured: true,
  updatedAt: true,
  category: { select: { name: true, slug: true } },
  images: { select: { url: true }, orderBy: { sortOrder: "asc" } },
  variants: {
    where: { isActive: true },
    select: { id: true, label: true, price: true, comparePrice: true, stock: true },
    orderBy: { sortOrder: "asc" },
  },
};
const visible = { isActive: true, category: { isActive: true }, variants: { some: { isActive: true } } };

publicRoutes.get("/settings", async (_req, res) => {
  const { id: _id, ...settings } = await getSettings();
  res.json(settings);
});

publicRoutes.get("/categories", async (_req, res) => {
  res.json(
    await prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, emoji: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  );
});

publicRoutes.get("/products", async (req, res) => {
  const { category, q, sort, featured, offers } = productQuery.parse(req.query);
  const products = await prisma.product.findMany({
    where: {
      ...visible,
      category: { isActive: true, ...(category && { slug: category }) },
      ...(q && { OR: [{ name: { contains: q } }, { slug: { contains: q } }, { origin: { contains: q } }] }),
      ...(featured && { isFeatured: true }),
    },
    select: productSelect,
    orderBy: { id: "desc" },
  });
  if (offers) {
    const hasOffer = (p) => p.variants.some((v) => v.comparePrice > v.price && v.stock > 0);
    products.splice(0, products.length, ...products.filter(hasOffer));
  }
  const minPrice = (p) => Math.min(...p.variants.map((v) => v.price));
  if (sort === "price-asc") products.sort((a, b) => minPrice(a) - minPrice(b));
  if (sort === "price-desc") products.sort((a, b) => minPrice(b) - minPrice(a));
  res.json(products);
});

publicRoutes.get("/products/:slug", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { ...visible, slug: req.params.slug },
    select: productSelect,
  });
  if (!product) throw new HttpError(404, "Fruit not found");
  res.json(product);
});

publicRoutes.post("/orders", limit(20), async (req, res) => {
  const input = orderInput.parse(req.body);
  const order = await createOrder(input);
  void notifyOrder(order);
  void sendPurchaseEvent(order, { ip: req.ip, userAgent: req.get("user-agent"), fbp: input.fbp, fbc: input.fbc });
  res.status(201).json({ code: order.code, total: order.total });
});

publicRoutes.post("/custom-orders", limit(10), async (req, res) => {
  const data = customOrderInput.parse(req.body);
  await assertNotBlocked(data.phone);
  const order = await prisma.customOrder.create({ data: { ...data, code: customOrderCode() } });
  void notifyCustomOrder(order);
  res.status(201).json({ code: order.code });
});

publicRoutes.post("/messages", limit(5), async (req, res) => {
  const message = await prisma.message.create({ data: messageInput.parse(req.body) });
  void notifyMessage(message);
  res.status(201).json({ ok: true });
});

publicRoutes.get("/pages", async (_req, res) => {
  res.json(await prisma.page.findMany({ where: { isActive: true }, select: { slug: true, title: true, updatedAt: true }, orderBy: { id: "asc" } }));
});
publicRoutes.get("/pages/:slug", async (req, res) => {
  const page = await prisma.page.findFirst({ where: { slug: req.params.slug, isActive: true } });
  if (!page) throw new HttpError(404, "Page not found");
  res.json(page);
});
publicRoutes.get("/faqs", async (_req, res) => {
  res.json(await prisma.faq.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }));
});
publicRoutes.get("/banners", async (_req, res) => {
  res.json(await prisma.banner.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }));
});

// কোড ও মোবাইল দুটোই মিলতে হবে, নইলে অন্যের তথ্য দেখা যেত
publicRoutes.post("/track", limit(30), async (req, res) => {
  const where = trackInput.parse(req.body);
  const order = await prisma.order.findFirst({
    where,
    select: {
      code: true,
      status: true,
      subtotal: true,
      deliveryCharge: true,
      total: true,
      createdAt: true,
      items: { select: { id: true, productName: true, label: true, price: true, quantity: true } },
    },
  });
  if (order) return res.json({ type: "order", ...order });

  const custom = await prisma.customOrder.findFirst({
    where,
    select: { code: true, status: true, details: true, quotedPrice: true, createdAt: true },
  });
  if (!custom) throw new HttpError(404, "No order matches this code and mobile number");
  res.json({ type: "custom", ...custom });
});
