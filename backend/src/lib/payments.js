import { prisma } from "./prisma.js";
import { HttpError } from "./utils.js";

// ক্রেতা নিজে টাকা পাঠিয়ে TrxID দেন, আমরা অ্যাকাউন্ট দেখে মিলিয়ে নিই
export const PAYMENT_NAMES = { COD: "cash", BKASH: "bKash", NAGAD: "Nagad", ROCKET: "Rocket", BANK: "bank transfer" };
const taka = (n) => `৳${n.toLocaleString("en-IN")}`;

export const publicMethods = () =>
  prisma.paymentMethod.findMany({
    where: { isActive: true },
    select: { id: true, type: true, accountType: true, number: true, accountName: true, bankName: true, branch: true, routing: true, instructions: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

// এক TrxID দুই অর্ডারে চলে না, ডাটাবেজের unique সেটা আটকায়
async function change(id, from, data) {
  try {
    const { count } = await prisma.order.updateMany({ where: { id, ...from }, data });
    if (!count) throw new HttpError(409, "This payment was just changed. Refresh the page.");
  } catch (err) {
    if (err.code === "P2002") throw new HttpError(409, "This transaction ID is already used for another order. Check it and try again.");
    throw err;
  }
  return prisma.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
}

export async function submitPayment({ code, phone, methodId, trxId, paidFrom }) {
  const [order, method] = await Promise.all([
    prisma.order.findFirst({ where: { code, phone } }),
    prisma.paymentMethod.findFirst({ where: { id: methodId, isActive: true } }),
  ]);
  if (!order) throw new HttpError(404, "No order matches this code and mobile number");
  if (["DELIVERED", "CANCELLED"].includes(order.status)) throw new HttpError(409, `This order is already ${order.status.toLowerCase()}`);
  if (order.paymentStatus === "PENDING") throw new HttpError(409, "We are already checking your payment");
  if (order.paymentStatus === "PAID") throw new HttpError(409, "We have already received your payment");
  if (!method) throw new HttpError(409, "This account has changed. Refresh the page and check the number again.");
  return change(
    order.id,
    { paymentStatus: order.paymentStatus, status: order.status },
    { paymentMethod: method.type, paymentStatus: "PENDING", paidTo: [method.bankName, method.number].filter(Boolean).join(" "), trxId, paidFrom },
  );
}

// { order, log }
export async function reviewPayment(id, { action, amount, method, trxId }) {
  const before = await prisma.order.findUniqueOrThrow({ where: { id } });
  const { code, paymentStatus } = before;
  const from = { paymentStatus, trxId: before.trxId };
  if (action === "CONFIRM") {
    if (paymentStatus === "PAID") throw new HttpError(409, "This payment is already confirmed");
    const order = await change(id, from, { paymentStatus: "PAID", paidAmount: amount, paidAt: new Date(), ...(method && { paymentMethod: method }), ...(trxId !== undefined && { trxId }) });
    return { order, log: `Order ${code}: received ${taka(amount)} by ${PAYMENT_NAMES[order.paymentMethod]}${order.trxId ? `, ${order.trxId}` : ""}` };
  }
  if (action === "REFUND") {
    if (paymentStatus !== "PAID") throw new HttpError(409, "There is no confirmed payment to refund");
    const order = await change(id, from, { paymentStatus: "REFUNDED", paidAmount: 0 });
    return { order, log: `Order ${code}: refunded ${taka(before.paidAmount)}` };
  }
  if (!["PENDING", "PAID"].includes(paymentStatus)) throw new HttpError(409, "There is no payment to reject");
  // TrxID ছেড়ে দেওয়া হয়, যাতে ভুল অর্ডারে লেখা হলে ঠিক অর্ডারে আবার দেওয়া যায়। রেকর্ডে থেকে যায়।
  const order = await change(id, from, { paymentStatus: "REJECTED", paidAmount: 0, paidAt: null, trxId: null });
  return { order, log: `Order ${code}: payment not found${before.trxId ? `, ${before.trxId}` : ""}${before.paidAmount ? ` (was ${taka(before.paidAmount)})` : ""}` };
}
