import { toNodeHandler } from "better-auth/node";
import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { auth } from "./lib/auth.js";
import { env } from "./lib/env.js";
import { prisma } from "./lib/prisma.js";
import { uploadDir } from "./lib/utils.js";
import { errorHandler, notFound } from "./middleware/index.js";
import { adminRoutes } from "./routes/admin.js";
import { publicRoutes } from "./routes/public.js";

const app = express();
app.set("trust proxy", "loopback"); // Next.js/Nginx একই সার্ভারে থাকলে ক্রেতার আসল IP পাওয়া যায়

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(compression());
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

app.all("/api/auth/*splat", toNodeHandler(auth)); // express.json()-এর আগে থাকতে হবে
app.use(express.json({ limit: "200kb" }));

app.use("/uploads", express.static(uploadDir, { maxAge: "1y", immutable: true }));
app.get("/api/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});
app.use("/api/admin", adminRoutes);
app.use("/api", publicRoutes);
app.use(notFound);
app.use(errorHandler);

const server = app.listen(env.PORT, (err) => {
  if (err) throw err;
  console.log(`Backend running: http://localhost:${env.PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => prisma.$disconnect().finally(() => process.exit(0))));
}
