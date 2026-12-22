import { Router } from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import sharp from "sharp";
import { storeImage } from "../lib/images.js";
import { prisma } from "../lib/prisma.js";
import { getSettings, HttpError } from "../lib/utils.js";
import { allow, recordActivity, requireStaff } from "../middleware/index.js";
import * as s from "../schemas/index.js";
import { businessRoutes } from "./business.js";
import { deliveryRoutes } from "./deliveries.js";
import { orderRoutes } from "./orders.js";

export const adminRoutes = Router();

// ক্রমটা জরুরি: নিচের দিকে যত যায়, তত কম মানুষ ঢুকতে পারে
adminRoutes.use(requireStaff, recordActivity);
adminRoutes.use(deliveryRoutes);
adminRoutes.use(allow("owner", "manager"), orderRoutes);
adminRoutes.use(allow("owner"), businessRoutes);

const paramId = (req) => s.id.parse(req.params.id);

// ---------- ক্যাটাগরি ----------
adminRoutes.get("/categories", async (_req, res) => {
  res.json(
    await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  );
});
// মেনু দুই স্তরের, তাই এর বেশি ভেতরে যাওয়া যায় না
async function assertParent(parentId, id) {
  if (!parentId) return;
  if (parentId === id) throw new HttpError(400, "A category can't be inside itself");
  const parent = await prisma.category.findUnique({ where: { id: parentId } });
  if (!parent || parent.parentId) throw new HttpError(400, "Choose a main category");
  if (id && (await prisma.category.count({ where: { parentId: id } }))) throw new HttpError(409, "This category has others inside it, so it must stay a main category");
}

adminRoutes.post("/categories", async (req, res) => {
  const data = s.categoryInput.parse(req.body);
  await assertParent(data.parentId);
  res.status(201).json(await prisma.category.create({ data }));
});
adminRoutes.put("/categories/:id", async (req, res) => {
  const data = s.categoryInput.parse(req.body);
  await assertParent(data.parentId, paramId(req));
  res.json(await prisma.category.update({ where: { id: paramId(req) }, data }));
});
adminRoutes.delete("/categories/:id", async (req, res) => {
  const id = paramId(req);
  if (await prisma.product.count({ where: { categoryId: id } }))
    throw new HttpError(409, "This category still has fruits. Move them first.");
  if (await prisma.category.count({ where: { parentId: id } }))
    throw new HttpError(409, "This category has others inside it. Move or delete them first.");
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});

// ---------- ফল ----------
const productInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" } },
  variants: { orderBy: { sortOrder: "asc" } },
  components: { include: { component: { select: { name: true, unit: true, unitCost: true, stock: true, preorder: true } } }, orderBy: { id: "asc" } },
};

// কম্বোর ভেতরে কম্বো রাখা যায় না, নইলে স্টকের হিসাব জট পাকায়
async function assertComponents(components, productId) {
  if (!components.length) return;
  const ids = components.map((c) => c.componentId);
  if (ids.includes(productId)) throw new HttpError(400, "A combo can't contain itself");
  if ((await prisma.product.count({ where: { id: { in: ids }, components: { none: {} } } })) !== ids.length)
    throw new HttpError(400, "Choose single fruits for the combo, not another combo");
  if (productId && (await prisma.comboItem.count({ where: { componentId: productId } })))
    throw new HttpError(409, "This fruit is part of a combo, so it can't be a combo itself");
}

const imageRows = (images) => ({ create: images.map((url, sortOrder) => ({ url, sortOrder })) });

adminRoutes.get("/products", async (_req, res) => {
  res.json(await prisma.product.findMany({ include: productInclude, orderBy: { id: "desc" } }));
});

adminRoutes.post("/products", async (req, res) => {
  const { images, variants, components, ...data } = s.newProductInput.parse(req.body);
  await assertComponents(components);
  const product = await prisma.product.create({
    data: {
      ...data,
      images: imageRows(images),
      components: { create: components },
      variants: { create: variants.map(({ id: _id, ...v }, sortOrder) => ({ ...v, sortOrder })) },
    },
    include: productInclude,
  });
  res.status(201).json(product);
});

adminRoutes.put("/products/:id", async (req, res) => {
  const productId = paramId(req);
  const { images, variants, components, ...data } = s.productInput.parse(req.body);
  await assertComponents(components, productId);
  const product = await prisma.$transaction(async (tx) => {
    const keep = variants.flatMap((v) => (v.id ? [v.id] : []));
    await tx.variant.deleteMany({ where: { productId, id: { notIn: keep } } });
    for (const [sortOrder, { id, ...v }] of variants.entries()) {
      if (id) await tx.variant.update({ where: { id, productId }, data: { ...v, sortOrder } });
      else await tx.variant.create({ data: { ...v, sortOrder, productId } });
    }
    await tx.productImage.deleteMany({ where: { productId } });
    await tx.comboItem.deleteMany({ where: { productId } });
    return tx.product.update({
      where: { id: productId },
      data: { ...data, images: imageRows(images), components: { create: components } },
      include: productInclude,
    });
  });
  res.json(product);
});

adminRoutes.delete("/products/:id", async (req, res) => {
  const id = paramId(req);
  const combo = await prisma.comboItem.findFirst({ where: { componentId: id }, include: { product: { select: { name: true } } } });
  if (combo) throw new HttpError(409, `This fruit is part of "${combo.product.name}". Remove it from the combo first.`);
  await prisma.product.delete({ where: { id } });
  res.status(204).end();
});

// প্রতিদিনের দ্রুত দাম ও স্টক বদল
adminRoutes.patch("/products/:id/stock", async (req, res) => {
  const id = paramId(req);
  const { stock, stockWas, unitCost } = s.stockPatch.parse(req.body);
  const old = await prisma.product.findUniqueOrThrow({ where: { id, components: { none: {} } } });
  const { count } = await prisma.product.updateMany({ where: { id, ...(stock !== undefined && { stock: stockWas }) }, data: { stock, unitCost } });
  if (!count) throw new HttpError(409, `${old.name}: the stock just changed because of an order. Refresh and try again.`);
  res.locals.log = [
    `${old.name}:`,
    stock !== undefined && `stock ${old.stock} → ${stock} ${old.unit}`,
    unitCost !== undefined && `cost ৳${old.unitCost} → ৳${unitCost}`,
  ].filter(Boolean).join(" ");
  res.json({ ok: true });
});
adminRoutes.patch("/variants/:id", async (req, res) => {
  const where = { id: paramId(req) };
  const old = await prisma.variant.findUniqueOrThrow({ where, include: { product: { select: { name: true } } } });
  const { price } = s.variantPatch.parse(req.body);
  res.locals.log = `${old.product.name}, ${old.label}: price ৳${old.price} → ৳${price}`;
  res.json(await prisma.variant.update({ where, data: { price } }));
});

// ---------- সাইটের লেখা ----------
adminRoutes.get("/pages", async (_req, res) => {
  res.json(await prisma.page.findMany({ orderBy: { id: "asc" } }));
});
adminRoutes.put("/pages/:id", async (req, res) => {
  res.json(await prisma.page.update({ where: { id: paramId(req) }, data: s.pageInput.parse(req.body) }));
});

const bySort = [{ sortOrder: "asc" }, { id: "asc" }];
const newest = { id: "desc" };
for (const [path, model, schema, orderBy = bySort] of [
  ["faqs", prisma.faq, s.faqInput],
  ["banners", prisma.banner, s.bannerInput],
  ["areas", prisma.deliveryArea, s.areaInput],
  ["payment-methods", prisma.paymentMethod, s.paymentMethodInput],
  ["coupons", prisma.coupon, s.couponInput, newest],
  ["landings", prisma.landing, s.landingInput, newest],
]) {
  adminRoutes.get(`/${path}`, async (_req, res) => {
    res.json(await model.findMany({ orderBy }));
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
  try {
    res.status(201).json({ url: await storeImage(image, nanoid()) });
  } catch (err) {
    console.error("Upload error:", err.message);
    throw new HttpError(502, "The photo couldn't be saved. Please try again.");
  }
});

// ---------- সেটিংস ----------
adminRoutes.get("/settings", async (_req, res) => {
  res.json(await getSettings());
});
adminRoutes.put("/settings", async (req, res) => {
  const data = s.settingInput.parse(req.body);
  res.locals.log = "Updated settings";
  res.json(await prisma.setting.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data }));
});
