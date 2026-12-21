import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

const url = new URL(env.DATABASE_URL);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port) || 3306,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  connectionLimit: 10,
  // ক্লাউড MySQL (যেমন TiDB)-এর জন্য URL-এর শেষে ?sslaccept=strict দিন
  ...(url.searchParams.has("sslaccept")
    ? { ssl: { rejectUnauthorized: url.searchParams.get("sslaccept") === "strict" } }
    : { allowPublicKeyRetrieval: true }), // লোকাল MySQL 8-এর ডিফল্ট লগইনের জন্য
});

export const prisma = new PrismaClient({
  adapter,
  transactionOptions: { maxWait: 10_000, timeout: 20_000 }, // ডাটাবেজ দূরের সার্ভারে, তাই বাড়তি সময়
});
