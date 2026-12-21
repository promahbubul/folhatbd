// বারবার চালানো নিরাপদ: ক্যাটালগ খালি থাকলেই শুধু নমুনা ফল যোগ হয়।
import { auth } from "../src/lib/auth.js";
import { moveToCloud } from "../src/lib/images.js";
import { prisma } from "../src/lib/prisma.js";
import { copyFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { getSettings, uploadDir } from "../src/lib/utils.js";
import * as content from "./content.js";
import * as fruitList from "./fruits.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

async function seedAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn("⚠️  ADMIN_EMAIL বা ADMIN_PASSWORD খালি, তাই অ্যাডমিন তৈরি হয়নি।");
    return;
  }
  if (ADMIN_PASSWORD.length < 8) throw new Error("ADMIN_PASSWORD কমপক্ষে ৮ অক্ষরের হতে হবে");

  const email = ADMIN_EMAIL.toLowerCase();
  const ctx = await auth.$context;
  const password = await ctx.password.hash(ADMIN_PASSWORD);
  const existing = await ctx.internalAdapter.findUserByEmail(email);
  if (existing) {
    await ctx.internalAdapter.updatePassword(existing.user.id, password);
    console.log("অ্যাডমিনের পাসওয়ার্ড আপডেট হয়েছে।");
    return;
  }
  const user = await ctx.internalAdapter.createUser({ email, name: ADMIN_NAME || "Admin", emailVerified: true, role: "owner" });
  await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: "credential", accountId: user.id, password });
  console.log("অ্যাডমিন তৈরি হয়েছে।");
}

// ফল: [নাম, slug, ইমোজি, উৎস, featured, বর্ণনা, ওজনের অপশন]
// অপশন: [ওজন, দাম, আগের দাম, কেনা দাম, স্টক]
const catalog = [
  {
    name: "দেশি ফল", slug: "deshi", emoji: "🥭",
    products: [
      ["পেয়ারা", "peyara", "🍐", "বরিশাল", true, "মচমচে, মিষ্টি থাই পেয়ারা।", [["১ কেজি", 80, 100, 55, 60], ["৫ কেজি", 380, 480, 270, 15]]],
      ["পাকা পেঁপে", "papaya", "🍈", "নরসিংদী", false, "গাছপাকা, নরম ও মিষ্টি পেঁপে।", [["১ কেজি", 90, null, 60, 40]]],
      ["সাগর কলা", "sagor-kola", "🍌", "মুন্সিগঞ্জ", true, "মিষ্টি পাকা সাগর কলা।", [["১ ডজন", 120, 140, 85, 50]]],
    ],
  },
  {
    name: "আমদানি করা ফল", slug: "imported", emoji: "🍎",
    products: [
      ["ফুজি আপেল", "fuji-apple", "🍎", "চীন", true, "রসালো ও মচমচে ফুজি আপেল।", [["১ কেজি", 280, 330, 230, 80], ["৫ কেজি", 1350, 1600, 1120, 20], ["কার্টন (১৮ কেজি)", 4700, 5400, 4000, 8]]],
      ["মাল্টা", "malta", "🍊", "মিশর", true, "রসে ভরা মিষ্টি মাল্টা।", [["১ কেজি", 260, 300, 210, 70], ["৫ কেজি", 1250, 1450, 1020, 15]]],
      ["লাল আঙুর", "red-grapes", "🍇", "ভারত", false, "বিচি ছাড়া মিষ্টি লাল আঙুর।", [["৫০০ গ্রাম", 220, null, 170, 40], ["১ কেজি", 420, 480, 340, 25]]],
      ["আনার", "pomegranate", "🍒", "ভারত", false, "টকটকে লাল দানার আনার।", [["১ কেজি", 420, 480, 340, 30]]],
    ],
  },
  {
    name: "মৌসুমি ফল", slug: "seasonal", emoji: "🍓",
    products: [
      ["স্ট্রবেরি", "strawberry", "🍓", "রাজশাহী", true, "শীতের তাজা স্ট্রবেরি।", [["২৫০ গ্রাম", 180, 220, 120, 30]]],
      ["আপেল কুল", "apple-kul", "🍏", "সাতক্ষীরা", false, "মিষ্টি ও মচমচে আপেল কুল।", [["১ কেজি", 120, 150, 80, 50]]],
      ["কমলা", "komola", "🍊", "ভুটান", true, "শীতের রসালো কমলা।", [["১ কেজি", 240, 280, 190, 60], ["৫ কেজি", 1150, 1380, 930, 12]]],
    ],
  },
  {
    name: "কম্বো প্যাক", slug: "combo", emoji: "🧺",
    products: [
      ["ফ্যামিলি ফল প্যাক", "family-pack", "🧺", "বাদামতলী", true, "আপেল, মাল্টা, কমলা ও পেয়ারা, প্রতিটি ১ কেজি করে।", [["৪ কেজি", 820, 860, 685, 20]]],
    ],
  },
];

// প্যাকের নাম থেকে মাপ: "৫০০ গ্রাম" → 0.5, "কার্টন (১৮ কেজি)" → 18, "৪টি" → 4, "৪-৫ কেজির ১টি" → 4.5
const toNumber = (s) => Number(s.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)));
function sizeOf(label, unit) {
  const kg = label.match(/([০-৯]+)(?:-([০-৯]+))? কেজি/);
  if (unit === "কেজি" && kg) return kg[2] ? (toNumber(kg[1]) + toNumber(kg[2])) / 2 : toNumber(kg[1]);
  const gram = label.match(/([০-৯]+) গ্রাম/);
  if (gram) return toNumber(gram[1]) / 1000;
  const count = label.match(/([০-৯]+) ?(?:টি|ডজন)/);
  return count && unit !== "কেজি" ? toNumber(count[1]) : 1;
}

async function seedCatalog() {
  if (await prisma.category.count()) {
    console.log("ক্যাটালগে আগে থেকেই তথ্য আছে, নমুনা যোগ হয়নি।");
    return;
  }
  for (const [sortOrder, { products, ...category }] of catalog.entries()) {
    await prisma.category.create({
      data: {
        ...category,
        sortOrder,
        products: {
          create: products.map(([name, slug, emoji, origin, isFeatured, description, variants]) => {
            const unit = { "sagor-kola": "ডজন", "family-pack": "প্যাক" }[slug] ?? "কেজি";
            const packs = variants.map(([label, price, comparePrice, cost, stock]) => ({ label, price, comparePrice, cost, stock, size: sizeOf(label, unit) }));
            return {
            name, slug, emoji, origin, isFeatured, description, unit,
            stock: packs.reduce((n, p) => n + p.stock * p.size, 0),
            unitCost: packs[0].cost / packs[0].size,
            storageTips: "ঠান্ডা ও শুকনো জায়গায় রাখুন। খাওয়ার আগে ভালো করে ধুয়ে নিন।",
            variants: {
              create: packs.map(({ cost: _c, stock: _s, ...p }, sortOrder) => ({ ...p, sortOrder })),
            },
            };
          }),
        },
      },
    });
  }
  console.log("নমুনা ক্যাটাগরি ও ফল যোগ হয়েছে।");
}

// prisma/photos-এর ছবি uploads-এ কপি করে, তাই নতুন সার্ভারেও ছবি পাওয়া যায়
const photoDir = fileURLToPath(new URL("./photos", import.meta.url));
const photos = (await readdir(photoDir)).filter((f) => f.endsWith(".webp"));
const urlOf = (file) => `/uploads/seed-${file}`;
const photosOf = (slug) => photos.filter((f) => new RegExp(`^${slug}-\\d\\.webp$`).test(f)).sort().map(urlOf);

async function seedPhotos() {
  await mkdir(uploadDir, { recursive: true });
  await Promise.all(photos.map((f) => copyFile(`${photoDir}/${f}`, `${uploadDir}/seed-${f}`)));
}

async function seedContent() {
  const current = await getSettings();
  const missing = Object.fromEntries(Object.entries(content.settings).filter(([key]) => current[key] === null || current[key] === ""));
  if (Object.keys(missing).length) await prisma.setting.update({ where: { id: 1 }, data: missing });

  for (const page of content.pages) await prisma.page.upsert({ where: { slug: page.slug }, create: page, update: {} });
  if (!(await prisma.faq.count()))
    await prisma.faq.createMany({ data: content.faqs.map(([question, answer], sortOrder) => ({ question, answer, sortOrder })) });
  if (!(await prisma.banner.count()))
    await prisma.banner.createMany({
      data: content.banners.map(({ photo, ...b }, sortOrder) => ({ ...b, sortOrder, image: urlOf(`${photo}.webp`) })),
    });
  console.log("পেজ, প্রশ্নোত্তর ও ব্যানার ঠিক আছে।");
}

async function seedProducts() {
  const starter = new Map(catalog.flatMap((c) => c.products).map(([, slug, , , , description]) => [slug, description]));
  for (const [slug, data] of Object.entries(content.details)) {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (!product) continue;
    // অ্যাডমিন থেকে বর্ণনা বদলানো হলে হাত দেওয়া হয় না
    if (product.description === starter.get(slug)) await prisma.product.update({ where: { slug }, data });
  }

}

// সব ক্যাটাগরি ও ফলের তালিকা একবারই বসে। এরপর অ্যাডমিন থেকে যা বদলানো বা মোছা হবে, seed তাতে হাত দেয় না।
// নতুন ফলের দাম ০, তাই সাইটে "Price on request" দেখায়, দাম ও স্টক দেওয়ার আগে কেনা যায় না।
async function seedFruits() {
  if (await prisma.category.count({ where: { parentId: { not: null } } })) return console.log("ফলের তালিকা আগে থেকেই আছে।");
  await prisma.$transaction(async (tx) => {
    const before = Object.fromEntries((await tx.category.findMany()).map((c) => [c.slug, c.id]));
    const ids = {};
    for (const [order, { children, ...top }] of fruitList.categories.entries()) {
      const parent = await tx.category.upsert({ where: { slug: top.slug }, create: { ...top, sortOrder: order }, update: { sortOrder: order } });
      ids[top.slug] = parent.id;
      for (const [sortOrder, c] of children.entries()) {
        const data = { parentId: parent.id, sortOrder };
        ids[c.slug] = (await tx.category.upsert({ where: { slug: c.slug }, create: { ...c, ...data }, update: data })).id;
      }
    }

    const have = new Set((await tx.product.findMany({ select: { slug: true } })).map((p) => p.slug));
    const fresh = [...content.newProducts, ...fruitList.fruits].filter((f) => !have.has(f.slug));
    await tx.product.createMany({
      data: fresh.map(({ labels: _l, sizes: _s, category, ...f }) => ({ ...f, categoryId: ids[category] })),
    });
    const products = Object.fromEntries((await tx.product.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]));
    await tx.variant.createMany({
      data: fresh.flatMap(({ slug, labels, sizes, unit = "কেজি" }) =>
        labels.map((label, sortOrder) => ({ productId: products[slug], label, sortOrder, price: 0, size: sizes?.[sortOrder] ?? sizeOf(label, unit) }))),
    });

    for (const [slug, [from, to, months = []]] of Object.entries(fruitList.moves)) {
      if (!products[slug]) continue;
      await tx.product.update({ where: { slug }, data: { months } });
      // অ্যাডমিন থেকে অন্য ক্যাটাগরিতে নেওয়া থাকলে সেখানেই থাকে
      await tx.product.updateMany({ where: { slug, categoryId: before[from] ?? ids[from] }, data: { categoryId: ids[to] } });
    }
    // আগে দাম না থাকলে ফল লুকানো থাকত, এখন "Price on request" দেখায়
    await tx.product.updateMany({
      where: { slug: { in: content.newProducts.map((p) => p.slug) }, isActive: false, variants: { every: { price: 0 } } },
      data: { isActive: true },
    });
    console.log(`${fresh.length}টি নতুন ফল যোগ হয়েছে।`);
  }, { timeout: 120_000, maxWait: 20_000 });
}

async function seedFruitPhotos() {
  const bare = await prisma.product.findMany({ where: { images: { none: {} } }, select: { id: true, slug: true } });
  await prisma.productImage.createMany({ data: bare.flatMap((p) => photosOf(p.slug).map((url, sortOrder) => ({ url, sortOrder, productId: p.id }))) });
}

// প্যাকের স্টক ও খরচ ভেতরের ফল থেকে হিসাব হয়। বর্ণনা বদলানো থাকলে ভেতরের ফলও আলাদা হতে পারে, তাই হাত দেওয়া হয় না।
async function seedCombo() {
  const pack = await prisma.product.findUnique({ where: { slug: "family-pack" }, include: { components: true } });
  if (!pack || pack.components.length || pack.description !== content.details["family-pack"].description) return;
  const fruits = await prisma.product.findMany({
    where: { slug: { in: ["fuji-apple", "malta", "komola", "peyara"] }, unit: "কেজি", components: { none: {} } },
    orderBy: { id: "asc" },
  });
  if (fruits.length !== 4) return;
  await prisma.comboItem.createMany({ data: fruits.map((f) => ({ productId: pack.id, componentId: f.id, quantity: 1 })) });
  console.log("ফ্যামিলি প্যাকে চারটি ফল যোগ হয়েছে।");
}

try {
  await getSettings();
  await seedAdmin();
  await seedPhotos();
  await seedCatalog();
  await seedContent();
  await seedProducts();
  await seedFruits();
  await seedFruitPhotos();
  await seedCombo();
  await moveToCloud();
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
