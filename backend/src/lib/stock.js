import { Prisma } from "@prisma/client";
import { HttpError } from "./utils.js";

// স্টক থাকে ফল ধরে (যেমন ৫৪ কেজি আপেল)। প্যাকের স্টক সেখান থেকে হিসাব হয়।
const MAX_PER_ORDER = 100;

// বড় ক্যাটাগরি বন্ধ করলে ভেতরের সব ফলও সাইট থেকে সরে
export const liveCategory = { isActive: true, OR: [{ parentId: null }, { parent: { isActive: true } }] };

export const withParts = { components: { include: { component: true }, orderBy: { id: "asc" } } };

// এক প্যাকে কোন ফল কতটুকু যায়। কম্বো হলে কয়েকটি, নইলে ফলটি নিজেই।
export const partsOf = (product, size) =>
  product.components.length
    ? product.components.map((c) => ({ product: c.component, quantity: c.quantity.mul(size) }))
    : [{ product, quantity: size }];

export const packsLeft = (product, size) =>
  Math.min(...partsOf(product, size).map(({ product: p, quantity }) => (p.preorder ? MAX_PER_ORDER : Math.max(0, p.stock.div(quantity).floor().toNumber()))));

export const packCost = (parts) => Math.round(parts.reduce((sum, { product, quantity }) => sum + product.unitCost.mul(quantity).toNumber(), 0));

// অর্ডারের সময় যা ছিল তাই ধরা হয়, পরে কম্বো বদলালেও পুরোনো অর্ডারের স্টক ঠিক থাকে
export const itemParts = (item) =>
  item.uses?.map((u) => ({ ...u, quantity: new Prisma.Decimal(u.quantity) })) ??
  (item.productId ? [{ productId: item.productId, name: item.productName, quantity: item.size }] : []);

// stock >= quantity শর্তসহ এক কুয়েরিতে কমে, তাই একসাথে দুজন অর্ডার করলেও স্টক মাইনাস হয় না।
// preorder চালু থাকলে মাইনাস হতে পারে, সেটাই কেনার তালিকায় দেখায়।
export async function takeStock(tx, productId, quantity, name, { allowPreorder = true } = {}) {
  const { count } = await tx.product.updateMany({
    where: { id: productId, OR: [{ stock: { gte: quantity } }, ...(allowPreorder ? [{ preorder: true }] : [])] },
    data: { stock: { decrement: quantity } },
  });
  if (!count) throw new HttpError(409, `Sorry, we don't have that much "${name}" in stock`);
}

// একই ফলের কয়েকটি প্যাক যোগ করে, আর সবসময় একই ক্রমে দেয় যাতে deadlock না হয়
export function perProduct(items) {
  const totals = new Map();
  for (const { productId, name, quantity } of items) {
    if (!productId) continue;
    totals.set(productId, { productId, name, quantity: quantity.add(totals.get(productId)?.quantity ?? 0) });
  }
  return [...totals.values()].sort((a, b) => a.productId - b.productId);
}

// নতুন কেনা মাল যোগ হলে গড় কেনা দাম: (হাতের মাল × পুরোনো দাম + নতুন খরচ) ÷ মোট
export async function addPurchased(tx, productId, quantity, cost) {
  const p = await tx.product.findUniqueOrThrow({ where: { id: productId } });
  const onHand = p.unitCost.gt(0) && p.stock.gt(0) ? p.stock : p.stock.mul(0);
  const unitCost = onHand.mul(p.unitCost).add(cost).div(onHand.add(quantity));
  await tx.product.update({ where: { id: productId }, data: { stock: { increment: quantity }, unitCost: unitCost.toFixed(2) } });
}

export async function removePurchased(tx, item) {
  if (!item.productId) return;
  const p = await tx.product.findUniqueOrThrow({ where: { id: item.productId } });
  const { count } = await tx.product.updateMany({
    where: { id: p.id, OR: [{ stock: { gte: item.quantity } }, { preorder: true }] },
    data: { stock: { decrement: item.quantity } },
  });
  if (!count) throw new HttpError(409, `Some of the ${p.name} from this purchase is already sold, so it can't be deleted`);
  const left = p.stock.sub(item.quantity);
  const unitCost = left.gt(0) ? p.stock.mul(p.unitCost).sub(item.cost).div(left) : left;
  if (unitCost.gt(0)) await tx.product.update({ where: { id: p.id }, data: { unitCost: unitCost.toFixed(2) } });
}
