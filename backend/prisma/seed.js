// বারবার চালানো নিরাপদ: ক্যাটালগ খালি থাকলেই শুধু নমুনা ফল যোগ হয়।
import { auth } from "../src/lib/auth.js";
import { prisma } from "../src/lib/prisma.js";
import { getSettings } from "../src/lib/utils.js";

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
  const user = await ctx.internalAdapter.createUser({ email, name: ADMIN_NAME || "Admin", emailVerified: true });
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
          create: products.map(([name, slug, emoji, origin, isFeatured, description, variants]) => ({
            name, slug, emoji, origin, isFeatured, description,
            storageTips: "ঠান্ডা ও শুকনো জায়গায় রাখুন। খাওয়ার আগে ভালো করে ধুয়ে নিন।",
            variants: {
              create: variants.map(([label, price, comparePrice, costPrice, stock], i) => ({
                label, price, comparePrice, costPrice, stock, sortOrder: i,
              })),
            },
          })),
        },
      },
    });
  }
  console.log("নমুনা ক্যাটাগরি ও ফল যোগ হয়েছে।");
}

try {
  await getSettings();
  await seedAdmin();
  await seedCatalog();
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
