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
    headers: { ...(body && !form && { "content-type": "application/json" }), origin: "http://localhost:3000", "x-forwarded-for": `10.0.${(calls += 1) >> 8}.${calls & 255}`, ...(auth && { cookie }) },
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
  assert.equal(p.s, 200); assert.equal(p.b.length, 11);
  assert(!/costPrice|unitCost|preorder|"size"/.test(JSON.stringify(p.b)));
  assert.equal((await api("GET", "/api/products?category=imported&sort=price-asc")).b.length, 4);
  assert.equal((await api("GET", "/api/products?q=" + encodeURIComponent("আপেল"))).b.length, 2);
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

test("hidden fruits stay hidden", async () => {
  const all = (await api("GET", "/api/admin/products", null, true)).b;
  const hidden = all.filter((p) => !p.isActive);
  assert.equal(hidden.length, 20);
  assert.deepEqual(hidden.filter((p) => !p.images.length).map((p) => p.slug).sort(), ["bel", "plum"]);
  assert.equal((await api("GET", "/api/products/himsagar-mango")).s, 404);
  const variantId = hidden[0].variants[0].id;
  assert.equal((await api("POST", "/api/orders", { ...cust, items: [{ variantId, quantity: 1 }] })).s, 409);
  const h = hidden[0]; // ০ টাকায় চালু করা যায় না
  assert.equal((await api("PUT", `/api/admin/products/${h.id}`, { ...h, images: h.images.map((i) => i.url), isActive: true }, true)).s, 400);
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

  for (const p of ["orders", "custom-orders", "messages", "buying", "wastes", "stock", "deliveries", "stats", "riders"]) assert.equal((await as("manager", "GET", "/api/admin/" + p, null)).s, 200, p);
  for (const p of ["products", "purchases", "expenses", "staff", "activity", "settings", "report?from=2026-01-01&to=2026-01-31", "areas"]) {
    assert.equal((await as("manager", "GET", "/api/admin/" + p, null)).s, 403, p);
    assert.equal((await as("rider", "GET", "/api/admin/" + p, null)).s, 403, p);
  }
  for (const p of ["orders", "buying", "stats", "messages", "riders", "blocked"]) assert.equal((await as("rider", "GET", "/api/admin/" + p, null)).s, 403, p);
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
