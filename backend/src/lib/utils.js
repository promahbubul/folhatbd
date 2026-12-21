import { fileURLToPath } from "node:url";
import { customAlphabet } from "nanoid";
import { prisma } from "./prisma.js";

export const uploadDir = fileURLToPath(new URL("../../uploads", import.meta.url));

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// 0/O, 1/I বাদ, যাতে ফোনে বলতে ভুল না হয়
const random = customAlphabet("23456789ABCDEFGHJKLMNPQRSTUVWXYZ", 7);
export const orderCode = () => `FH${random()}`;
export const customOrderCode = () => `FC${random()}`;

export const getSettings = async () =>
  (await prisma.setting.findUnique({ where: { id: 1 } })) ??
  prisma.setting.upsert({ where: { id: 1 }, create: { id: 1, shopName: "Folhat BD" }, update: {} });
