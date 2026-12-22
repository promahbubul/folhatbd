import { Router } from "express";
import { sendPurchaseEvent } from "../lib/meta.js";
import { assertNotBlocked, createOrder } from "../lib/orders.js";
import { publicMethods, submitPayment } from "../lib/payments.js";
import { findCoupon } from "../lib/pricing.js";
import { prisma } from "../lib/prisma.js";
import { productReviews } from "../lib/reviews.js";
import { liveCategory, packsLeft } from "../lib/stock.js";
import { notifyCustomOrder, notifyMessage, notifyOrder, notifyPayment } from "../lib/telegram.js";
import { customOrderCode, getSettings, HttpError } from "../lib/utils.js";
import { limit } from "../middleware/index.js";
import { couponCheck, customOrderInput, leadInput, messageInput, orderInput, paymentInput, productQuery, reviewInput, searchQuery, trackInput } from "../schemas/index.js";

export const publicRoutes = Router();

// কেনা দাম যেন ক্রেতার কাছে কখনো না যায়, তাই ফিল্ড বেছে দেওয়া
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
  months: true,
  isFeatured: true,
  updatedAt: true,
  category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } },
  images: { select: { url: true }, orderBy: { sortOrder: "asc" } },
  variants: {
    where: { isActive: true },
    select: { id: true, label: true, price: true, comparePrice: true, size: true },
    orderBy: { sortOrder: "asc" },
  },
  stock: true,
  preorder: true,
  components: { select: { quantity: true, component: { select: { name: true, unit: true, stock: true, preorder: true } } }, orderBy: { id: "asc" } },
};
const forCustomer = ({ stock, preorder, variants, components, months, ...product }) => ({
  ...product,
  contents: components.map((c) => ({ name: c.component.name, unit: c.component.unit, quantity: c.quantity.toNumber() })),
  months: months ?? [],
  // দাম বসানো প্যাক থাকলে শুধু সেগুলোই দেখায়। একটাও না থাকলে price 0 যায়, সাইটে তখন "Price on request"।
  variants: (variants.some((v) => v.price) ? variants.filter((v) => v.price) : variants).map(({ size, ...v }) => ({
    ...v,
    stock: v.price ? packsLeft({ stock, preorder, components }, size) : 0,
  })),
});
const visible = { isActive: true, category: liveCategory, variants: { some: { isActive: true } } };
const inSeasonNow = (p) => p.months?.includes(Number(new Date().toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", month: "numeric" })));
// কেনা যায় এমন ফল আগে, তারপর স্টক শেষ, তারপর দাম বসানো হয়নি এমন (ছবি আছে এমনগুলো আগে)
const rank = (p) => (p.variants.some((v) => v.stock > 0) ? 0 : p.variants[0].price ? 1 : p.images.length ? 2 : 3);
const byRank = (a, b) => rank(a) - rank(b);
// বাংলা নাম, ইংরেজি slug (apple), উৎস বা ক্যাটাগরির নাম, যেকোনোটা মিললেই
const matching = (q) => [{ name: { contains: q } }, { slug: { contains: q } }, { origin: { contains: q } }, { category: { name: { contains: q } } }];
const SUGGEST = 6;

// সার্চ বক্সে লেখার সাথে সাথে পরামর্শ। খালি থাকলে বাছাই করা ফল।
publicRoutes.get("/search", async (req, res) => {
  const { q } = searchQuery.parse(req.query);
  const where = { ...visible, ...(q ? { OR: matching(q) } : { isFeatured: true }) };
  const [rows, total, categories] = await Promise.all([
    prisma.product.findMany({ where, select: productSelect, orderBy: { id: "desc" }, take: 40 }),
    prisma.product.count({ where }),
    q ? prisma.category.findMany({ where: { AND: [liveCategory, { name: { contains: q } }] }, select: { name: true, slug: true }, take: 4 }) : [],
  ]);
  const products = rows.map(forCustomer).sort(byRank).slice(0, SUGGEST).map((p) => {
    const v = p.variants.find((x) => x.stock > 0) ?? p.variants[0];
    return { name: p.name, slug: p.slug, image: p.images[0]?.url ?? null, category: p.category.name, label: v.label, price: v.price, comparePrice: v.comparePrice, inStock: v.stock > 0 };
  });
  res.json({ products, categories, total });
});

publicRoutes.get("/settings", async (_req, res) => {
  const { id: _id, ...settings } = await getSettings();
  res.json(settings);
});

publicRoutes.get("/areas", async (_req, res) => {
  res.json(
    await prisma.deliveryArea.findMany({
      where: { isActive: true },
      select: { id: true, name: true, zone: true, charge: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  );
});

publicRoutes.get("/payment-methods", async (_req, res) => {
  res.json(await publicMethods());
});

publicRoutes.get("/categories", async (_req, res) => {
  res.json(
    await prisma.category.findMany({
      where: liveCategory,
      select: { id: true, name: true, slug: true, emoji: true, parentId: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  );
});

// মেনুর জন্য: বড় ক্যাটাগরি → ভেতরের ক্যাটাগরি → ফলের নাম। খালি ক্যাটাগরি যায় না।
publicRoutes.get("/menu", async (_req, res) => {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ where: liveCategory, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
    prisma.product.findMany({
      where: visible,
      select: { name: true, slug: true, months: true, categoryId: true, images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 } },
      orderBy: { id: "asc" },
    }),
  ]);
  const fruitsOf = (id) => products.filter((p) => p.categoryId === id);
  const names = (list) => list.map(({ name, slug }) => ({ name, slug }));
  res.json(
    categories
      .filter((c) => !c.parentId)
      .map((c) => {
        const children = categories.filter((x) => x.parentId === c.id);
        const all = [c, ...children].flatMap((x) => fruitsOf(x.id));
        return {
          name: c.name,
          slug: c.slug,
          count: all.length,
          fruits: names(fruitsOf(c.id)),
          children: children.map((x) => ({ name: x.name, slug: x.slug, fruits: names(fruitsOf(x.id)) })).filter((x) => x.fruits.length),
          inSeason: all.filter((p) => inSeasonNow(p) && p.images[0]).slice(0, 4).map(({ name, slug, images }) => ({ name, slug, image: images[0].url })),
        };
      })
      .filter((c) => c.count),
  );
});

publicRoutes.get("/products", async (req, res) => {
  const { category, q, sort, featured, offers, inSeason } = productQuery.parse(req.query);
  const rows = await prisma.product.findMany({
    where: {
      ...visible,
      ...(category && { AND: { category: { OR: [{ slug: category }, { parent: { slug: category } }] } } }),
      ...(q && { OR: matching(q) }),
      ...(featured && { isFeatured: true }),
    },
    select: productSelect,
    orderBy: { id: "desc" },
  });
  const hasOffer = (p) => p.variants.some((v) => v.comparePrice > v.price && v.stock > 0);
  const products = rows.map(forCustomer).filter((p) => (!offers || hasOffer(p)) && (!inSeason || inSeasonNow(p))).sort(byRank);
  const minPrice = (p) => Math.min(...p.variants.map((v) => v.price));
  const direction = { "price-asc": 1, "price-desc": -1 }[sort];
  if (direction) products.sort((a, b) => !minPrice(a) - !minPrice(b) || direction * (minPrice(a) - minPrice(b)));
  res.json(products);
});

publicRoutes.get("/products/:slug", async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { ...visible, slug: req.params.slug },
    select: productSelect,
  });
  if (!product) throw new HttpError(404, "Fruit not found");
  res.json({ ...forCustomer(product), reviews: await productReviews(product.id) });
});

// অ্যাডের পেজ
publicRoutes.get("/landings/:slug", async (req, res) => {
  const landing = await prisma.landing.findFirst({
    where: { slug: req.params.slug, isActive: true, product: { ...visible, variants: { some: { isActive: true, price: { gt: 0 } } } } },
    select: { slug: true, title: true, subtitle: true, image: true, body: true, product: { select: productSelect } },
  });
  if (!landing) throw new HttpError(404, "Page not found");
  res.json({ ...landing, product: { ...forCustomer(landing.product), reviews: await productReviews(landing.product.id) } });
});

publicRoutes.post("/coupons/check", limit(30), async (req, res) => {
  const { code, phone } = couponCheck.parse(req.body);
  const { type, value, minOrder, maxDiscount } = await findCoupon(prisma, code, phone);
  res.json({ code, type, value, minOrder, maxDiscount });
});

// চেকআউটে নম্বর লেখার পর। ক্রেতাকে কিছুই ফেরত যায় না, যাতে এখান থেকে অন্যের তথ্য জানা না যায়।
publicRoutes.post("/leads", limit(40), async (req, res) => {
  const { phone, items, ...data } = leadInput.parse(req.body);
  const [blocked, justOrdered, variants, old] = await Promise.all([
    prisma.blockedPhone.findUnique({ where: { phone } }),
    prisma.order.count({ where: { phone, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } } }),
    prisma.variant.findMany({ where: { id: { in: items.map((i) => i.variantId) } }, include: { product: { select: { name: true } } } }),
    prisma.lead.findUnique({ where: { phone } }),
  ]);
  const rows = items.flatMap((i) => {
    const v = variants.find((x) => x.id === i.variantId);
    return v ? [{ name: v.product.name, label: v.label, price: v.price, quantity: i.quantity }] : [];
  });
  if (!blocked && !justOrdered && rows.length) {
    const lead = { ...data, items: rows, subtotal: rows.reduce((n, r) => n + r.price * r.quantity, 0) };
    // কল করার পরে আবার অন্য ফল নিয়ে এলে নতুন হিসেবে দেখায়
    const summary = (list) => list.map((r) => `${r.name}|${r.label}|${r.quantity}`).join();
    const changed = old && summary(old.items) !== summary(rows);
    await prisma.lead.upsert({ where: { phone }, create: { phone, ...lead }, update: { ...lead, ...(changed && { isCalled: false }) } });
  }
  res.json({ ok: true });
});

publicRoutes.post("/orders", limit(20), async (req, res) => {
  const input = orderInput.parse(req.body);
  const order = await createOrder(input);
  await prisma.lead.deleteMany({ where: { phone: order.phone } }).catch((err) => console.error("Lead error:", err.message));
  void notifyOrder(order);
  void sendPurchaseEvent(order, { ip: req.ip, userAgent: req.get("user-agent"), fbp: input.fbp, fbc: input.fbc });
  res.status(201).json({ code: order.code, total: order.total });
});

publicRoutes.post("/payments", limit(15), async (req, res) => {
  void notifyPayment(await submitPayment(paymentInput.parse(req.body)));
  res.status(201).json({ ok: true });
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
      couponCode: true,
      discount: true,
      deliveryCharge: true,
      total: true,
      paymentMethod: true,
      paymentStatus: true,
      paidAmount: true,
      trxId: true,
      deliveryDate: true,
      deliverySlot: true,
      createdAt: true,
      items: { select: { id: true, variantId: true, productId: true, productName: true, label: true, price: true, quantity: true } },
      reviews: { select: { productId: true } },
    },
  });
  if (order) {
    const { reviews, ...rest } = order;
    return res.json({ type: "order", ...rest, reviewed: reviews.map((r) => r.productId) });
  }

  const custom = await prisma.customOrder.findFirst({
    where,
    select: { code: true, status: true, details: true, quotedPrice: true, createdAt: true },
  });
  if (!custom) throw new HttpError(404, "No order matches this code and mobile number");
  res.json({ type: "custom", ...custom });
});

publicRoutes.post("/reviews", limit(20), async (req, res) => {
  const { code, phone, productId, ...data } = reviewInput.parse(req.body);
  const order = await prisma.order.findFirst({ where: { code, phone, items: { some: { productId } } }, include: { reviews: { where: { productId } } } });
  if (!order) throw new HttpError(404, "No order matches this code and mobile number");
  if (order.status !== "DELIVERED") throw new HttpError(409, "You can write a review after your order is delivered");
  if (order.reviews.length) throw new HttpError(409, "You have already reviewed this fruit");
  await prisma.review.create({ data: { ...data, productId, orderId: order.id } });
  res.status(201).json({ ok: true });
});
