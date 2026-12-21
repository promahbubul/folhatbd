import { HttpError } from "./utils.js";

// স্টক থাকে ফল ধরে (যেমন ৫৪ কেজি আপেল)। প্যাকের স্টক সেখান থেকে হিসাব হয়।
const MAX_PER_ORDER = 100;
export const packsLeft = (product, size) =>
  product.preorder ? MAX_PER_ORDER : Math.max(0, product.stock.div(size).floor().toNumber());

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
