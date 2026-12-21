import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.js" },
  // generate চালাতে ডাটাবেজ লাগে না, তাই খালি থাকলেও এরর দেবে না
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
