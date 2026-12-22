import { isImageUrl } from "../lib/images.js";
import { z } from "zod";
import { addDays, dhakaDay } from "../lib/utils.js";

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

// "2026-12-22" থেকে ডাটাবেজের তারিখ
const day = z.iso.date("Choose a date");
const date = day.transform((d) => new Date(d));
const quantity = z.coerce.number("Enter a quantity").min(0.001, "Enter a quantity").max(1_000_000).transform((n) => Math.round(n * 1000) / 1000);

export const id = z.coerce.number().int().positive();

// ---------- ক্রেতা ----------
const couponCode = z.string("Enter a coupon code").trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, "This coupon code isn't valid");
export const couponCheck = z.object({ code: couponCode, phone: phone.nullish().catch(null) });

const paymentType = z.enum(["COD", "BKASH", "NAGAD", "ROCKET", "BANK"], "Choose how to pay");

export const orderInput = z.object({
  customerName: name,
  phone,
  address: text(500).min(8, "Enter your full address"),
  zone: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"], "Choose a delivery area"),
  note: optional(500),
  areaId: id.nullish(),
  deliveryDate: day
    .refine((d) => d > dhakaDay() && d <= addDays(dhakaDay(), 7), "Choose a delivery date within the next 7 days")
    .transform((d) => new Date(d))
    .nullish(),
  deliverySlot: optional(100),
  items: z
    .array(z.object({ variantId: id, quantity: z.number().int().min(1).max(100) }))
    .min(1, "Your cart is empty")
    .max(50),
  utmSource: optional(190),
  utmCampaign: optional(190),
  landing: optional(190),
  coupon: couponCode.nullish(),
  paymentMethod: paymentType.default("COD"),
  fbp: optional(200),
  fbc: optional(500),
});

// "bKash TrxID: 9ab 12c" এর ফাঁকা জায়গা ও বাংলা সংখ্যা ঠিক করে নেয়
const trxId = z
  .string("Enter the transaction ID")
  .transform((s) => toEnglishDigits(s).replace(/\s/g, "").toUpperCase())
  .pipe(z.string().regex(/^[A-Z0-9/-]{6,40}$/, "Enter the transaction ID exactly as in your message or receipt"));

export const paymentInput = z.object({
  code: text(20).toUpperCase(),
  phone,
  methodId: id,
  trxId,
  paidFrom: text(100).min(3, "Enter the number or account you sent from").transform(toEnglishDigits),
});

export const customOrderInput = z.object({
  customerName: name,
  phone,
  address: optional(500),
  details: text(2000).min(5, "Tell us which fruits and how much"),
});

export const messageInput = z.object({ name, phone, body: text(2000).min(5, "Write your message") });

export const trackInput = z.object({ code: text(20).toUpperCase(), phone });

export const reviewInput = z.object({
  code: text(20).toUpperCase(),
  phone,
  productId: id,
  name: text(60).min(2, "Enter your name"),
  rating: z.number("Choose a rating").int().min(1, "Choose a rating").max(5),
  body: optional(1000),
});

export const leadInput = z.object({
  phone,
  name: optional(100),
  address: optional(500),
  items: z.array(z.object({ variantId: id, quantity: z.number().int().min(1).max(100) })).min(1).max(50),
  utmSource: optional(190),
  utmCampaign: optional(190),
  landing: optional(190),
});

export const searchQuery = z.object({ q: text(100).optional() });
export const productQuery = z.object({
  category: text(190).optional(),
  q: text(100).optional(),
  sort: z.enum(["new", "price-asc", "price-desc"]).catch("new"),
  featured: z.stringbool().optional(),
  offers: z.stringbool().optional(),
  inSeason: z.stringbool().optional(),
});

// ---------- অ্যাডমিন ----------
const photo = z.string("Choose a photo").refine(isImageUrl, "Choose a photo");
export const categoryInput = z.object({
  name: text(100).min(1, "Enter a name"),
  slug,
  emoji: optional(16),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
  parentId: id.nullable().default(null),
});

const variantFields = {
  price: money, // ০ মানে "Price on request", তখন কেনা যায় না
  comparePrice: optionalMoney,
  size: quantity,
};

// comparePrice এখানে নেই, নইলে না পাঠালেও null হয়ে মুছে যেত
export const variantPatch = z.object({ price: variantFields.price });

const stockFields = {
  stock: z.coerce.number().min(-1_000_000).max(1_000_000),
  unitCost: z.coerce.number().min(0).max(10_000_000),
};
// stockWas: পেজ খোলার সময়ের স্টক। মাঝে অর্ডার এলে পুরোনো সংখ্যা বসে না।
export const stockPatch = z.object({ ...stockFields, stockWas: stockFields.stock }).partial()
  .refine((v) => v.stock === undefined || v.stockWas !== undefined, "Refresh the page and try again");

export const productInput = z.object({
  name: text(150).min(1, "Enter a name"),
  slug,
  emoji: optional(16),
  origin: optional(150),
  description: optional(5000),
  storageTips: optional(2000),
  taste: optional(190),
  season: optional(190),
  months: z.array(z.coerce.number().int().min(1).max(12)).max(12).nullish().transform((m) => [...new Set(m)].sort((a, b) => a - b)),
  categoryId: id,
  unit: text(20).min(1, "Enter a unit"),
  preorder: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z.array(photo).max(8).default([]),
  // কম্বো হলে এক প্যাকে যা যা যায়
  components: z
    .array(z.object({ componentId: id, quantity }))
    .max(20)
    .refine((rows) => new Set(rows.map((r) => r.componentId)).size === rows.length, "Add each fruit to the combo only once")
    .default([]),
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

// স্টক ও কেনা দাম শুধু নতুন ফলে একবারে দেওয়া যায়
export const newProductInput = productInput.extend({ stock: stockFields.stock.min(0).default(0), unitCost: stockFields.unitCost.default(0) });

const page = {
  cursor: z.coerce.number().int().positive().optional().catch(undefined),
  limit: z.coerce.number().int().refine((n) => [10, 20, 50, 100].includes(n)).catch(20),
};
export const pageQuery = z.object(page);
const orderStatus = z.enum(["NEW", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]);
const customStatus = z.enum(["NEW", "QUOTED", "ACCEPTED", "DELIVERED", "CANCELLED"]);

// PAYMENT: টাকা মেলানো বাকি এমন অর্ডার
// "+880 1712-345678" বা "০১৭১২৩৪৫৬৭৮" লিখলেও নম্বরটা মেলে
const searchText = text(100)
  .transform((q) => (/^[\d০-৯+\s-]+$/.test(q) ? toEnglishDigits(q).replace(/[\s+-]/g, "").replace(/^88(?=01)/, "") : q))
  .optional();
export const orderQuery = z.object({ ...page, q: searchText, status: orderStatus.or(z.literal("PAYMENT")).optional(), date: date.optional() });
export const customOrderQuery = z.object({ ...page, q: searchText, status: customStatus.optional() });
export const orderPatch = z.object({
  status: orderStatus.optional(),
  adminNote: text(1000).optional(),
  riderId: text(191).min(1).nullable().optional(),
  deliveryDate: date.nullable().optional(),
  deliverySlot: text(100).nullable().optional(),
});
export const paymentReview = z.discriminatedUnion("action", [
  z.object({ action: z.literal("CONFIRM"), amount: money.min(1, "Enter the amount you received"), method: paymentType.optional(), trxId: z.union([z.literal("").transform(() => null), z.null(), trxId]).optional() }),
  z.object({ action: z.literal("REJECT") }),
  z.object({ action: z.literal("REFUND") }),
]);
export const customOrderPatch = z.object({
  status: customStatus.optional(),
  quotedPrice: money.nullable().optional(),
  cost: money.nullable().optional(),
  adminNote: text(1000).optional(),
});

export const settingInput = z.object({
  shopName: text(100).min(1, "Enter the shop name"),
  phone: z.union([z.literal(""), phone], "Enter a valid mobile number"),
  whatsapp: z.union([z.literal(""), phone], "Enter a valid WhatsApp number"),
  deliveryInsideDhaka: money,
  deliveryOutsideDhaka: money,
  notice: optional(500),
  address: optional(500),
  facebookUrl: z.union([z.literal("").transform(() => null), z.null(), z.url({ protocol: /^https$/, error: "Enter a full https:// link" })]),
  timeInsideDhaka: text(100),
  timeOutsideDhaka: text(100),
  deliverySlots: text(1000).default(""),
  freeInsideDhaka: optionalMoney,
  freeOutsideDhaka: optionalMoney,
});

export const pageInput = z.object({
  title: text(150).min(1, "Enter a title"),
  description: optional(300),
  body: text(30_000).min(1, "Enter the page text"),
  isActive: z.boolean(),
});

export const faqInput = z.object({
  question: text(300).min(1, "Enter a question"),
  answer: text(3000).min(1, "Enter an answer"),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const bannerInput = z.object({
  title: text(150).min(1, "Enter a title"),
  subtitle: optional(190),
  buttonText: text(40).min(1, "Enter the button text"),
  link: text(190).regex(/^\/(?!\/)/, "Links must start with /"),
  image: photo,
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const blockInput = z.object({ phone, reason: optional(190) });

// ---------- ব্যবসার হিসাব ----------
export const purchaseInput = z.object({
  date,
  supplier: text(150).min(1, "Enter who you bought from"),
  transport: money.default(0),
  note: optional(500),
  items: z
    .array(z.object({ productId: id, quantity, total: money.min(1, "Enter how much you paid") }))
    .min(1, "Add at least one fruit")
    .max(50),
});
export const wasteInput = z.object({ date, productId: id, quantity, reason: optional(190) });
export const expenseInput = z.object({
  date,
  category: z.enum(["ADS", "DELIVERY", "PACKAGING", "STAFF", "OTHER"], "Choose a type"),
  amount: money.min(1, "Enter an amount"),
  note: optional(190),
  campaign: optional(190),
});
export const areaInput = z.object({
  name: text(100).min(1, "Enter a name"),
  zone: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"]),
  charge: money,
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});
const accountFields = { accountName: optional(100), instructions: optional(1000), sortOrder: z.coerce.number().int().default(0), isActive: z.boolean().default(true) };
const none = z.any().transform(() => null).default(null);
const digits = z.string("Enter the account number").transform((s) => toEnglishDigits(s).replace(/[\s-]/g, ""));
export const paymentMethodInput = z.discriminatedUnion("type", [
  z.object({
    ...accountFields,
    type: z.enum(["BKASH", "NAGAD", "ROCKET"]),
    accountType: z.enum(["PERSONAL", "AGENT", "MERCHANT"], "Choose the account type"),
    // Rocket নম্বরের শেষে একটি বাড়তি সংখ্যা থাকতে পারে
    number: digits.pipe(z.string().regex(/^01[3-9]\d{8,9}$/, "Enter a valid account number")),
    bankName: none,
    branch: none,
    routing: none,
  }).refine((m) => m.type === "ROCKET" || m.number.length === 11, "Enter a valid 11-digit account number"),
  z.object({
    ...accountFields,
    type: z.literal("BANK"),
    accountType: none,
    number: digits.pipe(z.string().regex(/^\d{6,30}$/, "Enter a valid account number")),
    accountName: text(100).min(2, "Enter the account name"),
    bankName: text(100).min(2, "Enter the bank name"),
    branch: optional(100),
    routing: optional(20),
  }),
]);
export const reportQuery = z
  .object({ from: day, to: day })
  .refine((v) => v.from <= v.to, "The start date must be before the end date")
  .refine((v) => Date.parse(v.to) - Date.parse(v.from) <= 366 * 86_400_000, "Choose a period of up to one year");
export const buyingQuery = z.object({ until: day.optional() });

// ---------- বিক্রি বাড়ানো ----------
const blank = z.literal("").transform(() => null);
const optionalDate = z.union([blank, z.null(), date]).default(null);
const optionalCount = z.union([blank, z.null(), z.coerce.number().int().min(1).max(1_000_000)]).default(null);
export const couponInput = z
  .object({
    code: couponCode,
    type: z.enum(["PERCENT", "FIXED", "FREE_DELIVERY"], "Choose a type"),
    value: money.default(0),
    minOrder: money.default(0),
    maxDiscount: optionalMoney,
    usageLimit: optionalCount,
    oncePerPhone: z.boolean().default(true),
    startsOn: optionalDate,
    endsOn: optionalDate,
    isActive: z.boolean().default(true),
  })
  .refine((c) => c.type !== "PERCENT" || (c.value >= 1 && c.value <= 100), { path: ["value"], message: "Enter a percentage from 1 to 100" })
  .refine((c) => c.type !== "FIXED" || c.value >= 1, { path: ["value"], message: "Enter an amount" })
  .refine((c) => !c.startsOn || !c.endsOn || c.startsOn <= c.endsOn, { path: ["endsOn"], message: "The end date must be after the start date" });

export const landingInput = z.object({
  slug,
  title: text(150).min(1, "Enter a title"),
  subtitle: optional(500),
  image: z.union([blank, z.null(), photo]).default(null),
  body: optional(20_000),
  productId: z.coerce.number("Choose a fruit").int().positive("Choose a fruit"),
  isActive: z.boolean().default(true),
});
const reviewStatus = z.enum(["PENDING", "APPROVED", "HIDDEN"]);
export const reviewQuery = z.object({ ...page, status: reviewStatus.optional() });
export const reviewPatch = z.object({ status: reviewStatus });
export const leadPatch = z.object({ isCalled: z.boolean() });

// ---------- কর্মচারী ও ডেলিভারি ----------
const role = z.enum(["owner", "manager", "rider"], "Choose a role");
const password = z.string().min(8, "Passwords need at least 8 characters").max(128);
export const staffInput = z.object({ name, email: z.email("Enter a valid email"), password, role });
export const staffPatch = z.object({ role, banned: z.boolean(), password }).partial();
export const deliveryQuery = z.object({ riderId: text(191).optional() });
export const deliveryPatch = z.object({ status: z.enum(["SHIPPED", "DELIVERED"]).optional(), riderNote: optional(500).optional() });
