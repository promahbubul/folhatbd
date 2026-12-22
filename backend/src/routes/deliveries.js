import { Router } from "express";
import { STATUS_NAMES, updateOrder } from "../lib/orders.js";
import { prisma } from "../lib/prisma.js";
import { dayStart, dhakaDay, HttpError } from "../lib/utils.js";
import * as s from "../schemas/index.js";

// মালিক ও ম্যানেজার সবার ডেলিভারি দেখেন, ডেলিভারি ম্যান শুধু নিজেরটা
export const deliveryRoutes = Router();

const ACTIVE = ["CONFIRMED", "SHIPPED"];

deliveryRoutes.get("/deliveries", async (req, res) => {
  const { riderId } = s.deliveryQuery.parse(req.query);
  const rider = req.user.role === "rider" ? req.user.id : riderId;
  res.json(
    await prisma.order.findMany({
      where: {
        riderId: rider ?? { not: null },
        OR: [{ status: { in: ACTIVE } }, { status: "DELIVERED", deliveredAt: { gte: dayStart(dhakaDay()) } }],
      },
      select: {
        id: true, code: true, status: true, customerName: true, phone: true, address: true, area: true, zone: true, note: true,
        total: true, paidAmount: true, paymentMethod: true, paymentStatus: true, deliveryDate: true, deliverySlot: true, riderNote: true, deliveredAt: true,
        rider: { select: { id: true, name: true } },
        items: { select: { id: true, productName: true, label: true, quantity: true } },
      },
      orderBy: [{ deliveryDate: "asc" }, { id: "asc" }],
    }),
  );
});

deliveryRoutes.patch("/deliveries/:id", async (req, res) => {
  const id = s.id.parse(req.params.id);
  const data = s.deliveryPatch.parse(req.body);
  const order = await prisma.order.findUnique({ where: { id }, select: { riderId: true, status: true } });
  if (!order || (req.user.role === "rider" && order.riderId !== req.user.id)) throw new HttpError(404, "Not found");
  if (!ACTIVE.includes(order.status)) throw new HttpError(409, `This order is already "${STATUS_NAMES[order.status]}"`);
  const { log } = await updateOrder(id, data);
  res.locals.log = data.riderNote ? `${log}. Not delivered: ${data.riderNote}` : log;
  res.json({ ok: true });
});
