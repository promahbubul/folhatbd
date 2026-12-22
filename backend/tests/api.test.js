import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";

// খালি টেস্ট ডাটাবেজে seed চালিয়ে তারপর (নিয়ম README-তে)। আসল ডাটাবেজে চালাবেন না।
const B = process.env.TEST_URL ?? "http://localhost:5001";
let cookie = "";
let calls = 0; // আলাদা IP, নইলে অর্ডারের সীমায় আটকে যায়
const api = async (method, path, body, auth = false) => {
  const form = body instanceof FormData;
  const r = await fetch(B + path, {
    method,
    headers: { ...(body && !form && { "content-type": "application/json" }), origin: "http://localhost:3100", "x-forwarded-for": `10.0.${(calls += 1) >> 8}.${calls & 255}`, ...(auth && { cookie }) },
    body: form ? body : body && JSON.stringify(body),
  });
  const t = await r.text();
  let json; try { json = JSON.parse(t); } catch { json = t; }
  return { s: r.status, b: json, h: r.headers };
};
const cust = { customerName: "টেস্ট ক্রেতা", phone: "+৮৮০১৭১২-৩৪৫৬৭৮", address: "বাড়ি ১, ধানমন্ডি, ঢাকা", zone: "INSIDE_DHAKA" };
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const product = async (slug) => (await api("GET", "/api/admin/products", null, true)).b.find((p) => p.slug === slug);
const setStock = async (slug, stock, extra) => {
  const p = await product(slug);
  assert.equal((await api("PATCH", `/api/admin/products/${p.id}/stock`, { stock, stockWas: p.stock, ...extra }, true)).s, 200);
};
const stockOf = async (slug) => (await api("GET", `/api/products/${slug}`)).b.variants[0].stock;

test("catalog, no cost leak", async () => {
  const p = await api("GET", "/api/products");
  assert.equal(p.s, 200); assert.equal(p.b.length, 123);
  assert(!/costPrice|unitCost|preorder|"size"/.test(JSON.stringify(p.b)));
  assert(p.b.slice(0, 11).every((x) => x.variants[0].stock > 0)); // কেনা যায় এমন ফল আগে
  const imported = (await api("GET", "/api/products?category=imported&sort=price-asc")).b;
  assert(imported.length > 20 && imported.every((x) => x.category.parent.slug === "imported"));
  const prices = imported.map((x) => Math.min(...x.variants.map((v) => v.price)));
  assert(prices[0] > 0); assert.equal(prices.at(-1), 0); // দাম ছাড়াগুলো শেষে
  const apples = (await api("GET", "/api/products?category=apple")).b;
  assert(apples.length > 2 && apples.every((x) => x.category.slug === "apple"));
  assert((await api("GET", "/api/products?q=" + encodeURIComponent("ফুজি"))).b.some((x) => x.slug === "fuji-apple"));
  const month = Number(new Date().toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", month: "numeric" }));
  assert((await api("GET", "/api/products?inSeason=true")).b.every((x) => x.months.includes(month)));
  assert.equal((await api("GET", "/api/products/nope")).s, 404);
  assert.equal((await api("GET", "/api/health")).s, 200);
});

test("auth", async () => {
  assert.equal((await api("GET", "/api/admin/orders")).s, 401);
  assert.equal((await api("PUT", "/api/admin/settings", {})).s, 401);
  assert.notEqual((await api("POST", "/api/auth/sign-up/email", { email: "x@x.com", password: "abcdefgh1", name: "x" })).s, 200);
  assert.equal((await api("POST", "/api/auth/sign-in/email", { email: "admin@test.local", password: "wrong-pass" })).s, 401);
  const r = await api("POST", "/api/auth/sign-in/email", { email: "admin@test.local", password: "test-pass-123" });
  assert.equal(r.s, 200, JSON.stringify(r.b));
  cookie = r.h.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  assert.equal((await api("GET", "/api/admin/orders", null, true)).s, 200);
});

test("order lifecycle and stock", async () => {
  const apple = (await api("GET", "/api/products/fuji-apple")).b.variants[0];
  const start = apple.stock;
  const r = await api("POST", "/api/orders", { ...cust, utmSource: "facebook", items: [{ variantId: apple.id, quantity: 2, price: 1 }, { variantId: apple.id, quantity: 1 }] });
  assert.equal(r.s, 201, JSON.stringify(r.b));
  assert.equal(r.b.total, apple.price * 3 + 80);
  assert.equal(await stockOf("fuji-apple"), start - 3);
  assert.equal((await api("POST", "/api/track", { code: r.b.code.toLowerCase(), phone: "01712345678" })).b.total, r.b.total);
  assert.equal((await api("POST", "/api/track", { code: r.b.code, phone: "01712345679" })).s, 404);
  const o = (await api("GET", `/api/admin/orders?q=${r.b.code}`, null, true)).b.items[0];
  const set = (status) => api("PATCH", `/api/admin/orders/${o.id}`, { status }, true);
  await set("CANCELLED"); assert.equal(await stockOf("fuji-apple"), start);
  await set("CANCELLED"); assert.equal(await stockOf("fuji-apple"), start);
  await set("DELIVERED"); assert.equal(await stockOf("fuji-apple"), start - 3);
  const st = await api("GET", "/api/admin/stats", null, true);
  assert.equal(st.b.today.profit, 150, JSON.stringify(st.b.today)); assert.equal(st.b.today.sales, 840);
  assert.equal(st.b.sources[0].source, "facebook");
});

test("validation", async () => {
  assert.equal((await api("POST", "/api/orders", { ...cust, phone: "123", items: [{ variantId: 1, quantity: 1 }] })).s, 400);
  assert.equal((await api("POST", "/api/orders", { ...cust, items: [] })).s, 400);
  assert.equal((await api("POST", "/api/orders", { ...cust, items: [{ variantId: 1, quantity: -3 }] })).s, 400);
});

test("race for last stock", async () => {
  const v = (await api("GET", "/api/products/papaya")).b.variants[0];
  await setStock("papaya", 3);
  const rs = await Promise.all(Array.from({ length: 8 }, () => api("POST", "/api/orders", { ...cust, items: [{ variantId: v.id, quantity: 1 }] })));
  assert.deepEqual(rs.map((r) => r.s).sort(), [201, 201, 201, 409, 409, 409, 409, 409]);
  assert.equal(await stockOf("papaya"), 0);
});

test("custom order", async () => {
  const r = await api("POST", "/api/custom-orders", { customerName: "রহিম", phone: "01812345678", details: "৫ কেজি আম, ২ কেজি লিচু" });
  assert.equal(r.s, 201);
  const o = (await api("GET", "/api/admin/custom-orders", null, true)).b.items[0];
  assert.equal((await api("PATCH", `/api/admin/custom-orders/${o.id}`, { status: "QUOTED", quotedPrice: 900 }, true)).s, 200);
  assert.equal((await api("POST", "/api/track", { code: r.b.code, phone: "01812345678" })).b.quotedPrice, 900);
});

test("product CRUD, image, settings", async () => {
  const fd = new FormData();
  fd.append("image", new Blob([await sharp({ create: { width: 1500, height: 900, channels: 3, background: "#f60" } }).png().toBuffer()]), "a.png");
  const up = await api("POST", "/api/admin/uploads", fd, true);
  assert.equal(up.s, 201, JSON.stringify(up.b));
  assert.equal((await fetch(B + up.b.url)).headers.get("content-type"), "image/webp");
  const bad = new FormData(); bad.append("image", new Blob(["<script>"]), "a.png");
  assert.equal((await api("POST", "/api/admin/uploads", bad, true)).s, 400);

  const body = { name: "টেস্ট", slug: "test-fruit", categoryId: 1, unit: "কেজি", stock: 12, unitCost: 70, images: [up.b.url], variants: [{ label: "১ কেজি", price: 100, size: 1 }, { label: "৫ কেজি", price: 450, size: 5 }] };
  const c = await api("POST", "/api/admin/products", body, true);
  assert.equal(c.s, 201, JSON.stringify(c.b));
  assert.equal((await api("POST", "/api/admin/products", body, true)).s, 409);
  const keep = c.b.variants[1];
  const u = await api("PUT", `/api/admin/products/${c.b.id}`, { ...body, variants: [{ ...keep, price: 440 }] }, true);
  assert.equal(u.s, 200); assert.equal(u.b.variants.length, 1); assert.equal(u.b.variants[0].id, keep.id); assert.equal(u.b.images.length, 1);
  assert.equal((await api("DELETE", "/api/admin/categories/1", null, true)).s, 409);
  assert.equal((await api("DELETE", `/api/admin/products/${c.b.id}`, null, true)).s, 204);
  const st = { shopName: "ফলহাট", phone: "01712345678", whatsapp: "", deliveryInsideDhaka: 80, deliveryOutsideDhaka: 150, notice: "", address: "", facebookUrl: "", timeInsideDhaka: "২৪ থেকে ৪৮ ঘণ্টা", timeOutsideDhaka: "২ থেকে ৩ দিন" };
  assert.equal((await api("PUT", "/api/admin/settings", st, true)).b.notice, null);
  assert.equal((await api("PUT", "/api/admin/settings", { ...st, phone: "12" }, true)).b.message, "Enter a valid mobile number");
});

test("site content", async () => {
  const pages = (await api("GET", "/api/pages")).b;
  assert.deepEqual(pages.map((p) => p.slug).sort(), ["about", "delivery", "privacy", "returns", "terms"]);
  assert.equal((await api("GET", "/api/pages/nope")).s, 404);
  assert.equal((await api("GET", "/api/faqs")).b.length, 9);
  const banners = (await api("GET", "/api/banners")).b;
  assert.equal(banners.length, 3);
  for (const b of banners) assert.equal((await fetch(B + b.image)).status, 200, b.image);
  const pg = (await api("GET", "/api/admin/pages", null, true)).b[0];
  const put = (x) => api("PUT", `/api/admin/pages/${pg.id}`, { title: pg.title, description: pg.description, body: pg.body, isActive: true, ...x }, true);
  await put({ isActive: false }); assert.equal((await api("GET", `/api/pages/${pg.slug}`)).s, 404);
  assert.equal((await put({})).s, 200);
  const f = await api("POST", "/api/admin/faqs", { question: "প্রশ্ন", answer: "উত্তর", isActive: false }, true);
  assert.equal(f.s, 201); assert.equal((await api("GET", "/api/faqs")).b.length, 9);
  assert.equal((await api("DELETE", `/api/admin/faqs/${f.b.id}`, null, true)).s, 204);
  const { id, ...b0 } = banners[0];
  assert.equal((await api("PUT", `/api/admin/banners/${id}`, { ...b0, link: "//evil.com" }, true)).s, 400);
  assert.equal((await api("PUT", `/api/admin/banners/${id}`, { ...b0, link: "javascript:alert(1)" }, true)).s, 400);
  for (const p of ["pages", "faqs", "banners", "messages", "blocked"]) assert.equal((await api("GET", "/api/admin/" + p)).s, 401);
});

test("menu", async () => {
  const menu = (await api("GET", "/api/menu")).b;
  assert.deepEqual(menu.map((g) => g.slug), ["deshi", "imported", "dry", "combo"]);
  assert.equal(menu.reduce((n, g) => n + g.count, 0), 123);
  assert.equal(menu.flatMap((g) => [...g.fruits, ...g.children.flatMap((c) => c.fruits)]).length, 123);
  assert(!/price|stock|Cost/.test(JSON.stringify(menu)));
  const cats = (await api("GET", "/api/admin/categories", null, true)).b;
  const of = (slug) => cats.find((c) => c.slug === slug);
  const put = (c, x) => api("PUT", `/api/admin/categories/${c.id}`, { name: c.name, slug: c.slug, sortOrder: c.sortOrder, isActive: true, parentId: c.parentId, ...x }, true);
  assert.equal((await put(of("mango"), { parentId: of("mango").id })).s, 400);
  assert.equal((await put(of("mango"), { parentId: of("apple").id })).s, 400); // তিন স্তর হয় না
  assert.equal((await put(of("deshi"), { parentId: of("dry").id })).s, 409);
  assert.equal((await api("DELETE", `/api/admin/categories/${of("deshi").id}`, null, true)).s, 409);
  // বড় ক্যাটাগরি বন্ধ করলে ভেতরের ফলও সরে, কেনাও যায় না
  const v = (await api("GET", "/api/products/fuji-apple")).b.variants[0].id;
  assert.equal((await put(of("imported"), { isActive: false })).s, 200);
  assert.equal((await api("GET", "/api/products/fuji-apple")).s, 404);
  assert.equal((await api("POST", "/api/orders", { ...cust, items: [{ variantId: v, quantity: 1 }] })).s, 409);
  assert.equal((await api("GET", "/api/menu")).b.length, 3);
  assert.equal((await put(of("imported"), {})).s, 200);
  assert.equal((await api("GET", "/api/products/fuji-apple")).s, 200);
});

test("price on request", async () => {
  const slug = "langra-mango";
  const seen = (await api("GET", `/api/products/${slug}`)).b;
  assert(seen.variants.every((v) => v.price === 0 && v.stock === 0));
  const buy = (id) => api("POST", "/api/orders", { ...cust, phone: "01700000001", items: [{ variantId: id, quantity: 1 }] });
  await setStock(slug, 20);
  assert.equal((await api("GET", `/api/products/${slug}`)).b.variants[0].stock, 0); // দাম ছাড়া স্টক দিলেও কেনা যায় না
  assert.equal((await buy(seen.variants[0].id)).s, 409);
  const p = await product(slug);
  const price = (n) => api("PATCH", `/api/admin/variants/${p.variants[0].id}`, { price: n }, true);
  assert.equal((await price(120)).s, 200);
  const now = (await api("GET", `/api/products/${slug}`)).b.variants;
  assert.deepEqual(now.map((v) => [v.price, v.stock]), [[120, 20]]); // দাম বসানো প্যাকটাই শুধু দেখায়
  assert.equal((await buy(p.variants[1].id)).s, 409);
  assert.equal((await buy(p.variants[0].id)).s, 201);
  assert.equal((await price(0)).s, 200); assert.equal((await price(-1)).s, 400);
  assert.equal((await buy(p.variants[0].id)).s, 409);
  const body = { ...p, images: p.images.map((i) => i.url) };
  assert.deepEqual((await api("PUT", `/api/admin/products/${p.id}`, { ...body, months: [7, 6, 6] }, true)).b.months, [6, 7]);
  assert.equal((await api("PUT", `/api/admin/products/${p.id}`, { ...body, months: [13] }, true)).s, 400);
});

test("hidden fruits stay hidden", async () => {
  const p = await product("apple-kul");
  const show = (isActive) => api("PUT", `/api/admin/products/${p.id}`, { ...p, images: p.images.map((i) => i.url), isActive }, true);
  assert.equal((await show(false)).s, 200);
  assert.equal((await api("GET", "/api/products/apple-kul")).s, 404);
  assert(!JSON.stringify((await api("GET", "/api/menu")).b).includes("apple-kul"));
  assert.equal((await api("POST", "/api/orders", { ...cust, items: [{ variantId: p.variants[0].id, quantity: 1 }] })).s, 409);
  assert.equal((await show(true)).s, 200);
  const off = (await api("GET", "/api/products?offers=true")).b;
  assert(off.length && off.every((p) => p.variants.some((v) => v.comparePrice > v.price)));
});

test("block and history", async () => {
  const v = (await api("GET", "/api/products/komola")).b.variants[0].id;
  const buy = (phone) => api("POST", "/api/orders", { ...cust, phone, items: [{ variantId: v, quantity: 1 }] });
  const r = await buy("01911111111"); await buy("01911111111");
  let o = (await api("GET", "/api/admin/orders?q=01911111111", null, true)).b.items;
  await api("PATCH", `/api/admin/orders/${o[0].id}`, { status: "CANCELLED" }, true);
  assert.equal((await api("POST", "/api/admin/blocked", { phone: "+৮৮০১৯১১১১১১১১", reason: "ভুয়া" }, true)).s, 201);
  o = (await api("GET", "/api/admin/orders?q=01911111111", null, true)).b.items;
  assert.deepEqual(o[0].customer, { total: 2, delivered: 0, cancelled: 1, blocked: true });
  const before = await stockOf("komola");
  assert.equal((await buy("8801911111111")).s, 403); assert.equal(await stockOf("komola"), before);
  assert.equal((await api("POST", "/api/custom-orders", { customerName: "রহিম", phone: "01911111111", details: "আম ৫ কেজি" })).s, 403);
  await api("DELETE", "/api/admin/blocked/01911111111", null, true);
  assert.equal((await buy("01911111111")).s, 201); assert(r.b.code);
});

test("messages", async () => {
  assert.equal((await api("POST", "/api/messages", { name: "রহিম", phone: "01812345678", body: "পাইকারি দামে নেওয়া যাবে?" })).s, 201);
  assert.equal((await api("POST", "/api/messages", { name: "রহিম", phone: "12", body: "পাইকারি" })).s, 400);
  const m = (await api("GET", "/api/admin/messages", null, true)).b.items[0];
  assert.equal((await api("GET", "/api/admin/stats", null, true)).b.unreadMessages, 1);
  await api("PATCH", `/api/admin/messages/${m.id}`, {}, true);
  assert.equal((await api("GET", "/api/admin/stats", null, true)).b.unreadMessages, 0);
  assert.equal((await api("DELETE", `/api/admin/messages/${m.id}`, null, true)).s, 204);
});

// ---------- ব্যবসার হিসাব ----------
test("packs share one stock", async () => {
  await setStock("malta", 7);
  const [one, five] = (await api("GET", "/api/products/malta")).b.variants;
  assert.equal(one.stock, 7); assert.equal(five.stock, 1);
  const buy = (items) => api("POST", "/api/orders", { ...cust, items });
  assert.equal((await buy([{ variantId: one.id, quantity: 3 }, { variantId: five.id, quantity: 1 }])).s, 409);
  assert.equal((await buy([{ variantId: one.id, quantity: 2 }, { variantId: five.id, quantity: 1 }])).s, 201);
  assert.equal(Number((await product("malta")).stock), 0);
  const p = await product("malta"); // পুরোনো স্টক ধরে বদলানো যায় না
  assert.equal((await api("PATCH", `/api/admin/products/${p.id}/stock`, { stock: 50, stockWas: 7 }, true)).s, 409);
});

test("purchase, average cost, wastage", async () => {
  await setStock("pomegranate", 10, { unitCost: 300 });
  const p = await product("pomegranate"), k = await product("apple-kul");
  const kulBefore = Number(k.stock);
  // ৩৬০০ + ৪০০ টাকার মালে ৪০০ ভাড়া: ৯:১ ভাগ
  const r = await api("POST", "/api/admin/purchases", { date: today, supplier: "হাজি ট্রেডার্স", transport: 400, items: [{ productId: p.id, quantity: 10, total: 3600 }, { productId: k.id, quantity: 2.5, total: 400 }] }, true);
  assert.equal(r.s, 201, JSON.stringify(r.b)); assert.equal(r.b.total, 4000);
  let now = await product("pomegranate");
  assert.equal(Number(now.stock), 20); assert.equal(Number(now.unitCost), 348); // (3000 + 3960) / 20
  assert.equal(Number((await product("apple-kul")).stock), kulBefore + 2.5);
  const w = await api("POST", "/api/admin/wastes", { date: today, productId: p.id, quantity: 1.5, reason: "পচা" }, true);
  assert.equal(w.s, 201); assert.equal(w.b.cost, 522);
  assert.equal((await api("POST", "/api/admin/wastes", { date: today, productId: p.id, quantity: 999 }, true)).s, 409);
  assert.equal((await api("DELETE", `/api/admin/wastes/${w.b.id}`, null, true)).s, 204);
  assert.equal((await api("DELETE", `/api/admin/purchases/${r.b.id}`, null, true)).s, 204);
  now = await product("pomegranate");
  assert.equal(Number(now.stock), 10); assert.equal(Number(now.unitCost), 300);
  assert.equal((await api("POST", "/api/admin/purchases", { date: today, supplier: "x", items: [] }, true)).s, 400);
});

test("preorder, buying list, cost at dispatch", async () => {
  const s0 = await product("strawberry");
  const body = { ...s0, preorder: true, images: s0.images.map((i) => i.url) };
  assert.equal((await api("PUT", `/api/admin/products/${s0.id}`, body, true)).s, 200);
  await setStock("strawberry", 0.5, { unitCost: 400 });
  const v = (await api("GET", "/api/products/strawberry")).b.variants[0];
  assert.equal(v.stock, 100);
  const o1 = await api("POST", "/api/orders", { ...cust, phone: "01611111111", items: [{ variantId: v.id, quantity: 8 }] }); // ২ কেজি
  await api("POST", "/api/orders", { ...cust, phone: "01611111111", items: [{ variantId: v.id, quantity: 4 }] }); // ১ কেজি
  const o = (await api("GET", `/api/admin/orders?q=${o1.b.code}`, null, true)).b.items[0];
  await api("PATCH", `/api/admin/orders/${o.id}`, { status: "CONFIRMED" }, true);
  const row = (await api("GET", "/api/admin/buying", null, true)).b.fruits.find((f) => f.id === s0.id);
  assert.deepEqual([row.onHand, row.confirmed, row.unconfirmed, row.buy, row.buyWithNew, row.estimate], [0.5, 2, 1, 1.5, 2.5, 600]);
  assert.deepEqual(row.packs, [{ label: "২৫০ গ্রাম", count: 8 }]);
  await api("POST", "/api/admin/purchases", { date: today, supplier: "হাজি ট্রেডার্স", items: [{ productId: s0.id, quantity: 4, total: 2000 }] }, true);
  const sent = await api("PATCH", `/api/admin/orders/${o.id}`, { status: "SHIPPED" }, true);
  assert.equal(sent.b.items[0].costPrice, 125); // অর্ডারের পরে কেনা দাম ৫০০/কেজি
  assert.equal(Number((await product("strawberry")).stock), 1.5);
});

test("areas, slots and dates", async () => {
  const a = await api("POST", "/api/admin/areas", { name: "উত্তরা", zone: "INSIDE_DHAKA", charge: 120 }, true);
  assert.equal(a.s, 201);
  const settings = (await api("GET", "/api/admin/settings", null, true)).b;
  await api("PUT", "/api/admin/settings", { ...settings, deliverySlots: "সকাল\nবিকাল" }, true);
  const v = (await api("GET", "/api/products/apple-kul")).b.variants[0].id;
  const tomorrow = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10);
  const buy = (x) => api("POST", "/api/orders", { ...cust, phone: "01511111111", items: [{ variantId: v, quantity: 1 }], ...x });
  const r = await buy({ areaId: a.b.id, deliveryDate: tomorrow, deliverySlot: "বিকাল" });
  assert.equal(r.s, 201, JSON.stringify(r.b)); assert.equal(r.b.total, 240);
  assert.equal((await buy({ areaId: a.b.id, zone: "OUTSIDE_DHAKA" })).s, 409);
  assert.equal((await buy({ deliveryDate: today })).s, 400);
  assert.equal((await buy({ deliveryDate: "2020-01-01" })).s, 400);
  assert.equal((await buy({ deliverySlot: "মাঝরাত" })).s, 409);
  const list = (await api("GET", `/api/admin/orders?date=${tomorrow}`, null, true)).b.items;
  assert.equal(list.length, 1); assert.equal(list[0].area, "উত্তরা"); assert.equal(list[0].deliveryDate.slice(0, 10), tomorrow);
  assert.equal((await api("GET", "/api/areas")).b.length, 1);
});

test("roles", async () => {
  const owner = cookie;
  const staff = {};
  for (const role of ["manager", "rider"]) {
    const email = `${role}@test.local`;
    const r = await api("POST", "/api/admin/staff", { name: role === "rider" ? "রাইডার" : "ম্যানেজার", email, password: "staff-pass-1", role }, true);
    assert.equal(r.s, 201, JSON.stringify(r.b));
    const login = await api("POST", "/api/auth/sign-in/email", { email, password: "staff-pass-1" });
    staff[role] = { id: r.b.id, cookie: login.h.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
  }
  assert.equal((await api("POST", "/api/admin/staff", { name: "আবার", email: "rider@test.local", password: "staff-pass-1", role: "rider" }, true)).s, 400);
  const as = (who, ...args) => { cookie = staff[who].cookie; return api(...args, true).finally(() => { cookie = owner; }); };

  for (const p of ["orders", "custom-orders", "messages", "buying", "wastes", "stock", "deliveries", "stats", "riders", "leads", "reviews"]) assert.equal((await as("manager", "GET", "/api/admin/" + p, null)).s, 200, p);
  for (const p of ["products", "purchases", "expenses", "staff", "activity", "settings", "report?from=2026-01-01&to=2026-01-31", "ads?from=2026-01-01&to=2026-01-31", "campaigns", "coupons", "landings", "areas", "payment-methods"]) {
    assert.equal((await as("manager", "GET", "/api/admin/" + p, null)).s, 403, p);
    assert.equal((await as("rider", "GET", "/api/admin/" + p, null)).s, 403, p);
  }
  for (const p of ["orders", "buying", "stats", "messages", "riders", "blocked", "leads", "reviews"]) assert.equal((await as("rider", "GET", "/api/admin/" + p, null)).s, 403, p);
  for (const p of ["orders", "wastes", "stats", "buying", "stock"]) assert(!/costPrice|"cost"|profit|estimate|unitCost/.test(JSON.stringify((await as("manager", "GET", "/api/admin/" + p, null)).b)), p);
  // Better Auth-এর নিজের পথ দিয়েও নিজেকে মালিক বানানো যায় না
  assert.equal((await as("rider", "POST", "/api/auth/admin/set-role", { userId: staff.rider.id, role: "owner" })).s, 403);
  await as("rider", "POST", "/api/auth/update-user", { role: "owner" });
  assert.equal((await as("rider", "GET", "/api/admin/staff", null)).s, 403);

  const orders = (await api("GET", "/api/admin/orders", null, true)).b.items.filter((o) => o.status === "NEW");
  assert.equal((await as("manager", "PATCH", `/api/admin/orders/${orders[0].id}`, { riderId: staff.rider.id, status: "CONFIRMED" })).s, 200);
  const mine = (await as("rider", "GET", "/api/admin/deliveries", null)).b;
  assert.deepEqual(mine.map((o) => o.id), [orders[0].id]);
  assert(!/adminNote|costPrice/.test(JSON.stringify(mine)));
  assert.equal((await as("rider", "PATCH", `/api/admin/deliveries/${orders[1].id}`, { status: "DELIVERED" })).s, 404);
  assert.equal((await as("rider", "PATCH", `/api/admin/deliveries/${orders[0].id}`, { riderNote: "ফোন ধরেনি" })).s, 200);
  assert.equal((await as("rider", "PATCH", `/api/admin/deliveries/${orders[0].id}`, { status: "DELIVERED" })).s, 200);
  assert.equal((await as("rider", "PATCH", `/api/admin/deliveries/${orders[0].id}`, { status: "SHIPPED" })).s, 409);

  const log = (await api("GET", "/api/admin/activity", null, true)).b.items;
  assert(log.some((a) => a.userName === "রাইডার" && a.action.includes("Delivered")), JSON.stringify(log.slice(0, 5)));
  assert(!JSON.stringify(log).includes("staff-pass"));

  const me = (await api("GET", "/api/admin/staff", null, true)).b.find((u) => u.role === "owner");
  assert.equal((await api("PATCH", `/api/admin/staff/${me.id}`, { role: "rider" }, true)).s, 400);
  assert.equal((await api("PATCH", `/api/admin/staff/${staff.rider.id}`, { banned: true }, true)).s, 200);
  assert.equal((await as("rider", "GET", "/api/admin/deliveries", null)).s, 401);
  assert.notEqual((await api("POST", "/api/auth/sign-in/email", { email: "rider@test.local", password: "staff-pass-1" })).s, 200);
  await api("PATCH", `/api/admin/staff/${staff.manager.id}`, { password: "new-pass-22" }, true);
  assert.equal((await as("manager", "GET", "/api/admin/orders", null)).s, 401);
  assert.equal((await api("POST", "/api/auth/sign-in/email", { email: "manager@test.local", password: "new-pass-22" })).s, 200);
});

test("report", async () => {
  const get = async () => (await api("GET", `/api/admin/report?from=${today}&to=${today}`, null, true)).b;
  const a = await get();
  await api("POST", "/api/admin/expenses", { date: today, category: "ADS", amount: 500 }, true);
  const e = await api("POST", "/api/admin/expenses", { date: today, category: "DELIVERY", amount: 100 }, true);
  const k = await product("komola");
  await api("POST", "/api/admin/wastes", { date: today, productId: k.id, quantity: 2 }, true);
  const b = await get();
  assert.equal(b.spent.ADS, 500);
  assert.equal(b.profit, a.profit - 600 - Math.round(2 * Number(k.unitCost)));
  const sum = (o) => Object.values(o).reduce((x, y) => x + y, 0);
  assert.equal(b.profit, sum(b.income) - sum(b.spent));
  await api("DELETE", `/api/admin/expenses/${e.b.id}`, null, true);
  assert.equal((await get()).profit, b.profit + 100);
  const c = (await api("GET", "/api/admin/custom-orders", null, true)).b.items[0];
  await api("PATCH", `/api/admin/custom-orders/${c.id}`, { status: "DELIVERED", quotedPrice: 900, cost: 700 }, true);
  assert.equal((await get()).profit, b.profit + 300);
  assert.equal((await api("GET", "/api/admin/report?from=2026-02-01&to=2026-01-01", null, true)).s, 400);
});

// ---------- বিক্রি বাড়ানো ----------
const place = (x) => api("POST", "/api/orders", { ...cust, ...x });
const findOrder = async (code) => (await api("GET", `/api/admin/orders?q=${code}`, null, true)).b.items[0];
const setStatus = async (code, status) => api("PATCH", `/api/admin/orders/${(await findOrder(code)).id}`, { status }, true);

test("combo uses the stock and cost of its fruits", async () => {
  const parts = ["fuji-apple", "malta", "komola", "peyara"];
  for (const slug of parts) await setStock(slug, 6, { unitCost: 100 });
  await setStock("malta", 3);
  const pack = (await api("GET", "/api/products/family-pack")).b;
  assert.equal(pack.variants[0].stock, 3); assert.equal(pack.contents.length, 4);
  assert(!/unitCost|preorder|"components"/.test(JSON.stringify(pack)));

  const items = [{ variantId: pack.variants[0].id, quantity: 2 }];
  const malta = (await api("GET", "/api/products/malta")).b.variants[0].id;
  assert.equal((await place({ items: [...items, { variantId: malta, quantity: 2 }] })).s, 409); // ২ + ২ > ৩
  const r = await place({ phone: "01712000001", items });
  assert.equal(r.s, 201, JSON.stringify(r.b));
  for (const slug of parts) assert.equal(await stockOf(slug), slug === "malta" ? 1 : 4, slug);
  assert.equal((await findOrder(r.b.code)).items[0].costPrice, 400);
  const row = (await api("GET", "/api/admin/buying", null, true)).b.fruits.find((f) => f.name === "মাল্টা");
  assert(row.unconfirmed >= 2);

  // অর্ডারের পরে কম্বো বদলালেও আগের হিসাবেই স্টক ফেরে
  const full = await product("family-pack");
  const body = { ...full, images: full.images.map((i) => i.url) };
  const put = (id, x) => api("PUT", `/api/admin/products/${id}`, x, true);
  assert.equal((await put(full.id, { ...body, components: body.components.slice(0, 2) })).s, 200);
  await setStatus(r.b.code, "CANCELLED");
  for (const slug of parts) assert.equal(await stockOf(slug), slug === "malta" ? 3 : 6, slug);
  assert.equal((await put(full.id, body)).s, 200);

  await setStatus(r.b.code, "CONFIRMED");
  await setStock("peyara", 4, { unitCost: 130 });
  await setStatus(r.b.code, "SHIPPED");
  assert.equal((await findOrder(r.b.code)).items[0].costPrice, 430);
  await setStatus(r.b.code, "CANCELLED");

  const m = await product("malta");
  assert.equal((await api("DELETE", `/api/admin/products/${m.id}`, null, true)).s, 409);
  assert.equal((await put(full.id, { ...body, components: [{ componentId: full.id, quantity: 1 }] })).s, 400);
  assert.equal((await put(m.id, { ...m, images: m.images.map((i) => i.url), components: [{ componentId: full.components[0].componentId, quantity: 1 }] })).s, 409);
  assert.equal((await api("PATCH", `/api/admin/products/${full.id}/stock`, { unitCost: 5 }, true)).s, 404);
  assert.equal((await api("POST", "/api/admin/wastes", { date: today, productId: full.id, quantity: 1 }, true)).s, 404);
  assert.equal((await api("POST", "/api/admin/purchases", { date: today, supplier: "হাজি", items: [{ productId: full.id, quantity: 1, total: 10 }] }, true)).s, 400);
  assert(!(await api("GET", "/api/admin/stock", null, true)).b.some((p) => p.id === full.id));
});

test("coupons and free delivery", async () => {
  await setStock("apple-kul", 500);
  const v = (await api("GET", "/api/products/apple-kul")).b.variants[0]; // ৳120
  const items = (quantity) => [{ variantId: v.id, quantity }];
  const make = (x) => api("POST", "/api/admin/coupons", { value: 0, ...x }, true);
  const c = await make({ code: "eid10", type: "PERCENT", value: 10, minOrder: 500, maxDiscount: 100, usageLimit: 2 });
  assert.equal(c.s, 201, JSON.stringify(c.b)); assert.equal(c.b.code, "EID10");
  assert.equal((await make({ code: "EID10", type: "FIXED", value: 5 })).s, 409);
  assert.equal((await make({ code: "BAD", type: "PERCENT", value: 101 })).s, 400);
  assert.equal((await make({ code: "BAD", type: "FIXED" })).s, 400);
  assert.equal((await make({ code: "OLD", type: "FIXED", value: 50, endsOn: "2025-01-01" })).s, 201);
  assert.equal((await make({ code: "LATER", type: "FIXED", value: 50, startsOn: "2099-01-01" })).s, 201);
  assert.equal((await make({ code: "BIG", type: "FIXED", value: 5000 })).s, 201);
  assert.equal((await make({ code: "FREEDEL", type: "FREE_DELIVERY" })).s, 201);

  const check = (code, phone) => api("POST", "/api/coupons/check", { code, phone });
  assert.deepEqual((await check(" eid10 ")).b, { code: "EID10", type: "PERCENT", value: 10, minOrder: 500, maxDiscount: 100 });
  for (const code of ["NOPE", "OLD", "LATER"]) assert.equal((await check(code)).s, 409, code);

  const left = await stockOf("apple-kul");
  assert.equal((await place({ coupon: "EID10", items: items(4) })).s, 409); // ৪৮০ < ৫০০
  assert.equal(await stockOf("apple-kul"), left);
  const a = await place({ phone: "01712000011", coupon: "eid10", items: items(5) });
  assert.equal(a.b.total, 600 - 60 + 80);
  assert.equal((await place({ phone: "01712000011", coupon: "EID10", items: items(5) })).s, 409); // এক নম্বরে একবার
  assert.equal((await check("EID10", "01712000011")).s, 409);
  // শেষ একটা বাকি, একসাথে চারজন
  const rs = await Promise.all([1, 2, 3, 4].map((n) => place({ phone: `0171200002${n}`, coupon: "EID10", items: items(10) })));
  assert.deepEqual(rs.map((r) => r.s).sort(), [201, 409, 409, 409]);
  const b = rs.find((r) => r.s === 201);
  assert.equal(b.b.total, 1200 - 100 + 80); // সর্বোচ্চ ১০০
  const used = async () => (await api("GET", "/api/admin/coupons", null, true)).b.find((x) => x.code === "EID10").usedCount;
  assert.equal(await used(), 2);
  await setStatus(b.b.code, "CANCELLED"); assert.equal(await used(), 1);
  await setStatus(b.b.code, "CONFIRMED"); assert.equal(await used(), 2);
  assert.equal((await place({ phone: "01712000031", coupon: "BIG", items: items(1) })).b.total, 80);
  assert.equal((await place({ phone: "01712000032", coupon: "FREEDEL", items: items(1) })).b.total, 120);
  assert.equal((await api("POST", "/api/track", { code: a.b.code, phone: "01712000011" })).b.discount, 60);

  const st = (await api("GET", "/api/admin/settings", null, true)).b;
  await api("PUT", "/api/admin/settings", { ...st, freeInsideDhaka: 1000 }, true);
  assert.equal((await place({ phone: "01712000033", items: items(8) })).b.total, 960 + 80);
  assert.equal((await place({ phone: "01712000033", items: items(9) })).b.total, 1080);
  assert.equal((await place({ phone: "01712000033", zone: "OUTSIDE_DHAKA", items: items(9) })).b.total, 1080 + 150);
  const f = await place({ phone: "01712000034", coupon: "FREEDEL", items: items(9) }); // এমনিতেই ফ্রি, কুপন খরচ হয় না
  assert.equal(f.b.total, 1080); assert.equal((await findOrder(f.b.code)).couponCode, null);
  await api("PUT", "/api/admin/settings", st, true);

  const get = async () => (await api("GET", `/api/admin/report?from=${today}&to=${today}`, null, true)).b;
  const before = await get();
  await setStatus(a.b.code, "DELIVERED");
  const after = await get();
  assert.equal(after.income.discount - before.income.discount, -60);
  assert.equal(after.income.fruit - before.income.fruit, 600);
});

test("reviews only from delivered orders", async () => {
  const kul = (await api("GET", "/api/products/apple-kul")).b;
  const phone = "01712000041";
  const r = await place({ phone, items: [{ variantId: kul.variants[0].id, quantity: 1 }] });
  const write = (x) => api("POST", "/api/reviews", { code: r.b.code, phone, productId: kul.id, name: "রহিমা", rating: 4, body: "টাটকা ছিল", ...x });
  assert.equal((await write()).s, 409);
  await setStatus(r.b.code, "DELIVERED");
  assert.equal((await write({ phone: "01712000042" })).s, 404);
  assert.equal((await write({ productId: kul.id + 1 })).s, 404);
  assert.equal((await write({ rating: 6 })).s, 400);
  assert.equal((await write()).s, 201); assert.equal((await write()).s, 409);
  const shown = async () => (await api("GET", "/api/products/apple-kul")).b.reviews;
  assert.deepEqual(await shown(), { items: [], count: 0, average: null });
  const t = (await api("POST", "/api/track", { code: r.b.code, phone })).b;
  assert.deepEqual(t.reviewed, [kul.id]); assert.equal(t.items[0].variantId, kul.variants[0].id);
  assert.equal((await api("GET", "/api/admin/stats", null, true)).b.newReviews, 1);
  const list = (await api("GET", "/api/admin/reviews?status=PENDING", null, true)).b.items;
  assert.equal(list.length, 1);
  await api("PATCH", `/api/admin/reviews/${list[0].id}`, { status: "APPROVED" }, true);
  const s = await shown();
  assert.equal(s.average, 4); assert.equal(s.count, 1); assert(!/phone|code|orderId/i.test(JSON.stringify(s)));
  await api("PATCH", `/api/admin/reviews/${list[0].id}`, { status: "HIDDEN" }, true);
  assert.equal((await shown()).count, 0);
});

test("landing pages and ad report", async () => {
  const kul = await product("apple-kul");
  const body = { slug: "kul-offer", title: "মিষ্টি আপেল কুল", productId: kul.id };
  const l = await api("POST", "/api/admin/landings", body, true);
  assert.equal(l.s, 201, JSON.stringify(l.b));
  assert.equal((await api("POST", "/api/admin/landings", body, true)).s, 409);
  const page = (await api("GET", "/api/landings/kul-offer")).b;
  assert.equal(page.product.slug, "apple-kul"); assert(!/unitCost|preorder/.test(JSON.stringify(page)));
  await setStock("apple-kul", 100, { unitCost: 80 });

  const buy = (n, x) => place({ phone: `0171200005${n}`, items: [{ variantId: kul.variants[0].id, quantity: 2 }], utmSource: "facebook", utmCampaign: "Kul December", landing: "kul-offer", ...x });
  const [a, b] = [await buy(1), await buy(2, { utmCampaign: "kul december " }), await buy(3)];
  await setStatus(a.b.code, "DELIVERED"); await setStatus(b.b.code, "CANCELLED");
  await api("POST", "/api/admin/expenses", { date: today, category: "ADS", amount: 30, campaign: "Kul December" }, true);
  await api("POST", "/api/admin/expenses", { date: today, category: "ADS", amount: 70, campaign: "No orders yet" }, true);
  const r = (await api("GET", `/api/admin/ads?from=${today}&to=${today}`, null, true)).b;
  const row = r.campaigns.find((c) => c.campaign === "Kul December");
  assert.deepEqual([row.placed, row.open, row.cancelled, row.delivered, row.sales, row.profit, row.spend, row.net], [3, 1, 1, 1, 240, 80, 30, 50]);
  assert.equal(r.campaigns.find((c) => c.campaign === "No orders yet").net, -70);
  assert.equal(r.landings.find((c) => c.landing === "kul-offer").placed, 3);
  assert.equal(r.unmatchedSpend, 500); // আগের টেস্টের নামছাড়া খরচ
  assert.deepEqual((await api("GET", "/api/admin/campaigns", null, true)).b.length > 0, true);
  await api("PUT", `/api/admin/landings/${l.b.id}`, { ...body, isActive: false }, true);
  assert.equal((await api("GET", "/api/landings/kul-offer")).s, 404);
});

test("unfinished orders", async () => {
  const variantId = (await product("apple-kul")).variants[0].id;
  const phone = "01712000061";
  const send = (x) => api("POST", "/api/leads", { phone, name: "করিম", items: [{ variantId, quantity: 2 }], ...x });
  const list = async () => (await api("GET", "/api/admin/leads", null, true)).b.items.filter((l) => l.phone === phone);
  assert.deepEqual((await send()).b, { ok: true });
  assert.equal((await send({ phone: "0171" })).s, 400);
  await send({ address: "বাড়ি ২, মিরপুর" });
  let [lead, ...more] = await list();
  assert.equal(more.length, 0); assert.equal(lead.subtotal, 240); assert.equal(lead.address, "বাড়ি ২, মিরপুর");
  await api("PATCH", `/api/admin/leads/${lead.id}`, { isCalled: true }, true);
  assert.equal((await list())[0].updatedAt, lead.updatedAt);
  await send(); assert.equal((await list())[0].isCalled, true);
  await send({ items: [{ variantId, quantity: 3 }] }); assert.equal((await list())[0].isCalled, false);
  await place({ phone, items: [{ variantId, quantity: 1 }] });
  assert.equal((await list()).length, 0);
  await send(); assert.equal((await list()).length, 0); // অর্ডারের ঠিক পরে দেরিতে আসা তথ্য
  assert.equal((await api("GET", "/api/admin/leads")).s, 401);
});

test("manual payments", async () => {
  const variantId = (await product("apple-kul")).variants[0].id;
  const items = [{ variantId, quantity: 1 }];
  assert.equal((await place({ items, paymentMethod: "BKASH" })).s, 409); // অ্যাকাউন্ট নেই
  const bad = await api("POST", "/api/admin/payment-methods", { type: "BKASH", accountType: "PERSONAL", number: "0171" }, true);
  assert.equal(bad.s, 400);
  assert.equal((await api("POST", "/api/admin/payment-methods", { type: "BANK", number: "1234567890" }, true)).s, 400); // ব্যাংকের নাম লাগে
  const m = await api("POST", "/api/admin/payment-methods", { type: "BKASH", accountType: "PERSONAL", number: "০১৭১১-০০০০০১", bankName: "x" }, true);
  assert.equal(m.s, 201, JSON.stringify(m.b)); assert.equal(m.b.number, "01711000001"); assert.equal(m.b.bankName, null);
  const bank = await api("POST", "/api/admin/payment-methods", { type: "BANK", number: "1234 5678 90", accountName: "ফলহাট", bankName: "ডাচ-বাংলা ব্যাংক", routing: "090260", isActive: false }, true);
  assert.equal(bank.s, 201, JSON.stringify(bank.b));
  const methods = (await api("GET", "/api/payment-methods")).b;
  assert.deepEqual(methods.map((x) => x.type), ["BKASH"]); // বন্ধটা দেখায় না

  const phone = "01712000071";
  const o = await place({ phone, items, paymentMethod: "BKASH" });
  assert.equal(o.s, 201);
  const { code, total } = o.b;
  const pay = (x) => api("POST", "/api/payments", { code, phone, methodId: m.b.id, trxId: "9ab 12cd3ef", paidFrom: "01812000000", ...x });
  assert.equal((await pay({ phone: "01712000072" })).s, 404);
  assert.equal((await pay({ methodId: bank.b.id })).s, 409);
  assert.equal((await pay({ trxId: "abc" })).s, 400);
  assert.equal((await pay()).s, 201);
  assert.equal((await pay({ trxId: "OTHER12345" })).s, 409); // মেলানো চলছে
  let t = (await api("POST", "/api/track", { code, phone })).b;
  assert.equal(t.paymentStatus, "PENDING"); assert.equal(t.trxId, "9AB12CD3EF"); assert.equal(t.paidAmount, 0);
  assert.equal((await api("GET", "/api/admin/stats", null, true)).b.paymentsToCheck, 1);
  const pending = (await api("GET", "/api/admin/orders?status=PAYMENT", null, true)).b.items;
  assert.deepEqual(pending.map((x) => x.code), [code]);
  assert.equal(pending[0].paidTo, "01711000001");
  assert.equal((await api("GET", "/api/admin/orders?q=9AB12", null, true)).b.items[0].code, code);

  // একই TrxID অন্য অর্ডারে চলে না
  const o2 = (await place({ phone, items, paymentMethod: "BKASH" })).b;
  const dup = await api("POST", "/api/payments", { code: o2.code, phone, methodId: m.b.id, trxId: "9AB12CD3EF", paidFrom: "01812000000" });
  assert.equal(dup.s, 409); assert.match(dup.b.message, /already used/);

  const id = pending[0].id;
  const review = (x) => api("PATCH", `/api/admin/orders/${id}/payment`, x, true);
  assert.equal((await review({ action: "REFUND" })).s, 409);
  assert.equal((await review({ action: "REJECT" })).s, 200);
  t = (await api("POST", "/api/track", { code, phone })).b;
  assert.equal(t.paymentStatus, "REJECTED"); assert.equal(t.trxId, null);
  // ছেড়ে দেওয়া TrxID এখন ঠিক অর্ডারে দেওয়া যায়
  assert.equal((await api("POST", "/api/payments", { code: o2.code, phone, methodId: m.b.id, trxId: "9AB12CD3EF", paidFrom: "01812000000" })).s, 201);
  assert.equal((await pay({ trxId: "NEWTRX1234" })).s, 201);
  assert.equal((await review({ action: "CONFIRM", amount: 0 })).s, 400);
  const part = total - 100;
  const c = await review({ action: "CONFIRM", amount: part });
  assert.equal(c.s, 200); assert.equal(c.b.paymentStatus, "PAID"); assert.equal(c.b.paidAmount, part);
  assert.equal((await review({ action: "CONFIRM", amount: part })).s, 409);
  assert.equal((await pay({ trxId: "AGAIN12345" })).s, 409);
  const acts = (await api("GET", "/api/admin/activity", null, true)).b;
  assert((acts.items ?? acts).some((a) => a.action.includes(`${code}: received`)));

  // ডেলিভারিতে বাকিটুকু
  await api("PATCH", `/api/admin/orders/${id}`, { status: "CONFIRMED", riderId: (await api("GET", "/api/admin/riders", null, true)).b[0].id }, true);
  const d = (await api("GET", "/api/admin/deliveries", null, true)).b.find((x) => x.code === code);
  assert.equal(d.total - d.paidAmount, 100);
  const printed = (await api("GET", `/api/admin/orders/print?ids=${id}`, null, true)).b[0];
  assert.equal(printed.paidAmount, part);

  // বাতিল হলে টাকা ফেরত
  await api("PATCH", `/api/admin/orders/${id}`, { status: "CANCELLED" }, true);
  const r = await review({ action: "REFUND" });
  assert.equal(r.b.paymentStatus, "REFUNDED"); assert.equal(r.b.paidAmount, 0);
  assert.equal((await pay({ trxId: "LATE123456" })).s, 409); // বাতিল অর্ডার

  // ক্যাশের অর্ডারে স্টাফ নিজে টাকা লিখতে পারেন, ক্রেতা পরে অনলাইনে দিতে পারেন
  const cash = (await place({ phone, items })).b;
  const cashId = (await findOrder(cash.code)).id;
  assert.equal((await findOrder(cash.code)).paymentMethod, "COD");
  assert.equal((await api("POST", "/api/payments", { code: cash.code, phone, methodId: m.b.id, trxId: "CASHTOBK12", paidFrom: "01812000000" })).s, 201);
  assert.equal((await findOrder(cash.code)).paymentMethod, "BKASH");
  const cash2 = (await place({ phone, items })).b;
  const own = await api("PATCH", `/api/admin/orders/${(await findOrder(cash2.code)).id}/payment`, { action: "CONFIRM", amount: cash2.total, method: "NAGAD", trxId: "" }, true);
  assert.equal(own.s, 200); assert.equal(own.b.paymentMethod, "NAGAD"); assert.equal(own.b.trxId, null);
  assert.ok(cashId);
  assert.equal((await api("PATCH", `/api/admin/orders/${id}/payment`, { action: "CONFIRM", amount: 10 })).s, 401);
});

test("admin lists use cursor pagination", async () => {
  const first = (await api("GET", "/api/admin/orders?limit=10", null, true)).b;
  assert(first.total > 10, "need more than one chunk of orders");
  assert.equal(first.items.length, 10);
  const seen = first.items.map((o) => o.id);
  let cursor = first.nextCursor;
  while (cursor) {
    const next = (await api("GET", `/api/admin/orders?limit=10&cursor=${cursor}`, null, true)).b;
    assert.equal(next.total, null); // মোট শুধু প্রথম অংশে
    seen.push(...next.items.map((o) => o.id));
    cursor = next.nextCursor;
  }
  assert.equal(seen.length, first.total);
  assert.equal(new Set(seen).size, seen.length);
  assert.equal((await api("GET", "/api/admin/orders?limit=7", null, true)).b.items.length, Math.min(20, first.total)); // অচেনা সংখ্যায় ২০
});

test("search suggestions and phone search", async () => {
  const empty = (await api("GET", "/api/search")).b;
  assert(empty.products.length > 0 && empty.products.length <= 6); assert.deepEqual(empty.categories, []);
  const apple = (await api("GET", "/api/search?q=apple")).b; // ইংরেজি slug দিয়েও
  assert(apple.products.length > 0 && apple.products.every((p) => /apple/.test(p.slug)));
  assert(!/unitCost|costPrice|stock"/.test(JSON.stringify(apple)));
  const cat = (await api("GET", `/api/search?q=${encodeURIComponent("দেশি")}`)).b;
  assert(cat.categories.some((c) => c.slug === "deshi"));
  assert.equal((await api("GET", "/api/search?q=zzzz-nothing")).b.products.length, 0);
  const order = (await api("GET", "/api/admin/orders?limit=10", null, true)).b.items[0];
  const bangla = order.phone.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  for (const q of [order.phone, `+88${order.phone}`, `${order.phone.slice(0, 5)} ${order.phone.slice(5)}`, `${order.phone.slice(0, 5)}-${order.phone.slice(5)}`, bangla, order.phone.slice(-6)]) {
    const found = (await api("GET", `/api/admin/orders?q=${encodeURIComponent(q)}`, null, true)).b.items;
    assert(found.length && found.every((o) => o.phone === order.phone || o.phone.includes(order.phone.slice(-6))), q);
  }
});
