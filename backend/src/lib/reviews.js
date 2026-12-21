import { prisma } from "./prisma.js";

const SHOWN = 20;

export async function productReviews(productId) {
  const where = { productId, status: "APPROVED" };
  const [items, all] = await Promise.all([
    prisma.review.findMany({
      where,
      select: { id: true, name: true, rating: true, body: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: SHOWN,
    }),
    prisma.review.aggregate({ where, _count: true, _avg: { rating: true } }),
  ]);
  return { items, count: all._count, average: all._avg.rating && Math.round(all._avg.rating * 10) / 10 };
}
