import { z } from "zod";

const toEnglishDigits = (s) => s.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));

// 01XXXXXXXXX, +8801XXXXXXXXX, বাংলা সংখ্যা সবই চলে
export const phone = z
  .string("Enter a mobile number")
  .transform((s) => toEnglishDigits(s).replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, ""))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, "Enter a valid mobile number"));

const text = (max) => z.string().trim().max(max);
const optional = (max) => text(max).nullish().transform((v) => v || null);
const money = z.coerce.number().int("Enter a whole number").min(0).max(10_000_000);
const optionalMoney = money.nullish().transform((v) => v || null);
const name = text(100).min(2, "Enter a name");
const slug = text(150).regex(
  /^[a-z0-9]+(-[a-z0-9]+)*$/,
  "Link names can only use lowercase letters, numbers and hyphens",
);

export const id = z.coerce.number().int().positive();

// ---------- ক্রেতা ----------
export const orderInput = z.object({
  customerName: name,
  phone,
  address: text(500).min(8, "Enter your full address"),
  zone: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"], "Choose a delivery area"),
  note: optional(500),
  items: z
    .array(z.object({ variantId: id, quantity: z.number().int().min(1).max(100) }))
    .min(1, "Your cart is empty")
    .max(50),
  utmSource: optional(190),
  utmCampaign: optional(190),
  fbp: optional(200),
  fbc: optional(500),
});

export const customOrderInput = z.object({
  customerName: name,
  phone,
  address: optional(500),
  details: text(2000).min(5, "Tell us which fruits and how much"),
});

export const trackInput = z.object({ code: text(20).toUpperCase(), phone });

export const productQuery = z.object({
  category: text(190).optional(),
  q: text(100).optional(),
  sort: z.enum(["new", "price-asc", "price-desc"]).catch("new"),
  featured: z.stringbool().optional(),
});

// ---------- অ্যাডমিন ----------
export const categoryInput = z.object({
  name: text(100).min(1, "Enter a name"),
  slug,
  emoji: optional(16),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

const variantFields = {
  price: money.min(1, "Enter a price"),
  comparePrice: optionalMoney,
  costPrice: money,
  stock: z.coerce.number().int().min(0).max(1_000_000),
};

// comparePrice এখানে নেই, নইলে না পাঠালেও null হয়ে মুছে যেত
export const variantPatch = z
  .object({ price: variantFields.price, costPrice: variantFields.costPrice, stock: variantFields.stock })
  .partial();

export const productInput = z.object({
  name: text(150).min(1, "Enter a name"),
  slug,
  emoji: optional(16),
  origin: optional(150),
  description: optional(5000),
  storageTips: optional(2000),
  categoryId: id,
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z.array(z.string().regex(/^\/uploads\/[\w-]+\.webp$/)).max(8).default([]),
  variants: z
    .array(
      z.object({
        id: id.optional(),
        label: text(100).min(1, "Enter a weight"),
        isActive: z.boolean().default(true),
        ...variantFields,
      }),
    )
    .min(1, "Add at least one weight")
    .max(20),
});

const page = z.coerce.number().int().min(1).catch(1);
const orderStatus = z.enum(["NEW", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]);
const customStatus = z.enum(["NEW", "QUOTED", "ACCEPTED", "DELIVERED", "CANCELLED"]);

export const orderQuery = z.object({ page, q: text(100).optional(), status: orderStatus.optional() });
export const customOrderQuery = z.object({ page, q: text(100).optional(), status: customStatus.optional() });
export const orderPatch = z.object({
  status: orderStatus.optional(),
  adminNote: text(1000).optional(),
});
export const customOrderPatch = z.object({
  status: customStatus.optional(),
  quotedPrice: money.nullable().optional(),
  adminNote: text(1000).optional(),
});

export const settingInput = z.object({
  shopName: text(100).min(1, "Enter the shop name"),
  phone: z.union([z.literal(""), phone], "Enter a valid mobile number"),
  whatsapp: z.union([z.literal(""), phone], "Enter a valid WhatsApp number"),
  deliveryInsideDhaka: money,
  deliveryOutsideDhaka: money,
  notice: optional(500),
});
