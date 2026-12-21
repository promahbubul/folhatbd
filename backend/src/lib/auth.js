import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "./env.js";
import { prisma } from "./prisma.js";

// সাইনআপ বন্ধ। ইউজার শুধু seed দিয়ে তৈরি হয়, তাই লগইন করা মানেই অ্যাডমিন।
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.FRONTEND_URL, // ব্রাউজার Next.js-এর proxy দিয়ে আসে
  trustedOrigins: [env.FRONTEND_URL],
  emailAndPassword: { enabled: true, disableSignUp: true },
});
